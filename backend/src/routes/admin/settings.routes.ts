import { Router } from "express";
import { authorizeRoles } from "../../middleware/auth.js";
import { getSettings, updateSettings } from "../../controllers/admin/settings.controller.js";

const router = Router();

router.get("/", getSettings);
router.put("/", authorizeRoles("admin"), updateSettings);

export default router;
