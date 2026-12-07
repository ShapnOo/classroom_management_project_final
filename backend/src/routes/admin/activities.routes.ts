import { Router } from "express";
import { authorizeRoles } from "../../middleware/auth.js";
import {
  getClassSessions, createClassSession,
  getAttendanceLogs, saveAttendance,
  getAssignments, createAssignment, updateAssignment, deleteAssignment,
  getAssignmentSubmissions,
  getTests, createTest, updateTest, deleteTest,
  getResults, saveGradeRecord, publishCourseEvaluation,
  getMaterials, createMaterial, deleteMaterial,
  getSlideState, saveSlideState, getAllSlideStates
} from "../../controllers/admin/activities.controller.js";

const router = Router();

// Sessions & Attendance
router.get("/sessions", getClassSessions);
router.post("/sessions", authorizeRoles("admin", "teacher"), createClassSession);
router.get("/attendance", getAttendanceLogs);
router.post("/attendance", authorizeRoles("admin", "teacher"), saveAttendance);

// Assignments
router.get("/assignments", getAssignments);
router.post("/assignments", authorizeRoles("admin", "teacher"), createAssignment);
router.get("/assignments/:id/submissions", authorizeRoles("admin", "teacher"), getAssignmentSubmissions);
router.put("/assignments/:id", authorizeRoles("admin", "teacher"), updateAssignment);
router.delete("/assignments/:id", authorizeRoles("admin", "teacher"), deleteAssignment);

// Tests
router.get("/tests", getTests);
router.post("/tests", authorizeRoles("admin", "teacher"), createTest);
router.put("/tests/:id", authorizeRoles("admin", "teacher"), updateTest);
router.delete("/tests/:id", authorizeRoles("admin", "teacher"), deleteTest);

// Grades
router.get("/results", authorizeRoles("admin", "teacher"), getResults);
router.post("/results", authorizeRoles("admin", "teacher"), saveGradeRecord);
router.post("/evaluation/publish", authorizeRoles("admin", "teacher"), publishCourseEvaluation);

// Materials & Slide States
router.get("/materials", getMaterials);
router.post("/materials", authorizeRoles("admin", "teacher"), createMaterial);
router.delete("/materials/:id", authorizeRoles("admin", "teacher"), deleteMaterial);
router.get("/materials/slide-states", getAllSlideStates);
router.get("/materials/slide-state/:materialId", getSlideState);
router.put("/materials/slide-state/:materialId", authorizeRoles("admin", "teacher"), saveSlideState);
router.post("/materials/slide-state/:materialId", authorizeRoles("admin", "teacher"), saveSlideState);

export default router;

