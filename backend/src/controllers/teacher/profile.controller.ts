import { Response } from "express";
import { pool } from "../../config/db.js";
import { sendSuccess, sendError } from "../../utils/response.js";
import { resolveTeacherId } from "../../utils/ownership.js";
import type { AuthenticatedRequest } from "../../middleware/auth.js";

/**
 * Get authenticated teacher's live faculty profile & notification settings.
 */
export const getTeacherProfile = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const authUser = req.user;
    if (!authUser) return sendError(res, "Authentication required", 401);

    const teacherId = await resolveTeacherId(authUser);
    const { rows } = await pool.query(`
      SELECT t.id, t.name, t.email, t.designation, t.department_id, t.phone, t.bio, t.created_at,
             d.name as department_name, d.code as department_code,
             u.notification_prefs,
             (SELECT COUNT(*)::int FROM classrooms c WHERE c.teacher_id = t.id) as classroom_count,
             (SELECT COUNT(DISTINCT st.id)::int
              FROM students st
              JOIN classrooms c ON c.batch_id = st.batch_id
              WHERE c.teacher_id = t.id) as student_count
      FROM teachers t
      LEFT JOIN departments d ON t.department_id = d.id
      LEFT JOIN users u ON LOWER(u.email) = LOWER(t.email) OR u.id = t.id
      WHERE t.id = $1
      LIMIT 1
    `, [teacherId]);

    if (rows.length === 0) {
      return sendError(res, "Teacher profile not found", 404);
    }

    const r = rows[0];
    sendSuccess(res, {
      id: r.id,
      name: r.name,
      email: r.email,
      designation: r.designation || "Faculty Member",
      departmentId: r.department_id || null,
      departmentName: r.department_name || "Unassigned Department",
      departmentCode: r.department_code || "",
      phone: r.phone || "",
      bio: r.bio || "",
      classroomCount: Number(r.classroom_count) || 0,
      studentCount: Number(r.student_count) || 0,
      notificationPrefs: r.notification_prefs || {
        emailNotifs: true,
        classAlerts: true,
        gradeAlerts: true,
      },
      createdAt: r.created_at,
    }, "Teacher profile retrieved successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

/**
 * Update authenticated teacher's editable profile fields (phone, bio).
 */
export const updateTeacherProfile = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const authUser = req.user;
    if (!authUser) return sendError(res, "Authentication required", 401);

    const teacherId = await resolveTeacherId(authUser);
    const { phone, bio } = req.body;

    const { rows } = await pool.query(`
      UPDATE teachers
      SET phone = COALESCE($1, phone),
          bio = COALESCE($2, bio)
      WHERE id = $3
      RETURNING id, name, email, designation, phone, bio
    `, [phone !== undefined ? String(phone).trim() : null, bio !== undefined ? String(bio).trim() : null, teacherId]);

    if (rows.length === 0) {
      return sendError(res, "Teacher profile not found", 404);
    }

    sendSuccess(res, rows[0], "Teacher profile updated successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

/**
 * Update authenticated teacher's notification preferences in PostgreSQL.
 */
export const updateTeacherSettings = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const authUser = req.user;
    if (!authUser) return sendError(res, "Authentication required", 401);

    const { emailNotifs, classAlerts, gradeAlerts } = req.body;
    const prefs = {
      emailNotifs: Boolean(emailNotifs),
      classAlerts: Boolean(classAlerts),
      gradeAlerts: Boolean(gradeAlerts),
    };

    await pool.query(
      `UPDATE users SET notification_prefs = $1::jsonb WHERE id = $2 OR LOWER(email) = LOWER($3)`,
      [JSON.stringify(prefs), authUser.id, authUser.email]
    );

    sendSuccess(res, { notificationPrefs: prefs }, "Notification preferences saved");
  } catch (err: any) {
    sendError(res, err.message);
  }
};
