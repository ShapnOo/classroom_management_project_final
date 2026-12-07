import { Router } from "express";
import { authorizeRoles } from "../../middleware/auth.js";
import { getDashboardStats, getAttendanceReport, getStudentTranscript, getSessionSemesterResults, getAtRiskRadar } from "../../controllers/admin/reports.controller.js";

const router = Router();

router.get("/dashboard-stats", authorizeRoles("admin", "teacher"), getDashboardStats);
router.get("/attendance", authorizeRoles("admin", "teacher"), getAttendanceReport);
router.get("/transcripts/:studentId", authorizeRoles("admin", "teacher", "student"), getStudentTranscript);
router.get("/session-semester-results", authorizeRoles("admin", "teacher"), getSessionSemesterResults);
router.get("/at-risk", authorizeRoles("admin", "teacher"), getAtRiskRadar);

export default router;
