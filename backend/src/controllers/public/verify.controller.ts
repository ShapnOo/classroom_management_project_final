import { Request, Response } from "express";
import crypto from "crypto";
import { pool } from "../../config/db.js";
import { sendSuccess, sendError } from "../../utils/response.js";

const SIGNING_SECRET = process.env.JWT_SECRET || "super_secret_jwt_key_scholaris_academic_2026";

/**
 * Deterministic HMAC-based verification code tied to student roll number.
 * Format: SC-<ROLL_NO>-<10_HEX_SIG>
 */
export function computeTranscriptCode(rollNo: string): string {
  const cleanRoll = String(rollNo || "").trim().toUpperCase();
  const sig = crypto
    .createHmac("sha256", SIGNING_SECRET)
    .update(`scholaris-transcript:${cleanRoll}`)
    .digest("hex")
    .slice(0, 10)
    .toUpperCase();
  return `SC-${cleanRoll}-${sig}`;
}

export const verifyTranscriptCode = async (req: Request, res: Response) => {
  try {
    const rawCode = Array.isArray(req.params.code) ? req.params.code[0] : req.params.code;
    const code = String(rawCode || "").trim().toUpperCase();

    const parts = code.split("-");
    if (parts.length < 3 || parts[0] !== "SC") {
      return sendError(res, "Invalid transcript verification code format", 400);
    }

    const sig = parts[parts.length - 1];
    const rollNo = parts.slice(1, parts.length - 1).join("-");
    const expected = computeTranscriptCode(rollNo);

    if (expected !== `SC-${rollNo}-${sig}`) {
      return sendError(res, "Transcript signature mismatch: record could not be verified", 403);
    }

    const { rows: studentRows } = await pool.query(
      `SELECT s.id, s.roll_no, s.name, s.email, s.verification_status,
              b.name as batch_name, b.code as batch_code,
              p.name as program_name, p.code as program_code
       FROM students s
       LEFT JOIN batches b ON s.batch_id = b.id
       LEFT JOIN programs p ON b.program_id = p.id
       WHERE UPPER(TRIM(s.roll_no)) = $1
       LIMIT 1`,
      [rollNo]
    );

    if (studentRows.length === 0) {
      return sendError(res, "No student record found for verification code", 404);
    }

    const student = studentRows[0];
    const { rows: transcripts } = await pool.query(
      `SELECT st.semester, st.total_score, st.letter_grade, st.grade_point,
              c.code as course_code, c.title as course_title, c.credits as course_credits
       FROM student_transcripts st
       JOIN courses c ON st.course_id = c.id
       WHERE st.student_id = $1
       ORDER BY st.semester ASC, c.code ASC`,
      [student.id]
    );

    let totalPoints = 0;
    let totalCredits = 0;
    transcripts.forEach((t) => {
      const cr = Number(t.course_credits) || 3;
      const gp = Number(t.grade_point) || 0;
      totalPoints += cr * gp;
      totalCredits += cr;
    });
    const cgpa = totalCredits > 0 ? Number((totalPoints / totalCredits).toFixed(2)) : 0;

    sendSuccess(res, {
      verified: true,
      verificationCode: expected,
      verifiedAt: new Date().toISOString(),
      student: {
        name: student.name,
        rollNo: student.roll_no,
        programName: student.program_name || "Undergraduate Program",
        programCode: student.program_code || "",
        batchName: student.batch_name || "",
        verificationStatus: student.verification_status || "Approved",
      },
      cgpa,
      totalCreditsCompleted: totalCredits,
      totalCoursesCompleted: transcripts.length,
      transcripts: transcripts.map((t) => ({
        semester: t.semester,
        courseCode: t.course_code,
        courseTitle: t.course_title,
        credits: Number(t.course_credits) || 3,
        totalScore: Number(t.total_score) || 0,
        letterGrade: t.letter_grade,
        gradePoint: Number(t.grade_point) || 0,
      })),
    }, "Official academic transcript verified");
  } catch (err: any) {
    sendError(res, err.message);
  }
};
