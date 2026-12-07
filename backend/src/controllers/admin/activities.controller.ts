import { Request, Response } from "express";
import { pool } from "../../config/db.js";
import { sendSuccess, sendError } from "../../utils/response.js";
import {
  canAccessClassroomAsTeacherOrAdmin,
  canAccessClassroomRecord,
  resolveTeacherId,
} from "../../utils/ownership.js";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import crypto from "crypto";

const genId = () => crypto.randomUUID();

// ── CLASS SESSIONS ────────────────────────────────────────────────────────────
export const getClassSessions = async (req: Request, res: Response) => {
  try {
    const { classroomId } = req.query;
    const authUser = (req as AuthenticatedRequest).user;
    let queryText = `
      SELECT cs.*, c.room, cr.title as course_title, cr.code as course_code,
             b.name as batch_name, t.name as teacher_name,
             (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = cs.id AND ar.status = 'present')::int as present_count,
             (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = cs.id AND ar.status = 'absent')::int as absent_count,
             (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = cs.id AND ar.status = 'late')::int as late_count
      FROM class_sessions cs
      JOIN classrooms c ON cs.classroom_id = c.id
      JOIN courses cr ON c.course_id = cr.id
      JOIN batches b ON c.batch_id = b.id
      JOIN teachers t ON c.teacher_id = t.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];
    if (classroomId) {
      params.push(classroomId);
      conditions.push(`cs.classroom_id = $${params.length}`);
    }
    if (authUser?.role === "teacher") {
      const teacherId = await resolveTeacherId(authUser);
      params.push(teacherId);
      conditions.push(`c.teacher_id = $${params.length}`);
    }
    if (conditions.length > 0) {
      queryText += " WHERE " + conditions.join(" AND ");
    }
    queryText += " ORDER BY cs.conducted_at DESC";

    const { rows } = await pool.query(queryText, params);
    sendSuccess(res, rows, "Class sessions retrieved successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const createClassSession = async (req: Request, res: Response) => {
  try {
    const { id: reqId, classroomId, date, topicCovered, notes, duration, slideSummary } = req.body;
    if (!classroomId || !topicCovered) {
      return sendError(res, "Classroom ID and topic are required", 400);
    }
    if (!(await canAccessClassroomAsTeacherOrAdmin(req, classroomId))) {
      return sendError(res, "Forbidden: you can only record sessions for your own classrooms", 403);
    }
    const id = reqId || genId();
    const { rows } = await pool.query(`
      INSERT INTO class_sessions (id, classroom_id, date, topic_covered, notes, duration, slide_summary)
      VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
      ON CONFLICT (id) DO UPDATE SET
        topic_covered = EXCLUDED.topic_covered,
        notes = EXCLUDED.notes,
        duration = EXCLUDED.duration,
        slide_summary = COALESCE(EXCLUDED.slide_summary, class_sessions.slide_summary)
      RETURNING *
    `, [id, classroomId, date || new Date().toISOString(), topicCovered, notes || "", duration || "1h 30m", slideSummary ? JSON.stringify(slideSummary) : null]);
    sendSuccess(res, rows[0], "Class session recorded successfully", 201);
  } catch (err: any) {
    sendError(res, err.message);
  }
};

// ── ATTENDANCE ────────────────────────────────────────────────────────────────
export const getAttendanceLogs = async (req: Request, res: Response) => {
  try {
    const { classroomId, sessionId } = req.query;
    const authUser = (req as AuthenticatedRequest).user;
    let queryText = `
      SELECT ar.*, s.name as student_name, s.roll_no as student_roll_no, s.email as student_email,
             cs.topic_covered, cs.date as session_date
      FROM attendance_records ar
      JOIN students s ON ar.student_id = s.id
      JOIN class_sessions cs ON ar.session_id = cs.id
      JOIN classrooms c ON ar.classroom_id = c.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (classroomId) {
      params.push(classroomId);
      conditions.push(`ar.classroom_id = $${params.length}`);
    }
    if (sessionId) {
      params.push(sessionId);
      conditions.push(`ar.session_id = $${params.length}`);
    }
    if (authUser?.role === "teacher") {
      const teacherId = await resolveTeacherId(authUser);
      params.push(teacherId);
      conditions.push(`c.teacher_id = $${params.length}`);
    }

    if (conditions.length > 0) {
      queryText += " WHERE " + conditions.join(" AND ");
    }
    queryText += " ORDER BY cs.date DESC, s.roll_no ASC";

    const { rows } = await pool.query(queryText, params);
    sendSuccess(res, rows, "Attendance logs retrieved successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const saveAttendance = async (req: Request, res: Response) => {
  const client = await pool.connect();
  try {
    const { records } = req.body; // Array of { sessionId, classroomId, studentId, status }
    if (!records || !Array.isArray(records)) {
      return sendError(res, "Records array is required", 400);
    }
    const classroomIds = Array.from(new Set(records.map((r: any) => r.classroomId).filter(Boolean)));
    for (const cid of classroomIds) {
      if (!(await canAccessClassroomAsTeacherOrAdmin(req, cid))) {
        return sendError(res, "Forbidden: you can only record attendance for your own classrooms", 403);
      }
    }

    await client.query("BEGIN");
    for (const r of records) {
      const id = genId();
      await client.query(`
        INSERT INTO attendance_records (id, session_id, classroom_id, student_id, status)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (session_id, student_id) DO UPDATE SET status = EXCLUDED.status
      `, [id, r.sessionId, r.classroomId, r.studentId, r.status]);
    }
    await client.query("COMMIT");
    sendSuccess(res, { count: records.length }, "Attendance saved successfully");
  } catch (err: any) {
    await client.query("ROLLBACK");
    sendError(res, err.message);
  } finally {
    client.release();
  }
};

// ── ASSIGNMENTS ───────────────────────────────────────────────────────────────
export const getAssignments = async (req: Request, res: Response) => {
  try {
    const { classroomId } = req.query;
    const authUser = (req as AuthenticatedRequest).user;
    let queryText = `
      SELECT a.*, cr.title as course_title, cr.code as course_code, b.name as batch_name, t.name as teacher_name
      FROM assignments a
      JOIN classrooms c ON a.classroom_id = c.id
      JOIN courses cr ON c.course_id = cr.id
      JOIN batches b ON c.batch_id = b.id
      JOIN teachers t ON c.teacher_id = t.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];
    if (classroomId) {
      params.push(classroomId);
      conditions.push(`a.classroom_id = $${params.length}`);
    }
    if (authUser?.role === "teacher") {
      const teacherId = await resolveTeacherId(authUser);
      params.push(teacherId);
      conditions.push(`c.teacher_id = $${params.length}`);
    }
    if (conditions.length > 0) {
      queryText += " WHERE " + conditions.join(" AND ");
    }
    queryText += " ORDER BY a.due_date DESC";

    const { rows } = await pool.query(queryText, params);
    sendSuccess(res, rows, "Assignments retrieved successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const createAssignment = async (req: Request, res: Response) => {
  try {
    const { classroomId, title, description, dueDate, totalMarks, status } = req.body;
    if (!classroomId || !title || !dueDate) {
      return sendError(res, "Classroom, title, and due date are required", 400);
    }
    if (!(await canAccessClassroomAsTeacherOrAdmin(req, classroomId))) {
      return sendError(res, "Forbidden: you can only create assignments for your own classrooms", 403);
    }
    const id = genId();
    const { rows } = await pool.query(`
      INSERT INTO assignments (id, classroom_id, title, description, due_date, total_marks, status, submissions)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 0) RETURNING *
    `, [id, classroomId, title, description || "", dueDate, totalMarks || 20, status || "Active"]);
    sendSuccess(res, rows[0], "Assignment created successfully", 201);
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const updateAssignment = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const access = await canAccessClassroomRecord(req, "assignments", id);
    if (!access.exists) return sendError(res, "Assignment not found", 404);
    if (!access.allowed) return sendError(res, "Forbidden: you cannot update another teacher's assignment", 403);

    const { title, description, dueDate, totalMarks, status, submissions } = req.body;
    const { rows } = await pool.query(`
      UPDATE assignments 
      SET title = COALESCE($1, title),
          description = COALESCE($2, description),
          due_date = COALESCE($3, due_date),
          total_marks = COALESCE($4, total_marks),
          status = COALESCE($5, status),
          submissions = COALESCE($6, submissions)
      WHERE id = $7 RETURNING *
    `, [title, description, dueDate, totalMarks, status, submissions, id]);
    sendSuccess(res, rows[0], "Assignment updated successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const deleteAssignment = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const access = await canAccessClassroomRecord(req, "assignments", id);
    if (!access.exists) return sendError(res, "Assignment not found", 404);
    if (!access.allowed) return sendError(res, "Forbidden: you cannot delete another teacher's assignment", 403);

    await pool.query("DELETE FROM assignments WHERE id = $1", [id]);
    sendSuccess(res, { id }, "Assignment deleted successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const getAssignmentSubmissions = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const access = await canAccessClassroomRecord(req, "assignments", id);
    if (!access.exists) return sendError(res, "Assignment not found", 404);
    if (!access.allowed) return sendError(res, "Forbidden: you cannot view submissions for another teacher's assignment", 403);
    const { rows } = await pool.query(`
      SELECT sub.*, s.name as student_name, s.roll_no as student_roll_no, s.email as student_email
      FROM assignment_submissions sub
      JOIN students s ON sub.student_id = s.id
      WHERE sub.assignment_id = $1
      ORDER BY sub.submitted_at DESC
    `, [id]);
    sendSuccess(res, rows, "Assignment submissions retrieved successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};


// ── TESTS ─────────────────────────────────────────────────────────────────────
export const getTests = async (req: Request, res: Response) => {
  try {
    const { classroomId } = req.query;
    const authUser = (req as AuthenticatedRequest).user;
    let queryText = `
      SELECT tst.*, cr.title as course_title, cr.code as course_code, b.name as batch_name, t.name as teacher_name
      FROM tests tst
      JOIN classrooms c ON tst.classroom_id = c.id
      JOIN courses cr ON c.course_id = cr.id
      JOIN batches b ON c.batch_id = b.id
      JOIN teachers t ON c.teacher_id = t.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];
    if (classroomId) {
      params.push(classroomId);
      conditions.push(`tst.classroom_id = $${params.length}`);
    }
    if (authUser?.role === "teacher") {
      const teacherId = await resolveTeacherId(authUser);
      params.push(teacherId);
      conditions.push(`c.teacher_id = $${params.length}`);
    }
    if (conditions.length > 0) {
      queryText += " WHERE " + conditions.join(" AND ");
    }
    queryText += " ORDER BY tst.test_date DESC";

    const { rows } = await pool.query(queryText, params);
    sendSuccess(res, rows, "Tests retrieved successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const createTest = async (req: Request, res: Response) => {
  try {
    const { classroomId, title, description, testDate, duration, totalMarks, status } = req.body;
    if (!classroomId || !title || !testDate) {
      return sendError(res, "Classroom, title, and test date are required", 400);
    }
    if (!(await canAccessClassroomAsTeacherOrAdmin(req, classroomId))) {
      return sendError(res, "Forbidden: you can only create tests for your own classrooms", 403);
    }
    const id = genId();
    const { rows } = await pool.query(`
      INSERT INTO tests (id, classroom_id, title, description, test_date, duration, total_marks, status, submissions)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 0) RETURNING *
    `, [id, classroomId, title, description || "", testDate, duration || "1h", totalMarks || 25, status || "Upcoming"]);
    sendSuccess(res, rows[0], "Test scheduled successfully", 201);
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const updateTest = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const access = await canAccessClassroomRecord(req, "tests", id);
    if (!access.exists) return sendError(res, "Test not found", 404);
    if (!access.allowed) return sendError(res, "Forbidden: you cannot update another teacher's test", 403);

    const { title, description, testDate, duration, totalMarks, status, submissions } = req.body;
    const { rows } = await pool.query(`
      UPDATE tests 
      SET title = COALESCE($1, title),
          description = COALESCE($2, description),
          test_date = COALESCE($3, test_date),
          duration = COALESCE($4, duration),
          total_marks = COALESCE($5, total_marks),
          status = COALESCE($6, status),
          submissions = COALESCE($7, submissions)
      WHERE id = $8 RETURNING *
    `, [title, description, testDate, duration, totalMarks, status, submissions, id]);
    sendSuccess(res, rows[0], "Test updated successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const deleteTest = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const access = await canAccessClassroomRecord(req, "tests", id);
    if (!access.exists) return sendError(res, "Test not found", 404);
    if (!access.allowed) return sendError(res, "Forbidden: you cannot delete another teacher's test", 403);

    await pool.query("DELETE FROM tests WHERE id = $1", [id]);
    sendSuccess(res, { id }, "Test deleted successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

// ── RESULTS & GRADES ──────────────────────────────────────────────────────────
export const getResults = async (req: Request, res: Response) => {
  try {
    const { classroomId } = req.query;
    const authUser = (req as AuthenticatedRequest).user;
    let queryText = `
      SELECT gr.*, s.name as student_name, s.roll_no as student_roll_no,
             cr.title as course_title, cr.code as course_code, b.name as batch_name,
             a.title as assignment_title, tst.title as test_title
      FROM grade_records gr
      JOIN students s ON gr.student_id = s.id
      JOIN classrooms c ON gr.classroom_id = c.id
      JOIN courses cr ON c.course_id = cr.id
      JOIN batches b ON c.batch_id = b.id
      LEFT JOIN assignments a ON gr.assignment_id = a.id
      LEFT JOIN tests tst ON gr.test_id = tst.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];
    if (classroomId) {
      params.push(classroomId);
      conditions.push(`gr.classroom_id = $${params.length}`);
    }
    if (authUser?.role === "teacher") {
      const teacherId = await resolveTeacherId(authUser);
      params.push(teacherId);
      conditions.push(`c.teacher_id = $${params.length}`);
    }
    if (conditions.length > 0) {
      queryText += " WHERE " + conditions.join(" AND ");
    }
    queryText += " ORDER BY s.roll_no ASC, gr.created_at DESC";

    const { rows } = await pool.query(queryText, params);
    sendSuccess(res, rows, "Grade records retrieved successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const saveGradeRecord = async (req: Request, res: Response) => {
  try {
    const { classroomId, studentId, assignmentId, testId, obtainedMarks, totalMarks, remarks } = req.body;
    if (!classroomId || !studentId || obtainedMarks === undefined || totalMarks === undefined) {
      return sendError(res, "Classroom, student, obtained marks, and total marks are required", 400);
    }
    if (!(await canAccessClassroomAsTeacherOrAdmin(req, classroomId))) {
      return sendError(res, "Forbidden: you can only grade students in your own classrooms", 403);
    }
    
    let record: any;
    const { rows: updated } = await pool.query(`
      UPDATE grade_records
      SET obtained_marks = $1, total_marks = $2, remarks = $3
      WHERE classroom_id = $4 AND student_id = $5
        AND assignment_id IS NOT DISTINCT FROM $6
        AND test_id IS NOT DISTINCT FROM $7
      RETURNING *
    `, [obtainedMarks, totalMarks, remarks || "", classroomId, studentId, assignmentId || null, testId || null]);

    if (updated.length > 0) {
      record = updated[0];
    } else {
      const { rows: inserted } = await pool.query(`
        INSERT INTO grade_records (id, classroom_id, student_id, assignment_id, test_id, obtained_marks, total_marks, remarks)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *
      `, [genId(), classroomId, studentId, assignmentId || null, testId || null, obtainedMarks, totalMarks, remarks || ""]);
      record = inserted[0];
    }

    // 1. If grading an assignment, update or create entry in assignment_submissions table
    if (assignmentId) {
      const subId = genId();
      await pool.query(`
        INSERT INTO assignment_submissions (id, assignment_id, student_id, obtained_marks, feedback, graded_at, status)
        VALUES ($1, $2, $3, $4, $5, NOW(), 'Graded')
        ON CONFLICT (student_id, assignment_id)
        DO UPDATE SET 
          obtained_marks = EXCLUDED.obtained_marks,
          feedback = EXCLUDED.feedback,
          graded_at = NOW(),
          status = 'Graded'
      `, [subId, assignmentId, studentId, obtainedMarks, remarks || ""]);

      await pool.query(`
        UPDATE assignments 
        SET submissions = (SELECT COUNT(DISTINCT student_id)::int FROM grade_records WHERE assignment_id = $1)
        WHERE id = $1
      `, [assignmentId]);
    }

    // 2. If grading a test, update test submissions count
    if (testId) {
      await pool.query(`
        UPDATE tests 
        SET submissions = (SELECT COUNT(DISTINCT student_id)::int FROM grade_records WHERE test_id = $1)
        WHERE id = $1
      `, [testId]);
    }

    // 3. Sync continuous evaluation summary to student_transcripts
    const { rows: clsRows } = await pool.query(
      `SELECT c.course_id, COALESCE(c.semester, cr.semester, 'Semester 1') as semester
       FROM classrooms c
       JOIN courses cr ON c.course_id = cr.id
       WHERE c.id = $1`,
      [classroomId]
    );
    if (clsRows.length > 0) {
      const courseId = clsRows[0].course_id;
      const resolvedSemester = clsRows[0].semester || "Semester 1";

      const { rows: ctAvg } = await pool.query(`
        SELECT COALESCE(AVG((obtained_marks / NULLIF(total_marks, 0)) * 15.0), 0) as weighted_ct
        FROM grade_records
        WHERE student_id = $1 AND classroom_id = $2 AND test_id IS NOT NULL
      `, [studentId, classroomId]);

      const { rows: assnAvg } = await pool.query(`
        SELECT COALESCE(AVG((obtained_marks / NULLIF(total_marks, 0)) * 10.0), 0) as weighted_assn
        FROM grade_records
        WHERE student_id = $1 AND classroom_id = $2 AND assignment_id IS NOT NULL
      `, [studentId, classroomId]);

      const ctMark = Math.round(Number(ctAvg[0]?.weighted_ct || 0) * 100) / 100;
      const assnMark = Math.round(Number(assnAvg[0]?.weighted_assn || 0) * 100) / 100;

      // Preserve existing project/attendance/midterm/final marks if already present
      const { rows: existingTr } = await pool.query(
        `SELECT proj_mark, att_mark, midterm_mark, final_exam_mark FROM student_transcripts WHERE student_id = $1 AND course_id = $2`,
        [studentId, courseId]
      );
      const projMark = Number(existingTr[0]?.proj_mark || 0);
      const attMark = Number(existingTr[0]?.att_mark || 0);
      const midtermMark = Number(existingTr[0]?.midterm_mark || 0);
      const finalExamMark = Number(existingTr[0]?.final_exam_mark || 0);
      const totalScore = Math.min(100, Math.round((ctMark + assnMark + projMark + attMark + midtermMark + finalExamMark) * 100) / 100);
      const { grade: letterGrade, gpa: gradePoint } = calcLetterAndGpa(totalScore);

      const trId = genId();
      await pool.query(`
        INSERT INTO student_transcripts (id, student_id, course_id, semester, ct_mark, assn_mark, proj_mark, att_mark, midterm_mark, final_exam_mark, total_score, letter_grade, grade_point)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        ON CONFLICT (student_id, course_id)
        DO UPDATE SET
          semester = EXCLUDED.semester,
          ct_mark = EXCLUDED.ct_mark,
          assn_mark = EXCLUDED.assn_mark,
          total_score = EXCLUDED.total_score,
          letter_grade = EXCLUDED.letter_grade,
          grade_point = EXCLUDED.grade_point
      `, [trId, studentId, courseId, resolvedSemester, ctMark, assnMark, projMark, attMark, midtermMark, finalExamMark, totalScore, letterGrade, gradePoint]);
    }

    sendSuccess(res, record, "Grade recorded and saved to database successfully", 200);
  } catch (err: any) {
    sendError(res, err.message);
  }
};

function calcLetterAndGpa(score: number): { grade: string; gpa: number } {
  if (score >= 80) return { grade: "A+", gpa: 4.00 };
  if (score >= 75) return { grade: "A", gpa: 3.75 };
  if (score >= 70) return { grade: "A-", gpa: 3.50 };
  if (score >= 65) return { grade: "B+", gpa: 3.25 };
  if (score >= 60) return { grade: "B", gpa: 3.00 };
  if (score >= 55) return { grade: "B-", gpa: 2.75 };
  if (score >= 50) return { grade: "C+", gpa: 2.50 };
  if (score >= 45) return { grade: "C", gpa: 2.25 };
  if (score >= 40) return { grade: "D", gpa: 2.00 };
  return { grade: "F", gpa: 0.00 };
}

export const publishCourseEvaluation = async (req: Request, res: Response) => {
  const client = await pool.connect();
  try {
    const { classroomId, courseId: bodyCourseId, semester: bodySemester, evaluations } = req.body;
    if (!Array.isArray(evaluations) || evaluations.length === 0) {
      return sendError(res, "evaluations array is required", 400);
    }
    if (classroomId && !(await canAccessClassroomAsTeacherOrAdmin(req, classroomId))) {
      return sendError(res, "Forbidden: you can only publish grades for your own classrooms", 403);
    }
    if (!classroomId && (req as AuthenticatedRequest).user?.role === "teacher") {
      return sendError(res, "Classroom ID is required for teacher grade publishing", 400);
    }

    let resolvedCourseId = bodyCourseId;
    let resolvedSemester = bodySemester || "Semester 1";

    if (classroomId) {
      const { rows: clsRows } = await client.query(
        `SELECT c.course_id, COALESCE(c.semester, cr.semester, 'Semester 1') as semester
         FROM classrooms c
         JOIN courses cr ON c.course_id = cr.id
         WHERE c.id = $1`,
        [classroomId]
      );
      if (clsRows.length > 0) {
        resolvedCourseId = resolvedCourseId || clsRows[0].course_id;
        resolvedSemester = bodySemester || clsRows[0].semester || "Semester 1";
      }
    }

    if (!resolvedCourseId) {
      return sendError(res, "Course ID or valid Classroom ID is required", 400);
    }

    await client.query("BEGIN");
    let savedCount = 0;

    for (const ev of evaluations) {
      if (!ev.studentId) continue;
      const ctMark = Number(ev.ctMark) || 0;
      const assnMark = Number(ev.assnMark) || 0;
      const projMark = Number(ev.projMark) || 0;
      const attMark = Number(ev.attMark) || 0;
      const midtermMark = Number(ev.midtermMark) || 0;
      const finalExamMark = Number(ev.finalExamMark) || 0;
      const totalScore = ev.totalScore !== undefined
        ? Number(ev.totalScore)
        : Math.min(100, Math.round((ctMark + assnMark + projMark + attMark + midtermMark + finalExamMark) * 100) / 100);
      const computed = calcLetterAndGpa(totalScore);
      const letterGrade = ev.letterGrade || computed.grade;
      const gradePoint = ev.gradePoint !== undefined ? Number(ev.gradePoint) : computed.gpa;

      await client.query(`
        INSERT INTO student_transcripts (
          id, student_id, course_id, semester,
          ct_mark, assn_mark, proj_mark, att_mark, midterm_mark, final_exam_mark,
          total_score, letter_grade, grade_point
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        ON CONFLICT (student_id, course_id)
        DO UPDATE SET
          semester = EXCLUDED.semester,
          ct_mark = EXCLUDED.ct_mark,
          assn_mark = EXCLUDED.assn_mark,
          proj_mark = EXCLUDED.proj_mark,
          att_mark = EXCLUDED.att_mark,
          midterm_mark = EXCLUDED.midterm_mark,
          final_exam_mark = EXCLUDED.final_exam_mark,
          total_score = EXCLUDED.total_score,
          letter_grade = EXCLUDED.letter_grade,
          grade_point = EXCLUDED.grade_point
      `, [
        genId(),
        ev.studentId,
        resolvedCourseId,
        resolvedSemester,
        ctMark,
        assnMark,
        projMark,
        attMark,
        midtermMark,
        finalExamMark,
        totalScore,
        letterGrade,
        gradePoint,
      ]);
      savedCount++;
    }

    await client.query("COMMIT");
    sendSuccess(res, { savedCount, courseId: resolvedCourseId, semester: resolvedSemester }, `Published final transcript grades for ${savedCount} students.`);
  } catch (err: any) {
    await client.query("ROLLBACK");
    sendError(res, err.message);
  } finally {
    client.release();
  }
};

// ── COURSE MATERIALS ─────────────────────────────────────────────────────────
export const getMaterials = async (req: Request, res: Response) => {
  try {
    const { classroomId, courseId } = req.query;
    const authUser = (req as AuthenticatedRequest).user;
    let queryText = `
      SELECT cm.*, cr.title as course_title, cr.code as course_code
      FROM course_materials cm
      LEFT JOIN courses cr ON cm.course_id = cr.id
      LEFT JOIN classrooms c ON cm.classroom_id = c.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];
    if (classroomId) {
      params.push(classroomId);
      conditions.push(`cm.classroom_id = $${params.length}`);
    } else if (courseId) {
      params.push(courseId);
      conditions.push(`cm.course_id = $${params.length}`);
    }
    if (authUser?.role === "teacher") {
      const teacherId = await resolveTeacherId(authUser);
      params.push(teacherId);
      conditions.push(`(c.teacher_id = $${params.length} OR EXISTS (SELECT 1 FROM classrooms tc WHERE tc.course_id = cm.course_id AND tc.teacher_id = $${params.length}))`);
    }
    if (conditions.length > 0) {
      queryText += " WHERE " + conditions.join(" AND ");
    }
    queryText += " ORDER BY cm.uploaded_at DESC";

    const { rows } = await pool.query(queryText, params);
    sendSuccess(res, rows, "Course materials retrieved successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const createMaterial = async (req: Request, res: Response) => {
  try {
    const { classroomId, courseId, title, description, fileName, fileType, fileData, fileSize, totalSlides, lastSlide } = req.body;
    if (!title || !fileName) {
      return sendError(res, "Title and fileName are required", 400);
    }
    if (classroomId && !(await canAccessClassroomAsTeacherOrAdmin(req, classroomId))) {
      return sendError(res, "Forbidden: you can only upload materials to your own classrooms", 403);
    }
    if (!classroomId && (req as AuthenticatedRequest).user?.role === "teacher") {
      return sendError(res, "Classroom ID is required for teacher material uploads", 400);
    }
    const id = req.body.id || genId();
    const totSlides = Math.max(1, Number(totalSlides) || 1);
    const lstSlide = Math.max(1, Number(lastSlide) || 1);
    const { rows } = await pool.query(`
      INSERT INTO course_materials (
        id, classroom_id, course_id, title, description, file_name, file_type, file_data, file_size, last_slide, total_slides
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        description = EXCLUDED.description,
        file_name = EXCLUDED.file_name,
        file_type = EXCLUDED.file_type,
        file_size = EXCLUDED.file_size,
        last_slide = EXCLUDED.last_slide,
        total_slides = EXCLUDED.total_slides
      RETURNING *
    `, [id, classroomId || null, courseId || null, title, description || "", fileName, fileType || "application/pdf", fileData || "", fileSize || "1.0 MB", lstSlide, totSlides]);
    sendSuccess(res, rows[0], "Material uploaded successfully", 201);
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const deleteMaterial = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const access = await canAccessClassroomRecord(req, "course_materials", id);
    if (!access.exists) return sendError(res, "Material not found", 404);
    if (!access.allowed) return sendError(res, "Forbidden: you cannot delete another teacher's material", 403);

    await pool.query("DELETE FROM course_materials WHERE id = $1", [id]);
    sendSuccess(res, { id }, "Material deleted successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

// ── SLIDE DECK PERSISTENT STATE (DATABASE STORED) ───────────────────────────
export const getSlideState = async (req: Request, res: Response) => {
  try {
    const { materialId } = req.params;
    const { rows } = await pool.query(
      "SELECT * FROM material_slide_states WHERE material_id = $1",
      [materialId]
    );

    if (rows.length > 0) {
      const row = rows[0];
      return sendSuccess(res, {
        materialId: row.material_id,
        lastSlide: Number(row.last_slide) || 1,
        totalSlides: Number(row.total_slides) || 1,
        materialTitle: row.material_title || "",
        updatedAt: row.updated_at,
        classroomId: row.classroom_id,
        teacherId: row.teacher_id,
      }, "Slide state retrieved from database");
    }

    // Default if not saved yet
    sendSuccess(res, {
      materialId,
      lastSlide: 1,
      totalSlides: 8,
      materialTitle: "",
      updatedAt: null,
    }, "Default initial slide state");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const saveSlideState = async (req: Request, res: Response) => {
  try {
    const { materialId } = req.params;
    const { lastSlide, totalSlides, classroomId, teacherId, materialTitle } = req.body;
    if (classroomId && !(await canAccessClassroomAsTeacherOrAdmin(req, classroomId))) {
      return sendError(res, "Forbidden: you cannot update slide state for another teacher's classroom", 403);
    }

    const slideNum = Math.max(1, Number(lastSlide) || 1);
    const totalNum = Math.max(slideNum, Number(totalSlides) || 8);
    const id = genId();

    const { rows } = await pool.query(`
      INSERT INTO material_slide_states (
        id, material_id, classroom_id, teacher_id, last_slide, total_slides, material_title, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
      ON CONFLICT (material_id) DO UPDATE SET
        last_slide = EXCLUDED.last_slide,
        total_slides = EXCLUDED.total_slides,
        classroom_id = COALESCE(EXCLUDED.classroom_id, material_slide_states.classroom_id),
        teacher_id = COALESCE(EXCLUDED.teacher_id, material_slide_states.teacher_id),
        material_title = COALESCE(EXCLUDED.material_title, material_slide_states.material_title),
        updated_at = CURRENT_TIMESTAMP
      RETURNING *;
    `, [id, materialId, classroomId || null, teacherId || null, slideNum, totalNum, materialTitle || ""]);

    // Also sync to course_materials table if material exists
    await pool.query(
      "UPDATE course_materials SET last_slide = $1, total_slides = $2 WHERE id = $3",
      [slideNum, totalNum, materialId]
    ).catch(() => {});

    const saved = rows[0];
    sendSuccess(res, {
      materialId: saved.material_id,
      lastSlide: Number(saved.last_slide),
      totalSlides: Number(saved.total_slides),
      materialTitle: saved.material_title,
      updatedAt: saved.updated_at,
    }, "Slide state stored permanently in PostgreSQL database");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const getAllSlideStates = async (req: Request, res: Response) => {
  try {
    const { rows } = await pool.query("SELECT * FROM material_slide_states");
    const statesMap: Record<string, { lastSlide: number; totalSlides: number; materialTitle: string; updatedAt: string }> = {};
    rows.forEach((r: any) => {
      statesMap[r.material_id] = {
        lastSlide: Number(r.last_slide) || 1,
        totalSlides: Number(r.total_slides) || 1,
        materialTitle: r.material_title || "",
        updatedAt: r.updated_at,
      };
    });
    sendSuccess(res, statesMap, "All slide states retrieved from database");
  } catch (err: any) {
    sendError(res, err.message);
  }
};


