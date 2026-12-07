import { Router } from "express";
import { optionalAuth } from "../../middleware/auth.js";
import {
  getStudentDashboard,
  getStudentClassrooms,
  getStudentClassroomDetail,
  getStudentCoursesRoadmap,
  getStudentSchedules,
  getStudentMaterials,
  getStudentAssignments,
  submitAssignment,
  getStudentTests,
  getStudentAttendance,
  getStudentResults,
  getStudentProfile,
  updateStudentProfile,
  getStudentAnnouncements,
  getStudentReschedules,
} from "../../controllers/student/student.controller.js";
import {
  getStudentClassroomLiveState,
  studentPinCheckin,
  submitStudentPollVote,
} from "../../controllers/teacher/live.controller.js";

const router = Router();

// Apply optional JWT authorization middleware so authenticated requests decode req.user
router.use(optionalAuth);

router.get("/dashboard", getStudentDashboard);
router.get("/classrooms", getStudentClassrooms);
router.get("/classrooms/:id", getStudentClassroomDetail);
router.get("/classrooms/:id/live", getStudentClassroomLiveState);
router.post("/classrooms/:id/checkin", studentPinCheckin);
router.post("/polls/:pollId/vote", submitStudentPollVote);
router.get("/courses", getStudentCoursesRoadmap);
router.get("/schedules", getStudentSchedules);
router.get("/materials", getStudentMaterials);
router.get("/assignments", getStudentAssignments);
router.post("/assignments/:id/submit", submitAssignment);
router.get("/tests", getStudentTests);
router.get("/attendance", getStudentAttendance);
router.get("/results", getStudentResults);
router.get("/profile", getStudentProfile);
router.put("/profile", updateStudentProfile);
router.get("/announcements", getStudentAnnouncements);
router.get("/reschedules", getStudentReschedules);

export default router;
