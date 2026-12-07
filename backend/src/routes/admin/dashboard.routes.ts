import { Router } from "express";
import { authorizeRoles } from "../../middleware/auth.js";
import { getAdminDashboardSummary, getTeacherDashboardSummary } from "../../controllers/admin/dashboard.controller.js";

const router = Router();

router.get("/", authorizeRoles("admin"), getAdminDashboardSummary);
router.get("/teacher-stats", authorizeRoles("admin", "teacher"), getTeacherDashboardSummary);

export default router;
