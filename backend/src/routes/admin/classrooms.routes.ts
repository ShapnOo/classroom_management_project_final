import { Router } from "express";
import { authorizeRoles } from "../../middleware/auth.js";
import {
  getClassrooms, getClassroomById, createClassroom, updateClassroom, deleteClassroom,
  getSchedules, createSchedule, deleteSchedule
} from "../../controllers/admin/classrooms.controller.js";

const router = Router();

// Class Schedules
router.get("/schedules/all", getSchedules);
router.get("/schedules", getSchedules);
router.post("/schedules", authorizeRoles("admin"), createSchedule);
router.delete("/schedules/:id", authorizeRoles("admin"), deleteSchedule);

// Classrooms CRUD
router.get("/", getClassrooms);
router.get("/:id", getClassroomById);
router.post("/", authorizeRoles("admin"), createClassroom);
router.put("/:id", authorizeRoles("admin", "teacher"), updateClassroom);
router.delete("/:id", authorizeRoles("admin"), deleteClassroom);

export default router;
