import { Router } from "express";
import {
  getDoctors,
  getDoctorProfile,
  updateDoctorProfile,
  getPatientRecords,
  getPatientRecordByCode,
  updatePatientProfile,
  getAppointments,
  createAppointment,
  updateAppointment,
  getPrescriptions,
  createPrescription,
  aiAssistantChat,
} from "../controllers/healthcareController.js";

const router = Router();

router.get("/doctors", getDoctors);
router.route("/doctors/profile").get(getDoctorProfile).patch(updateDoctorProfile);
router.get("/records", getPatientRecords);
router.get("/records/:code", getPatientRecordByCode);
router.patch("/records/:code/profile", updatePatientProfile);
router.route("/appointments").get(getAppointments).post(createAppointment);
router.patch("/appointments/:id", updateAppointment);
router.route("/prescriptions").get(getPrescriptions).post(createPrescription);
router.post("/ai/chat", aiAssistantChat);

export default router;
