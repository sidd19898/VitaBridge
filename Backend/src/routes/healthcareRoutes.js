import { Router } from "express";
import {
  getDoctors,
  getPatientRecords,
  getPatientRecordByCode,
  getAppointments,
  createAppointment,
  updateAppointment,
  getPrescriptions,
  createPrescription,
  aiAssistantChat,
} from "../controllers/healthcareController.js";

const router = Router();

router.get("/doctors", getDoctors);
router.get("/records", getPatientRecords);
router.get("/records/:code", getPatientRecordByCode);
router.route("/appointments").get(getAppointments).post(createAppointment);
router.patch("/appointments/:id", updateAppointment);
router.route("/prescriptions").get(getPrescriptions).post(createPrescription);
router.post("/ai/chat", aiAssistantChat);

export default router;
