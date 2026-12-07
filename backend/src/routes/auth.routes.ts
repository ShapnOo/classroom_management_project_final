import { Router } from "express";
import { login, getProfile, changePassword, logout } from "../controllers/auth.controller.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

router.post("/login", login);
router.get("/me", authenticateToken, getProfile);
router.post("/change-password", authenticateToken, changePassword);
router.post("/logout", logout);

export default router;
