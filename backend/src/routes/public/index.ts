import { Router } from "express";
import {
  lookupStudentAdmission,
  verifyStudentOtp,
  submitStudentOnboarding,
  getPublicLandingData,
} from "../../controllers/public/onboarding.controller.js";
import { verifyTranscriptCode } from "../../controllers/public/verify.controller.js";

const router = Router();

// Public Landing Page Data & Stats
router.get("/landing-data", getPublicLandingData);

// Public Cryptographic Transcript Verification
router.get("/verify-transcript/:code", verifyTranscriptCode);

// E-Recruitment / Student Verification & Onboarding API
router.post("/onboarding/lookup", lookupStudentAdmission);
router.post("/onboarding/verify-otp", verifyStudentOtp);
router.post("/onboarding/submit", submitStudentOnboarding);

export default router;

