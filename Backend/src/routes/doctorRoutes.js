// Technology: Express Router (Doctor Profile & Nearby Clinic Endpoints)
import { Router } from "express";
import {
  getMyDoctorProfile,
  updateMyDoctorProfile,
  getDoctorProfilePublic,
  updateDoctorProfilePublic,
  getNearbyClinicsAndDoctors,
} from "../controllers/doctorController.js";
import { protect } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";

const router = Router();

router
  .route("/me")
  .get(protect, requireRole("doctor"), getMyDoctorProfile)
  .patch(protect, requireRole("doctor"), updateMyDoctorProfile);

router.get("/nearby", getNearbyClinicsAndDoctors);
router.route("/profile").get(getDoctorProfilePublic).patch(updateDoctorProfilePublic);

export default router;
