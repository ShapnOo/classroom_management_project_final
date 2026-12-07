import { Router } from "express";
import { authorizeRoles } from "../../middleware/auth.js";
import {
  getDepartments, createDepartment, updateDepartment, deleteDepartment,
  getPrograms, createProgram, updateProgram, deleteProgram,
  getSessions, createSession, updateSession, deleteSession,
  getBatches, createBatch, updateBatch, deleteBatch,
  getCourses, createCourse, updateCourse, deleteCourse,
  getSyllabusTopics, createSyllabusTopic, updateSyllabusTopic, deleteSyllabusTopic,
  executeBatchPromotion, getPromotionQueue, getPromotionHistory, getNonPromotedStudents, reintegrateStudent, submitImprovementMarks,
  getRescheduleRequests, updateRescheduleRequest,
  getCampusRooms, updateCampusRoom
} from "../../controllers/admin/academic.controller.js";

const router = Router();

// Departments
router.get("/departments", getDepartments);
router.post("/departments", authorizeRoles("admin"), createDepartment);
router.put("/departments/:id", authorizeRoles("admin"), updateDepartment);
router.delete("/departments/:id", authorizeRoles("admin"), deleteDepartment);

// Programs
router.get("/programs", getPrograms);
router.post("/programs", authorizeRoles("admin"), createProgram);
router.put("/programs/:id", authorizeRoles("admin"), updateProgram);
router.delete("/programs/:id", authorizeRoles("admin"), deleteProgram);

// Sessions
router.get("/sessions", getSessions);
router.post("/sessions", authorizeRoles("admin"), createSession);
router.put("/sessions/:id", authorizeRoles("admin"), updateSession);
router.delete("/sessions/:id", authorizeRoles("admin"), deleteSession);

// Batches
router.get("/batches", getBatches);
router.post("/batches", authorizeRoles("admin"), createBatch);
router.put("/batches/:id", authorizeRoles("admin"), updateBatch);
router.delete("/batches/:id", authorizeRoles("admin"), deleteBatch);

// Batch Promotion & Student Progression (Admin only)
router.get("/promotion-queue", authorizeRoles("admin"), getPromotionQueue);
router.get("/promotion-history", authorizeRoles("admin"), getPromotionHistory);
router.get("/non-promoted-students", authorizeRoles("admin"), getNonPromotedStudents);
router.post("/reintegrate-student", authorizeRoles("admin"), reintegrateStudent);
router.post("/submit-improvement-marks", authorizeRoles("admin"), submitImprovementMarks);
router.post("/batch-promotion", authorizeRoles("admin"), executeBatchPromotion);

// Reschedule Requests (Admin governance)
router.get("/reschedules", authorizeRoles("admin", "teacher"), getRescheduleRequests);
router.patch("/reschedules/:id", authorizeRoles("admin"), updateRescheduleRequest);

// Campus Rooms
router.get("/rooms", getCampusRooms);
router.patch("/rooms/:id", authorizeRoles("admin"), updateCampusRoom);

// Courses
router.get("/courses", getCourses);
router.post("/courses", authorizeRoles("admin"), createCourse);
router.put("/courses/:id", authorizeRoles("admin"), updateCourse);
router.delete("/courses/:id", authorizeRoles("admin"), deleteCourse);

// Syllabus Topics
router.get("/syllabus", getSyllabusTopics);
router.post("/syllabus", authorizeRoles("admin", "teacher"), createSyllabusTopic);
router.put("/syllabus/:id", authorizeRoles("admin", "teacher"), updateSyllabusTopic);
router.delete("/syllabus/:id", authorizeRoles("admin", "teacher"), deleteSyllabusTopic);

export default router;
