import { Router } from "express";
import { authorizeRoles } from "../../middleware/auth.js";
import {
  getTeachers, createTeacher, updateTeacher, deleteTeacher,
  getStudents, createStudent, updateStudent, deleteStudent,
  getAdmins, createAdmin, deleteAdmin,
  approveStudent, rejectStudent
} from "../../controllers/admin/users.controller.js";

const router = Router();

// Teachers (readable by portal roles; mutations admin-only)
router.get("/teachers", getTeachers);
router.post("/teachers", authorizeRoles("admin"), createTeacher);
router.put("/teachers/:id", authorizeRoles("admin"), updateTeacher);
router.delete("/teachers/:id", authorizeRoles("admin"), deleteTeacher);

// Students (readable by admin/teacher; mutations admin-only)
router.get("/students", authorizeRoles("admin", "teacher"), getStudents);
router.post("/students", authorizeRoles("admin"), createStudent);
router.put("/students/:id", authorizeRoles("admin"), updateStudent);
router.post("/students/:id/approve", authorizeRoles("admin"), approveStudent);
router.post("/students/:id/reject", authorizeRoles("admin"), rejectStudent);
router.delete("/students/:id", authorizeRoles("admin"), deleteStudent);

// Admins (strictly admin-only)
router.get("/admins", authorizeRoles("admin"), getAdmins);
router.post("/admins", authorizeRoles("admin"), createAdmin);
router.delete("/admins/:id", authorizeRoles("admin"), deleteAdmin);

export default router;
