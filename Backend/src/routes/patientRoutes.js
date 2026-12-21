// Technology: Express Router (Patient Profile Endpoints)
import { Router } from "express";
import {
  getMyPatientProfile,
  updateMyPatientProfile,
  getPatientProfileByCode,
  updatePatientProfileByCode,
} from "../controllers/patientController.js";
import { protect } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";

const router = Router();

router
  .route("/me")
  .get(protect, requireRole("patient"), getMyPatientProfile)
  .patch(protect, requireRole("patient"), updateMyPatientProfile);

router
  .route("/:code")
  .get(getPatientProfileByCode)
  .patch(updatePatientProfileByCode);

export default router;
