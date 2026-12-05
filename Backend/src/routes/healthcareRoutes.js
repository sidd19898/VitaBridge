import { Router } from "express";
import {
  getDoctors,
  getDoctorProfile,
  updateDoctorProfile,
  getPatientRecords,
  getPatientRecordByCode,
  updatePatientProfile,
  addDoctorEhrEntry,
  updateDoctorEhrEntry,
  deleteDoctorEhrEntry,
  getAppointments,
  createAppointment,
  updateAppointment,
  getPrescriptions,
  createPrescription,
  aiAssistantChat,
  getTeleconsultMessages,
  createTeleconsultMessage,
} from "../controllers/healthcareController.js";

const router = Router();

router.get("/doctors", getDoctors);
router.route("/doctors/profile").get(getDoctorProfile).patch(updateDoctorProfile);
router.get("/records", getPatientRecords);
router.get("/records/:code", getPatientRecordByCode);
router.patch("/records/:code/profile", updatePatientProfile);
router.post("/records/:code/ehr", addDoctorEhrEntry);
router.patch("/records/:code/ehr/:section/:entryId", updateDoctorEhrEntry);
router.delete("/records/:code/ehr/:section/:entryId", deleteDoctorEhrEntry);
router.route("/appointments").get(getAppointments).post(createAppointment);
router.patch("/appointments/:id", updateAppointment);
router.route("/prescriptions").get(getPrescriptions).post(createPrescription);
router.post("/ai/chat", aiAssistantChat);
router.route("/teleconsult/messages").get(getTeleconsultMessages).post(createTeleconsultMessage);

export default router;
