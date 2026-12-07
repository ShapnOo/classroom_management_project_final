import { Request, Response } from "express";
import { pool } from "../../config/db.js";
import { sendSuccess, sendError } from "../../utils/response.js";
import type { AuthenticatedRequest } from "../../middleware/auth.js";
import crypto from "crypto";

const genId = () => crypto.randomUUID();

export const getAnnouncements = async (req: Request, res: Response) => {
  try {
    const { audienceType } = req.query;
    let queryText = "SELECT * FROM announcements";
    const params: any[] = [];
    if (audienceType) {
      queryText += " WHERE audience_type = $1";
      params.push(audienceType);
    }
    queryText += " ORDER BY date DESC, created_at DESC";

    const { rows } = await pool.query(queryText, params);
    sendSuccess(res, rows, "Announcements retrieved successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const createAnnouncement = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, content, audienceType, programId, batchId, courseId, priority, status, attachment, attachmentName, attachmentUrl } = req.body;
    const author = req.user;
    if (!author) {
      return sendError(res, "Unauthorized", 401);
    }
    if (!title || !content) {
      return sendError(res, "Title and content are required", 400);
    }
    const resolvedAttachmentName = attachmentName || attachment?.name || null;
    const resolvedAttachmentUrl = attachmentUrl || attachment?.dataUrl || null;
    const id = genId();
    const { rows } = await pool.query(`
      INSERT INTO announcements (id, title, content, date, author_id, author_name, author_role, audience_type, program_id, batch_id, course_id, status, priority, attachment_name, attachment_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) RETURNING *
    `, [
      id,
      title,
      content,
      new Date().toISOString().split("T")[0],
      author.id,
      author.name || "Administration",
      author.role === "teacher" ? "Teacher" : "Admin",
      audienceType || "Global",
      programId || null,
      batchId || null,
      courseId || null,
      status || "Published",
      priority || "Normal",
      resolvedAttachmentName,
      resolvedAttachmentUrl,
    ]);
    sendSuccess(res, rows[0], "Announcement created successfully", 201);
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const updateAnnouncement = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { rows: existingRows } = await pool.query("SELECT * FROM announcements WHERE id = $1", [id]);
    if (existingRows.length === 0) return sendError(res, "Announcement not found", 404);

    if (req.user?.role !== "admin" && existingRows[0].author_id !== req.user?.id) {
      return sendError(res, "Forbidden: you can only edit your own announcements", 403);
    }

    const { title, content, priority, status, audienceType, attachment, attachmentName, attachmentUrl } = req.body;
    const resolvedAttachmentName = attachmentName ?? attachment?.name ?? null;
    const resolvedAttachmentUrl = attachmentUrl ?? attachment?.dataUrl ?? null;
    const { rows } = await pool.query(`
      UPDATE announcements 
      SET title = COALESCE($1, title),
          content = COALESCE($2, content),
          priority = COALESCE($3, priority),
          status = COALESCE($4, status),
          audience_type = COALESCE($5, audience_type),
          attachment_name = COALESCE($6, attachment_name),
          attachment_url = COALESCE($7, attachment_url)
      WHERE id = $8 RETURNING *
    `, [title, content, priority, status, audienceType, resolvedAttachmentName, resolvedAttachmentUrl, id]);
    sendSuccess(res, rows[0], "Announcement updated successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};

export const deleteAnnouncement = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { rows: existingRows } = await pool.query("SELECT author_id FROM announcements WHERE id = $1", [id]);
    if (existingRows.length === 0) return sendError(res, "Announcement not found", 404);

    if (req.user?.role !== "admin" && existingRows[0].author_id !== req.user?.id) {
      return sendError(res, "Forbidden: you can only delete your own announcements", 403);
    }

    await pool.query("DELETE FROM announcements WHERE id = $1", [id]);
    sendSuccess(res, { id }, "Announcement deleted successfully");
  } catch (err: any) {
    sendError(res, err.message);
  }
};
