import { Router } from "express";
import { authenticateToken, authorizeRoles } from "../../middleware/auth.js";
import { getTeacherDashboardSummary } from "../../controllers/admin/dashboard.controller.js";
import { getClassrooms, getClassroomById, getSchedules, getClassroomPolicy, saveClassroomPolicy } from "../../controllers/admin/classrooms.controller.js";
import { 
  getCourses, 
  getSyllabusTopics, 
  createSyllabusTopic, 
  updateSyllabusTopic, 
  deleteSyllabusTopic 
} from "../../controllers/admin/academic.controller.js";
import { getStudents } from "../../controllers/admin/users.controller.js";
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

// Apply JWT Authentication and Teacher/Admin Role Requirement
router.use(authenticateToken, authorizeRoles("teacher", "admin"));

// Dedicated Teacher Portal Endpoints
router.get("/dashboard", getTeacherDashboardSummary);
router.get("/classrooms", getClassrooms);
router.get("/classrooms/:id", getClassroomById);
router.get("/classrooms/:id/policy", getClassroomPolicy);
router.put("/classrooms/:id/policy", saveClassroomPolicy);
router.get("/schedules", getSchedules);

router.get("/courses", getCourses);
router.get("/syllabus", getSyllabusTopics);
router.post("/syllabus", createSyllabusTopic);
router.put("/syllabus/:id", updateSyllabusTopic);
router.delete("/syllabus/:id", deleteSyllabusTopic);
router.get("/students", getStudents);

// Activities, Attendance & Grading
router.get("/sessions", getClassSessions);
router.post("/sessions", createClassSession);
router.get("/attendance", getAttendanceLogs);
router.post("/attendance", saveAttendance);

router.get("/assignments", getAssignments);
router.post("/assignments", createAssignment);
router.get("/assignments/:id/submissions", getAssignmentSubmissions);
router.put("/assignments/:id", updateAssignment);
router.delete("/assignments/:id", deleteAssignment);

router.get("/tests", getTests);
router.post("/tests", createTest);
router.put("/tests/:id", updateTest);
router.delete("/tests/:id", deleteTest);

router.get("/results", getResults);
router.post("/results", saveGradeRecord);
router.post("/evaluation/publish", publishCourseEvaluation);

router.get("/materials", getMaterials);
router.post("/materials", createMaterial);
router.delete("/materials/:id", deleteMaterial);
router.get("/materials/slide-states", getAllSlideStates);
router.get("/materials/slide-state/:materialId", getSlideState);
router.put("/materials/slide-state/:materialId", saveSlideState);
router.post("/materials/slide-state/:materialId", saveSlideState);

import { getReschedules, createReschedule, updateRescheduleStatus, getRescheduleAvailability } from "../../controllers/teacher/reschedule.controller.js";
import { getTeacherProfile, updateTeacherProfile, updateTeacherSettings } from "../../controllers/teacher/profile.controller.js";
import { getAtRiskRadar } from "../../controllers/admin/reports.controller.js";
import {
  generateCheckinPin,
  getTeacherLiveState,
  launchLivePoll,
  closeLivePoll,
  getSlideAnnotations,
  saveSlideAnnotations,
} from "../../controllers/teacher/live.controller.js";

// Teacher Profile & Notification Settings
router.get("/profile", getTeacherProfile);
router.put("/profile", updateTeacherProfile);
router.put("/settings", updateTeacherSettings);
router.get("/at-risk", getAtRiskRadar);

// Two-Way Live Classroom Sync & Saved Slide Annotations
router.post("/classrooms/:id/checkin-pin", generateCheckinPin);
router.get("/classrooms/:id/live-state", getTeacherLiveState);
router.post("/classrooms/:id/poll", launchLivePoll);
router.post("/classrooms/:id/poll/close", closeLivePoll);
router.get("/materials/:materialId/annotations", getSlideAnnotations);
router.put("/materials/:materialId/annotations", saveSlideAnnotations);

// Class Rescheduling & Teacher Slot Exchange
router.get("/reschedules", getReschedules);
router.get("/reschedules/availability", getRescheduleAvailability);
router.post("/reschedules", createReschedule);
router.put("/reschedules/:id/status", updateRescheduleStatus);

export default router;
