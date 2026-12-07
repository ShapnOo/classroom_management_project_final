import { Router } from "express";
import { authorizeRoles } from "../../middleware/auth.js";
import {
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from "../../controllers/admin/announcements.controller.js";

const router = Router();

router.get("/", getAnnouncements);
router.post("/", authorizeRoles("admin", "teacher"), createAnnouncement);
router.put("/:id", authorizeRoles("admin", "teacher"), updateAnnouncement);
router.delete("/:id", authorizeRoles("admin", "teacher"), deleteAnnouncement);

export default router;
