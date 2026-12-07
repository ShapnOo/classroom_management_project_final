import { Request, Response } from "express";
import crypto from "crypto";
import { pool } from "../../config/db.js";
import { sendSuccess, sendError } from "../../utils/response.js";
import { canAccessClassroomAsTeacherOrAdmin, resolveTeacherId } from "../../utils/ownership.js";
import { resolveStudentContext } from "../student/student.controller.js";
import type { AuthenticatedRequest } from "../../middleware/auth.js";

const genId = () => crypto.randomUUID();
const normId = (val?: string | string[]) => (Array.isArray(val) ? val[0] : val) || "";

/**
 * Teacher generates a 6-digit self-attendance PIN (valid 15 min) tied to an active session.
 */
export const generateCheckinPin = async (req: Request, res: Response) => {
  try {
    const classroomId = normId(req.params.id);
    if (!(await canAccessClassroomAsTeacherOrAdmin(req, classroomId))) {
      return sendError(res, "Forbidden: you cannot open check-in for another teacher's classroom", 403);
    }

    const teacherId = await resolveTeacherId((req as AuthenticatedRequest).user);
    const { topic, durationMinutes = 15 } = req.body || {};
    const resolvedTopic = String(topic || "Live Lecture Session").trim();

    // Reuse or create today's class session so student self-check-ins immediately map to attendance_records
    const todayDate = new Date().toISOString().split("T")[0];
    let sessionId: string | null = null;
    const { rows: existingSess } = await pool.query(
      `SELECT id FROM class_sessions
       WHERE classroom_id = $1 AND date::date = $2::date
       ORDER BY conducted_at DESC LIMIT 1`,
      [classroomId, todayDate]
    );
    if (existingSess.length > 0) {
      sessionId = existingSess[0].id;
    } else {
      sessionId = genId();
      await pool.query(
        `INSERT INTO class_sessions (id, classroom_id, date, topic_covered, notes, duration)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [sessionId, classroomId, new Date().toISOString(), resolvedTopic, "Live PIN Check-In Session", "1h 30m"]
      );
    }

    // Expire previous PINs for this classroom
    await pool.query(
      "UPDATE live_attendance_codes SET expires_at = NOW() WHERE classroom_id = $1 AND expires_at > NOW()",
      [classroomId]
    );

    const pinCode = String(Math.floor(100000 + Math.random() * 900000));
    const minutes = Math.min(60, Math.max(2, Number(durationMinutes) || 15));
    const expiresAt = new Date(Date.now() + minutes * 60 * 1000).toISOString();
    const id = genId();

    await pool.query(
      `INSERT INTO live_attendance_codes (id, classroom_id, session_id, teacher_id, pin_code, topic, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, classroomId, sessionId, teacherId, pinCode, resolvedTopic, expiresAt]
    );

    sendSuccess(res, { id, classroomId, sessionId, pinCode, topic: resolvedTopic, expiresAt }, "Live check-in PIN generated", 201);
  } catch (err: any) {
    sendError(res, err.message);
  }
};

/**
 * Teacher gets live classroom state: active check-in PIN + checked-in student IDs + active poll tally.
 */
export const getTeacherLiveState = async (req: Request, res: Response) => {
  try {
    const classroomId = normId(req.params.id);
    if (!(await canAccessClassroomAsTeacherOrAdmin(req, classroomId))) {
      return sendError(res, "Forbidden", 403);
    }

    const { rows: pinRows } = await pool.query(
      `SELECT id, session_id, pin_code, topic, expires_at
       FROM live_attendance_codes
       WHERE classroom_id = $1 AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [classroomId]
    );

    const activePin = pinRows[0] || null;
    let checkedInStudentIds: string[] = [];
    if (activePin?.session_id) {
      const { rows: attRows } = await pool.query(
        `SELECT student_id FROM attendance_records WHERE session_id = $1 AND status IN ('present', 'late')`,
        [activePin.session_id]
      );
      checkedInStudentIds = attRows.map((r) => r.student_id);
    }

    const { rows: pollRows } = await pool.query(
      `SELECT id, question, options, is_active, expires_at, created_at
       FROM live_polls
       WHERE classroom_id = $1
       ORDER BY created_at DESC LIMIT 1`,
      [classroomId]
    );

    let activePoll: any = null;
    if (pollRows[0]) {
      const p = pollRows[0];
      const { rows: voteRows } = await pool.query(
        `SELECT option_key, COUNT(*)::int as count FROM live_poll_votes WHERE poll_id = $1 GROUP BY option_key`,
        [p.id]
      );
      const tally: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, total: 0 };
      voteRows.forEach((v) => {
        tally[v.option_key] = Number(v.count) || 0;
        tally.total += Number(v.count) || 0;
      });
      activePoll = {
        id: p.id,
        question: p.question,
        options: p.options,
        isActive: Boolean(p.is_active) && (!p.expires_at || new Date(p.expires_at) > new Date()),
        expiresAt: p.expires_at,
        votes: tally,
      };
    }

    sendSuccess(res, {
      activePin: activePin
        ? {
            id: activePin.id,
            sessionId: activePin.session_id,
            pinCode: activePin.pin_code,
            topic: activePin.topic,
            expiresAt: activePin.expires_at,
          }
        : null,
      checkedInStudentIds,
      activePoll,
    }, "Live state retrieved");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

/**
 * Teacher launches a real-time concept poll synced to all students in the classroom.
 */
export const launchLivePoll = async (req: Request, res: Response) => {
  try {
    const classroomId = normId(req.params.id);
    if (!(await canAccessClassroomAsTeacherOrAdmin(req, classroomId))) {
      return sendError(res, "Forbidden", 403);
    }

    const { question, options, durationSeconds = 120 } = req.body;
    if (!question || !Array.isArray(options) || options.length < 2) {
      return sendError(res, "Question and at least 2 options are required", 400);
    }

    await pool.query("UPDATE live_polls SET is_active = FALSE WHERE classroom_id = $1 AND is_active = TRUE", [classroomId]);

    const id = genId();
    const expiresAt = new Date(Date.now() + Math.max(30, Number(durationSeconds) || 120) * 1000).toISOString();
    await pool.query(
      `INSERT INTO live_polls (id, classroom_id, question, options, is_active, expires_at)
       VALUES ($1, $2, $3, $4::jsonb, TRUE, $5)`,
      [id, classroomId, String(question).trim(), JSON.stringify(options), expiresAt]
    );

    sendSuccess(res, {
      id,
      classroomId,
      question,
      options,
      isActive: true,
      expiresAt,
      votes: { A: 0, B: 0, C: 0, D: 0, total: 0 },
    }, "Live poll launched", 201);
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const closeLivePoll = async (req: Request, res: Response) => {
  try {
    const classroomId = normId(req.params.id);
    if (!(await canAccessClassroomAsTeacherOrAdmin(req, classroomId))) {
      return sendError(res, "Forbidden", 403);
    }
    await pool.query("UPDATE live_polls SET is_active = FALSE WHERE classroom_id = $1", [classroomId]);
    sendSuccess(res, { closed: true }, "Live poll closed");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const getSlideAnnotations = async (req: Request, res: Response) => {
  try {
    const materialId = normId(req.params.materialId);
    const { rows } = await pool.query(
      "SELECT drawings, updated_at FROM slide_annotations WHERE material_id = $1 LIMIT 1",
      [materialId]
    );
    sendSuccess(res, {
      materialId,
      drawings: rows[0]?.drawings || {},
      updatedAt: rows[0]?.updated_at || null,
    }, "Slide annotations retrieved");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const saveSlideAnnotations = async (req: Request, res: Response) => {
  try {
    const materialId = normId(req.params.materialId);
    const { classroomId, drawings } = req.body;
    if (classroomId && !(await canAccessClassroomAsTeacherOrAdmin(req, classroomId))) {
      return sendError(res, "Forbidden", 403);
    }
    const id = genId();
    const { rows } = await pool.query(
      `INSERT INTO slide_annotations (id, material_id, classroom_id, drawings, updated_at)
       VALUES ($1, $2, $3, $4::jsonb, CURRENT_TIMESTAMP)
       ON CONFLICT (material_id) DO UPDATE SET
         drawings = EXCLUDED.drawings,
         classroom_id = COALESCE(EXCLUDED.classroom_id, slide_annotations.classroom_id),
         updated_at = CURRENT_TIMESTAMP
       RETURNING drawings, updated_at`,
      [id, materialId, classroomId || null, JSON.stringify(drawings || {})]
    );
    sendSuccess(res, rows[0], "Slide annotations saved");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

/**
 * Student polls live state for a classroom (active check-in PIN flag, active poll, live slide position).
 */
export const getStudentClassroomLiveState = async (req: Request, res: Response) => {
  try {
    const student = await resolveStudentContext(req);
    if (!student) return sendError(res, "Student profile not found", 404);
    const classroomId = normId(req.params.id);

    const { rows: clsRows } = await pool.query(
      "SELECT id FROM classrooms WHERE id = $1 AND batch_id = $2 LIMIT 1",
      [classroomId, student.batch_id]
    );
    if (clsRows.length === 0) return sendError(res, "Forbidden: not enrolled in this classroom", 403);

    const { rows: pinRows } = await pool.query(
      `SELECT id, session_id, topic, expires_at
       FROM live_attendance_codes
       WHERE classroom_id = $1 AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [classroomId]
    );

    let alreadyCheckedIn = false;
    if (pinRows[0]?.session_id) {
      const { rows: attRows } = await pool.query(
        `SELECT status FROM attendance_records WHERE session_id = $1 AND student_id = $2 LIMIT 1`,
        [pinRows[0].session_id, student.id]
      );
      alreadyCheckedIn = attRows.length > 0 && ["present", "late"].includes(attRows[0].status);
    }

    const { rows: pollRows } = await pool.query(
      `SELECT id, question, options, expires_at
       FROM live_polls
       WHERE classroom_id = $1 AND is_active = TRUE AND (expires_at IS NULL OR expires_at > NOW())
       ORDER BY created_at DESC LIMIT 1`,
      [classroomId]
    );

    let activePoll: any = null;
    if (pollRows[0]) {
      const p = pollRows[0];
      const [{ rows: voteRows }, { rows: myVoteRows }] = await Promise.all([
        pool.query(
          `SELECT option_key, COUNT(*)::int as count FROM live_poll_votes WHERE poll_id = $1 GROUP BY option_key`,
          [p.id]
        ),
        pool.query(
          `SELECT option_key FROM live_poll_votes WHERE poll_id = $1 AND student_id = $2 LIMIT 1`,
          [p.id, student.id]
        ),
      ]);
      const tally: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, total: 0 };
      voteRows.forEach((v) => {
        tally[v.option_key] = Number(v.count) || 0;
        tally.total += Number(v.count) || 0;
      });
      activePoll = {
        id: p.id,
        question: p.question,
        options: p.options,
        expiresAt: p.expires_at,
        myVote: myVoteRows[0]?.option_key || null,
        votes: tally,
      };
    }

    const { rows: slideRows } = await pool.query(
      `SELECT material_id, material_title, last_slide, total_slides, updated_at
       FROM material_slide_states
       WHERE classroom_id = $1
       ORDER BY updated_at DESC LIMIT 1`,
      [classroomId]
    );

    sendSuccess(res, {
      checkinOpen: Boolean(pinRows[0]),
      checkinTopic: pinRows[0]?.topic || null,
      checkinExpiresAt: pinRows[0]?.expires_at || null,
      alreadyCheckedIn,
      activePoll,
      liveSlide: slideRows[0]
        ? {
            materialId: slideRows[0].material_id,
            materialTitle: slideRows[0].material_title,
            lastSlide: Number(slideRows[0].last_slide) || 1,
            totalSlides: Number(slideRows[0].total_slides) || 1,
            updatedAt: slideRows[0].updated_at,
          }
        : null,
    }, "Student live state retrieved");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

/**
 * Student submits 6-digit PIN for instant attendance check-in.
 */
export const studentPinCheckin = async (req: Request, res: Response) => {
  try {
    const student = await resolveStudentContext(req);
    if (!student) return sendError(res, "Student profile not found", 404);
    const classroomId = normId(req.params.id);
    const { pinCode } = req.body || {};
    if (!pinCode) return sendError(res, "6-digit check-in PIN is required", 400);

    const { rows: clsRows } = await pool.query(
      "SELECT id FROM classrooms WHERE id = $1 AND batch_id = $2 LIMIT 1",
      [classroomId, student.batch_id]
    );
    if (clsRows.length === 0) return sendError(res, "Forbidden: not enrolled in this classroom", 403);

    const { rows: pinRows } = await pool.query(
      `SELECT id, session_id, pin_code, topic
       FROM live_attendance_codes
       WHERE classroom_id = $1 AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [classroomId]
    );
    if (pinRows.length === 0) {
      return sendError(res, "No active attendance check-in session is open right now", 400);
    }
    const activePin = pinRows[0];
    if (String(pinCode).trim() !== String(activePin.pin_code).trim()) {
      return sendError(res, "Invalid 6-digit check-in PIN. Please verify the code from your instructor.", 400);
    }

    await pool.query(
      `INSERT INTO attendance_records (id, session_id, classroom_id, student_id, status)
       VALUES ($1, $2, $3, $4, 'present')
       ON CONFLICT (session_id, student_id) DO UPDATE SET status = 'present'`,
      [genId(), activePin.session_id, classroomId, student.id]
    );

    sendSuccess(res, {
      checkedIn: true,
      sessionId: activePin.session_id,
      topic: activePin.topic,
      status: "present",
    }, "Attendance recorded via Live Check-In PIN!");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

/**
 * Student submits or changes vote on an active live concept poll.
 */
export const submitStudentPollVote = async (req: Request, res: Response) => {
  try {
    const student = await resolveStudentContext(req);
    if (!student) return sendError(res, "Student profile not found", 404);
    const pollId = normId(req.params.pollId);
    const { optionKey } = req.body || {};

    if (!["A", "B", "C", "D"].includes(String(optionKey))) {
      return sendError(res, "Valid optionKey (A, B, C, or D) is required", 400);
    }

    const { rows: pollRows } = await pool.query(
      `SELECT lp.id, lp.classroom_id
       FROM live_polls lp
       JOIN classrooms c ON lp.classroom_id = c.id
       WHERE lp.id = $1 AND c.batch_id = $2 AND lp.is_active = TRUE AND (lp.expires_at IS NULL OR lp.expires_at > NOW())
       LIMIT 1`,
      [pollId, student.batch_id]
    );
    if (pollRows.length === 0) {
      return sendError(res, "Poll not found, expired, or not accessible to your batch", 404);
    }

    await pool.query(
      `INSERT INTO live_poll_votes (id, poll_id, student_id, option_key)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (poll_id, student_id) DO UPDATE SET option_key = EXCLUDED.option_key`,
      [genId(), pollId, student.id, optionKey]
    );

    sendSuccess(res, { pollId, optionKey }, "Vote recorded");
  } catch (err: any) {
    sendError(res, err.message);
  }
};
