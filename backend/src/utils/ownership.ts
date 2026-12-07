import { Request } from "express";
import { pool } from "../config/db.js";
import type { AuthenticatedRequest } from "../middleware/auth.js";

/**
 * Resolve the canonical `teachers.id` for an authenticated teacher user by matching email,
 * falling back to `authUser.id` if no separate row matches.
 */
export async function resolveTeacherId(authUser?: AuthenticatedRequest["user"]): Promise<string | null> {
  if (!authUser) return null;
  if (authUser.email) {
    const { rows } = await pool.query(
      "SELECT id FROM teachers WHERE LOWER(email) = LOWER($1) LIMIT 1",
      [authUser.email]
    );
    if (rows.length > 0) return rows[0].id;
  }
  return authUser.id || null;
}

function normalizeId(val?: string | string[] | null): string | null {
  if (!val) return null;
  return Array.isArray(val) ? (val[0] || null) : val;
}

/**
 * Verify that an authenticated teacher owns the specified classroom.
 * Admins always pass; students always fail teacher-ownership checks.
 */
export async function canAccessClassroomAsTeacherOrAdmin(
  req: Request,
  rawClassroomId?: string | string[] | null
): Promise<boolean> {
  const authUser = (req as AuthenticatedRequest).user;
  if (!authUser) return false;
  if (authUser.role === "admin") return true;
  if (authUser.role !== "teacher") return false;
  const classroomId = normalizeId(rawClassroomId);
  if (!classroomId) return false;

  const teacherId = await resolveTeacherId(authUser);
  if (!teacherId) return false;

  const { rows } = await pool.query(
    "SELECT 1 FROM classrooms WHERE id = $1 AND teacher_id = $2 LIMIT 1",
    [classroomId, teacherId]
  );
  return rows.length > 0;
}

const ALLOWED_CLASSROOM_TABLES = {
  assignments: "assignments",
  tests: "tests",
  course_materials: "course_materials",
  class_sessions: "class_sessions",
} as const;

type AllowedClassroomTable = keyof typeof ALLOWED_CLASSROOM_TABLES;

/**
 * Verify teacher ownership of an entity row (assignment, test, material, session)
 * via its parent `classroom_id`.
 */
export async function canAccessClassroomRecord(
  req: Request,
  table: AllowedClassroomTable,
  rawRecordId: string | string[]
): Promise<{ exists: boolean; allowed: boolean; classroomId?: string | null }> {
  const recordId = normalizeId(rawRecordId);
  if (!recordId) return { exists: false, allowed: false };
  const tableName = ALLOWED_CLASSROOM_TABLES[table];
  const { rows } = await pool.query(
    `SELECT classroom_id FROM ${tableName} WHERE id = $1 LIMIT 1`,
    [recordId]
  );
  if (rows.length === 0) {
    return { exists: false, allowed: false };
  }
  const classroomId: string | null = rows[0].classroom_id;
  const authUser = (req as AuthenticatedRequest).user;
  if (authUser?.role === "admin") {
    return { exists: true, allowed: true, classroomId };
  }
  if (!classroomId) {
    // Shared/course-level material without a classroomId: allow teachers to inspect/manage only if course belongs to one of their classrooms
    if (table === "course_materials" && authUser?.role === "teacher") {
      const teacherId = await resolveTeacherId(authUser);
      const { rows: courseCheck } = await pool.query(
        `SELECT 1 FROM course_materials cm
         JOIN classrooms c ON cm.course_id = c.course_id
         WHERE cm.id = $1 AND c.teacher_id = $2 LIMIT 1`,
        [recordId, teacherId]
      );
      return { exists: true, allowed: courseCheck.length > 0, classroomId };
    }
    return { exists: true, allowed: false, classroomId };
  }
  const allowed = await canAccessClassroomAsTeacherOrAdmin(req, classroomId);
  return { exists: true, allowed, classroomId };
}
