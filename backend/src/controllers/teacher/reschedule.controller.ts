import { Request, Response } from "express";
import crypto from "crypto";
import { pool } from "../../config/db.js";
import { sendSuccess, sendError } from "../../utils/response.js";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import { resolveTeacherId } from "../../utils/ownership.js";

/**
 * Get class reschedule and swap requests.
 * If user is a teacher, filters requests where requested_by_teacher_id = teacherId or target_teacher_id = teacherId
 */
export const getReschedules = async (req: Request, res: Response) => {
  try {
    const authUser = (req as AuthenticatedRequest).user;
    let queryText = `
      SELECT r.*,
             c.room as original_room,
             cr.title as course_title, cr.code as course_code,
             b.name as batch_name,
             t1.name as requested_by_teacher_name,
             t2.name as target_teacher_name
      FROM class_reschedules r
      LEFT JOIN classrooms c ON r.classroom_id = c.id
      LEFT JOIN courses cr ON c.course_id = cr.id
      LEFT JOIN batches b ON c.batch_id = b.id
      LEFT JOIN teachers t1 ON r.requested_by_teacher_id = t1.id
      LEFT JOIN teachers t2 ON r.target_teacher_id = t2.id
    `;
    const params: any[] = [];

    if (authUser && authUser.role === "teacher") {
      const resolvedTeacherId = await resolveTeacherId(authUser);
      queryText += " WHERE (r.requested_by_teacher_id = $1 OR r.target_teacher_id = $1)";
      params.push(resolvedTeacherId);
    }

    queryText += " ORDER BY r.created_at DESC";

    const { rows } = await pool.query(queryText, params);
    
    const formatted = rows.map(r => ({
      id: r.id,
      classroomId: r.classroom_id,
      scheduleId: r.schedule_id,
      courseTitle: r.course_title,
      courseCode: r.course_code,
      batchName: r.batch_name,
      requestType: r.request_type,
      requestedByTeacherId: r.requested_by_teacher_id,
      requestedByTeacherName: r.requested_by_teacher_name,
      targetTeacherId: r.target_teacher_id,
      targetTeacherName: r.target_teacher_name,
      targetClassroomId: r.target_classroom_id,
      originalDate: r.original_date ? r.original_date.toISOString().split("T")[0] : "",
      originalTime: r.original_time,
      newDate: r.new_date ? r.new_date.toISOString().split("T")[0] : "",
      newStartTime: r.new_start_time,
      newEndTime: r.new_end_time,
      newRoom: r.new_room,
      reason: r.reason,
      status: r.status,
      createdAt: r.created_at,
    }));

    sendSuccess(res, formatted, "Reschedule and swap requests retrieved successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

/**
 * Create a new Reschedule or Slot Swap request
 */
export const createReschedule = async (req: Request, res: Response) => {
  try {
    const authUser = (req as AuthenticatedRequest).user;
    const {
      classroomId,
      scheduleId,
      requestType, // 'Reschedule' | 'Swap'
      targetTeacherId,
      targetClassroomId,
      originalDate,
      originalTime,
      newDate,
      newStartTime,
      newEndTime,
      newRoom,
      reason,
    } = req.body;

    if (!classroomId || !originalDate || !newDate || !newStartTime || !newEndTime || !reason) {
      return sendError(res, "Classroom, original date, new date, time, and reason are required", 400);
    }

    const resolvedTeacherId = (authUser && authUser.role === "teacher")
      ? await resolveTeacherId(authUser)
      : req.body.requestedByTeacherId;
    if (!resolvedTeacherId) return sendError(res, "Teacher ID is required", 400);

    // Ensure teacher owns the classroom they are rescheduling
    if (authUser && authUser.role === "teacher") {
      const { rows: clsCheck } = await pool.query(
        "SELECT id FROM classrooms WHERE id = $1 AND teacher_id = $2",
        [classroomId, resolvedTeacherId]
      );
      if (clsCheck.length === 0) {
        return sendError(res, "Forbidden: you can only reschedule your own classrooms", 403);
      }
    }

    const id = crypto.randomUUID();
    const status = requestType === "Swap" ? "Pending" : "Approved"; // Auto-approve single teacher reschedules or keep pending for swaps

    const { rows } = await pool.query(`
      INSERT INTO class_reschedules (
        id, classroom_id, schedule_id, request_type, requested_by_teacher_id,
        target_teacher_id, target_classroom_id, original_date, original_time,
        new_date, new_start_time, new_end_time, new_room, reason, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING *
    `, [
      id, classroomId, scheduleId || null, requestType || "Reschedule", resolvedTeacherId,
      targetTeacherId || null, targetClassroomId || null, originalDate, originalTime || "Scheduled Time",
      newDate, newStartTime, newEndTime, newRoom || null, reason, status
    ]);

    sendSuccess(res, rows[0], "Reschedule request created successfully", 201);
  } catch (err: any) {
    sendError(res, err.message);
  }
};

/**
 * Respond to or Update status of a Reschedule / Swap request (Approved, Rejected, Cancelled)
 */
export const updateRescheduleStatus = async (req: Request, res: Response) => {
  try {
    const authUser = (req as AuthenticatedRequest).user;
    const { id } = req.params;
    const { status } = req.body; // 'Approved' | 'Rejected' | 'Cancelled'

    if (!["Approved", "Rejected", "Cancelled"].includes(status)) {
      return sendError(res, "Invalid status update value", 400);
    }

    const { rows: existingRows } = await pool.query("SELECT * FROM class_reschedules WHERE id = $1", [id]);
    if (existingRows.length === 0) return sendError(res, "Reschedule request not found", 404);
    const existing = existingRows[0];

    if (authUser && authUser.role === "teacher") {
      const resolvedTeacherId = await resolveTeacherId(authUser);
      if (status === "Cancelled" && existing.requested_by_teacher_id !== resolvedTeacherId) {
        return sendError(res, "Forbidden: only the requester can cancel this request", 403);
      }
      if ((status === "Approved" || status === "Rejected") && existing.target_teacher_id !== resolvedTeacherId) {
        return sendError(res, "Forbidden: only the target teacher can approve or reject a swap request", 403);
      }
    }

    const { rows } = await pool.query(`
      UPDATE class_reschedules
      SET status = $1
      WHERE id = $2
      RETURNING *
    `, [status, id]);

    sendSuccess(res, rows[0], `Reschedule request ${status.toLowerCase()} successfully`);
  } catch (err: any) {
    sendError(res, err.message);
  }
};

const STANDARD_SLOTS = [
  { label: "08:30 AM - 10:00 AM", startTime: "08:30 AM", endTime: "10:00 AM" },
  { label: "10:00 AM - 11:30 AM", startTime: "10:00 AM", endTime: "11:30 AM" },
  { label: "11:30 AM - 01:00 PM", startTime: "11:30 AM", endTime: "01:00 PM" },
  { label: "02:00 PM - 03:30 PM", startTime: "02:00 PM", endTime: "03:30 PM" },
  { label: "03:30 PM - 05:00 PM", startTime: "03:30 PM", endTime: "05:00 PM" },
];

const DEFAULT_ROOMS = ["Room 401", "Room 402", "Room 405", "Seminar Room", "CSE Lab 301"];

/**
 * Conflict-Free Reschedule & Free-Room Recommender
 * Checks batch schedules, teacher schedules, approved reschedules, and occupied rooms for a given date.
 */
export const getRescheduleAvailability = async (req: Request, res: Response) => {
  try {
    const classroomId = String(req.query.classroomId || "");
    const dateStr = String(req.query.date || "");
    if (!classroomId || !dateStr) {
      return sendError(res, "classroomId and date query parameters are required", 400);
    }

    const parsedDate = new Date(dateStr);
    if (isNaN(parsedDate.getTime())) {
      return sendError(res, "Invalid target date", 400);
    }
    const dayName = parsedDate.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });

    const { rows: clsRows } = await pool.query(
      "SELECT id, batch_id, teacher_id, room FROM classrooms WHERE id = $1 LIMIT 1",
      [classroomId]
    );
    if (clsRows.length === 0) return sendError(res, "Classroom not found", 404);
    const targetCls = clsRows[0];

    const [{ rows: daySchedules }, { rows: dayReschedules }, { rows: roomRows }] = await Promise.all([
      pool.query(
        `SELECT cs.start_time, cs.end_time, cs.room, c.batch_id, c.teacher_id, cr.code as course_code
         FROM class_schedules cs
         JOIN classrooms c ON cs.classroom_id = c.id
         JOIN courses cr ON c.course_id = cr.id
         WHERE LOWER(cs.day) = LOWER($1)`,
        [dayName]
      ),
      pool.query(
        `SELECT r.new_start_time, r.new_end_time, r.new_room, c.batch_id, c.teacher_id, cr.code as course_code
         FROM class_reschedules r
         JOIN classrooms c ON r.classroom_id = c.id
         JOIN courses cr ON c.course_id = cr.id
         WHERE r.new_date = $1::date AND r.status = 'Approved'`,
        [dateStr]
      ),
      pool.query("SELECT DISTINCT room FROM classrooms WHERE room IS NOT NULL AND room <> ''").catch(() => ({ rows: [] })),
    ]);

    const allRooms = Array.from(
      new Set([
        ...roomRows.map((r: any) => String(r.room)),
        ...DEFAULT_ROOMS,
      ])
    );

    const normalizeTime = (t?: string) => String(t || "").trim().toUpperCase();

    const slots = STANDARD_SLOTS.map((slot) => {
      const slotStart = normalizeTime(slot.startTime);

      const batchScheduleClash = daySchedules.find(
        (s: any) => s.batch_id === targetCls.batch_id && normalizeTime(s.start_time) === slotStart
      ) || dayReschedules.find(
        (r: any) => r.batch_id === targetCls.batch_id && normalizeTime(r.new_start_time) === slotStart
      );

      const teacherScheduleClash = daySchedules.find(
        (s: any) => s.teacher_id === targetCls.teacher_id && normalizeTime(s.start_time) === slotStart
      ) || dayReschedules.find(
        (r: any) => r.teacher_id === targetCls.teacher_id && normalizeTime(r.new_start_time) === slotStart
      );

      const busyRooms = new Set([
        ...daySchedules
          .filter((s: any) => normalizeTime(s.start_time) === slotStart)
          .map((s: any) => String(s.room || "")),
        ...dayReschedules
          .filter((r: any) => normalizeTime(r.new_start_time) === slotStart)
          .map((r: any) => String(r.new_room || "")),
      ]);

      const freeRooms = allRooms.filter((rm) => !busyRooms.has(rm));
      const conflictReasons: string[] = [];
      if (batchScheduleClash) conflictReasons.push(`Batch busy (${batchScheduleClash.course_code})`);
      if (teacherScheduleClash) conflictReasons.push(`Instructor busy (${teacherScheduleClash.course_code})`);
      if (freeRooms.length === 0) conflictReasons.push("No free rooms");

      return {
        ...slot,
        isConflictFree: conflictReasons.length === 0,
        conflictReason: conflictReasons.join(" • ") || null,
        suggestedRoom: freeRooms.includes(targetCls.room) ? targetCls.room : (freeRooms[0] || targetCls.room),
        freeRooms: freeRooms.slice(0, 4),
      };
    });

    sendSuccess(res, {
      date: dateStr,
      dayName,
      slots,
    }, "Conflict-free slot availability analyzed");
  } catch (err: any) {
    sendError(res, err.message);
  }
};
