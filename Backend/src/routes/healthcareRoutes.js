// Technology: Express Router (Doctors, Records, Appointments, AI & Teleconsultation Endpoints)
import { Router } from "express";
import {
  getDoctors,
  trackClinicDistance,
  findNearbyDoctorsFromMap,
  getDoctorReviews,
  createDoctorReview,
  getDoctorProfile,
  updateDoctorProfile,
  getPatientRecords,
  getPatientRecordByCode,
  updatePatientProfile,
  addDoctorEhrEntry,
  updateDoctorEhrEntry,
  deleteDoctorEhrEntry,
  getAppointments,
  getAppointmentQueueSummary,
  createAppointment,
  updateAppointment,
  cancelAppointment,
  rescheduleAppointment,
  saveAppointmentNotes,
  getPrescriptions,
  createPrescription,
  updatePrescription,
  deletePrescription,
  aiAssistantChat,
  recommendDoctorsByAi,
  getTeleconsultMessages,
  createTeleconsultMessage,
  getTeleconsultIceServers,
} from "../controllers/healthcareController.js";

const router = Router();

router.get("/doctors", getDoctors);
router.post("/doctors/track-distance", trackClinicDistance);
router.post("/doctors/nearby-search", findNearbyDoctorsFromMap);
router.route("/doctors/reviews").get(getDoctorReviews).post(createDoctorReview);
router.route("/doctors/profile").get(getDoctorProfile).patch(updateDoctorProfile);
router.get("/records", getPatientRecords);
router.get("/records/:code", getPatientRecordByCode);
router.patch("/records/:code/profile", updatePatientProfile);
router.post("/records/:code/ehr", addDoctorEhrEntry);
router.patch("/records/:code/ehr/:section/:entryId", updateDoctorEhrEntry);
router.delete("/records/:code/ehr/:section/:entryId", deleteDoctorEhrEntry);
router.get("/appointments/queue-summary", getAppointmentQueueSummary);
router.route("/appointments").get(getAppointments).post(createAppointment);
router.patch("/appointments/:id/cancel", cancelAppointment);
router.patch("/appointments/:id/reschedule", rescheduleAppointment);
router.post("/appointments/:id/notes", saveAppointmentNotes);
router.patch("/appointments/:id", updateAppointment);
router.route("/prescriptions").get(getPrescriptions).post(createPrescription);
router.route("/prescriptions/:id").patch(updatePrescription).delete(deletePrescription);
router.post("/ai/chat", aiAssistantChat);
router.post("/ai/recommend-doctors", recommendDoctorsByAi);
router.route("/teleconsult/messages").get(getTeleconsultMessages).post(createTeleconsultMessage);
router.get("/teleconsult/ice-servers", getTeleconsultIceServers);

export default router;
