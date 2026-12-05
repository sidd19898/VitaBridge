import Doctor from "../models/Doctor.js";
import PatientRecord from "../models/PatientRecord.js";
import Appointment from "../models/Appointment.js";
import Prescription from "../models/Prescription.js";
import Connection from "../models/Connection.js";
import TeleconsultMessage from "../models/TeleconsultMessage.js";
import { findBlockedScheduleXDrug } from "../utils/scheduleX.js";

const EHR_SECTIONS = {
  medicalHistory: "medicalHistory",
  prescriptions: "prescriptions",
  allergies: "allergies",
};

function escapeRegex(value = "") {
  return value.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeDoctorName(name = "") {
  return name.trim().toLowerCase();
}

async function assertAcceptedConnection(patientCode, doctorName, res) {
  if (!doctorName?.trim()) {
    res.status(400);
    throw new Error("Doctor name is required");
  }
  const connection = await Connection.findOne({
    patientCode,
    doctorName: new RegExp(`^${escapeRegex(doctorName)}$`, "i"),
    status: "accepted",
  });
  if (!connection) {
    res.status(403);
    throw new Error("Access denied: Doctor must accept the patient's appointment request first.");
  }
  return connection;
}

function assertDoctorOwnsEntry(entry, doctorName, res) {
  const owner = normalizeDoctorName(entry?.doctor || "");
  const actor = normalizeDoctorName(doctorName || "");
  if (!actor || owner !== actor) {
    res.status(403);
    throw new Error(
      "Access denied: You can only edit or delete EHR entries created by you. Other doctors' entries are read-only."
    );
  }
}

export async function getDoctors(req, res, next) {
  try {
    const { search = "", specialty = "", maxFee, availability = "", facilityType = "", language = "" } = req.query;
    const query = {};

    if (search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [{ name: regex }, { specialty: regex }, { clinic: regex }];
    }
    if (specialty && specialty !== "All Specialties") {
      query.specialty = specialty;
    }
    if (maxFee) {
      query.fee = { $lte: Number(maxFee) };
    }
    if (availability && availability !== "Availability") {
      query.availability = availability;
    }
    if (facilityType && facilityType !== "Clinic vs Hospital") {
      query.facilityType = facilityType;
    }
    if (language && language !== "Languages") {
      query.languages = language;
    }

    const doctors = await Doctor.find(query).sort({ distanceKm: 1 });
    res.json({ success: true, data: doctors });
  } catch (error) {
    next(error);
  }
}

export async function getDoctorProfile(req, res, next) {
  try {
    const name = req.query.name || "Dr. Meera Sharma";
    const doctor = await Doctor.findOne({ name });
    if (!doctor) {
      res.status(404);
      throw new Error("Doctor profile not found");
    }
    res.json({ success: true, data: doctor });
  } catch (error) {
    next(error);
  }
}

export async function updateDoctorProfile(req, res, next) {
  try {
    const targetName = req.body.lookupName || "Dr. Meera Sharma";
    const allowedFields = [
      "name",
      "email",
      "phone",
      "specialty",
      "licenseNumber",
      "clinic",
      "city",
      "fee",
      "availability",
      "consultationHours",
      "languages",
      "qualifications",
      "experienceYears",
      "facilityType",
      "insuranceAccepted",
      "bio",
      "preferences",
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const updated = await Doctor.findOneAndUpdate(
      { name: targetName },
      { $set: updates },
      { new: true }
    );

    if (!updated) {
      res.status(404);
      throw new Error("Doctor profile not found");
    }

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
}

export async function getPatientRecords(req, res, next) {
  try {
    const { search = "", doctorName = "" } = req.query;
    const query = {};
    if (search.trim()) {
      query.$or = [
        { name: new RegExp(search.trim(), "i") },
        { patientCode: new RegExp(search.trim(), "i") },
      ];
    }

    if (doctorName.trim()) {
      const accepted = await Connection.find({
        doctorName: new RegExp(`^${escapeRegex(doctorName)}$`, "i"),
        status: "accepted",
      }).select("patientCode");
      query.patientCode = { $in: accepted.map((c) => c.patientCode) };
    }

    const records = await PatientRecord.find(query).sort({ patientCode: 1 });
    res.json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
}

export async function getPatientRecordByCode(req, res, next) {
  try {
    const { doctorName = "" } = req.query;
    if (doctorName.trim()) {
      await assertAcceptedConnection(req.params.code, doctorName, res);
    }

    const record = await PatientRecord.findOne({ patientCode: req.params.code });
    if (!record) {
      res.status(404);
      throw new Error("Patient record not found");
    }
    res.json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
}

export async function updatePatientProfile(req, res, next) {
  try {
    const allowedFields = [
      "name",
      "email",
      "phone",
      "dateOfBirth",
      "gender",
      "address",
      "bloodGroup",
      "heightCm",
      "weightKg",
      "primaryPhysician",
      "emergencyContact",
      "preferences",
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const updated = await PatientRecord.findOneAndUpdate(
      { patientCode: req.params.code },
      { $set: updates },
      { new: true }
    );

    if (!updated) {
      res.status(404);
      throw new Error("Patient profile not found");
    }

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
}

export async function addDoctorEhrEntry(req, res, next) {
  try {
    const {
      title,
      summary = "",
      doctorName,
      doctor,
      allergy,
      prescription,
    } = req.body;
    const actorDoctor = (doctorName || doctor || "").trim();

    await assertAcceptedConnection(req.params.code, actorDoctor, res);

    const record = await PatientRecord.findOne({ patientCode: req.params.code });
    if (!record) {
      res.status(404);
      throw new Error("Patient record not found");
    }

    const visitDate = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    if (title?.trim()) {
      record.medicalHistory.unshift({
        title: title.trim(),
        doctor: actorDoctor,
        date: visitDate,
        summary: summary.trim() || "Clinical consultation completed.",
        category: "checkup",
      });
      record.lastVisit = visitDate;
    }

    if (prescription?.medicine?.trim()) {
      record.prescriptions.unshift({
        medicine: prescription.medicine.trim(),
        dosage: prescription.dosage?.trim() || prescription.medicine.trim(),
        frequency: prescription.frequency?.trim() || "Once Daily",
        duration: prescription.duration?.trim() || "7 Days",
        doctor: actorDoctor,
        date: visitDate,
      });
    }

    if (allergy?.name?.trim()) {
      record.allergies.push({
        name: allergy.name.trim(),
        severity: allergy.severity || "Moderate",
        notes: allergy.notes || "",
        doctor: actorDoctor,
      });
    }

    await record.save();
    res.status(201).json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
}

export async function updateDoctorEhrEntry(req, res, next) {
  try {
    const section = EHR_SECTIONS[req.params.section];
    if (!section) {
      res.status(400);
      throw new Error("Invalid EHR section");
    }

    const actorDoctor = (req.body?.doctorName || req.body?.doctor || "").trim();
    await assertAcceptedConnection(req.params.code, actorDoctor, res);

    const record = await PatientRecord.findOne({ patientCode: req.params.code });
    if (!record) {
      res.status(404);
      throw new Error("Patient record not found");
    }

    const entry = record[section].id(req.params.entryId);
    if (!entry) {
      res.status(404);
      throw new Error("EHR entry not found");
    }

    assertDoctorOwnsEntry(entry, actorDoctor, res);

    const updates = req.body || {};
    if (section === "medicalHistory") {
      if (updates.title !== undefined) entry.title = String(updates.title).trim();
      if (updates.summary !== undefined) entry.summary = String(updates.summary).trim();
      if (updates.date !== undefined) entry.date = String(updates.date).trim();
      if (updates.category !== undefined) entry.category = updates.category;
    } else if (section === "prescriptions") {
      if (updates.medicine !== undefined) entry.medicine = String(updates.medicine).trim();
      if (updates.dosage !== undefined) entry.dosage = String(updates.dosage).trim();
      if (updates.frequency !== undefined) entry.frequency = String(updates.frequency).trim();
      if (updates.duration !== undefined) entry.duration = String(updates.duration).trim();
      if (updates.date !== undefined) entry.date = String(updates.date).trim();
    } else if (section === "allergies") {
      if (updates.name !== undefined) entry.name = String(updates.name).trim();
      if (updates.severity !== undefined) entry.severity = updates.severity;
      if (updates.notes !== undefined) entry.notes = String(updates.notes).trim();
    }

    await record.save();
    res.json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
}

export async function deleteDoctorEhrEntry(req, res, next) {
  try {
    const section = EHR_SECTIONS[req.params.section];
    if (!section) {
      res.status(400);
      throw new Error("Invalid EHR section");
    }

    const actorDoctor = (
      req.query?.doctorName ||
      req.body?.doctorName ||
      req.body?.doctor ||
      ""
    ).trim();
    await assertAcceptedConnection(req.params.code, actorDoctor, res);

    const record = await PatientRecord.findOne({ patientCode: req.params.code });
    if (!record) {
      res.status(404);
      throw new Error("Patient record not found");
    }

    const entry = record[section].id(req.params.entryId);
    if (!entry) {
      res.status(404);
      throw new Error("EHR entry not found");
    }

    assertDoctorOwnsEntry(entry, actorDoctor, res);

    entry.deleteOne();
    await record.save();
    res.json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
}

export async function getAppointments(req, res, next) {
  try {
    const { doctorName = "", patientCode = "", status = "" } = req.query;
    const query = {};
    if (doctorName.trim()) {
      query.doctorName = new RegExp(`^${escapeRegex(doctorName)}$`, "i");
    }
    if (patientCode.trim()) {
      query.patientCode = patientCode.trim();
    }
    if (status.trim()) {
      query.status = status.trim();
    }
    const appointments = await Appointment.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: appointments });
  } catch (error) {
    next(error);
  }
}

export async function createAppointment(req, res, next) {
  try {
    const {
      patientCode = "P00128",
      patientName = "Siddhant Angane",
      doctorName,
      doctorEmail = "",
      doctorSpecialty = "General Physician",
      doctorRating = 4.8,
      doctorReviews = "1.2k reviews",
      avatarId = "meera",
      dateLabel = "Mar 12, 2025",
      timeSlot = "11:00 AM – 11:30 AM",
      mode = "Video Consultation",
    } = req.body;

    if (!doctorName) {
      res.status(400);
      throw new Error("Doctor name is required");
    }

    const appointment = await Appointment.create({
      patientCode,
      patientName,
      doctorName,
      doctorEmail,
      doctorSpecialty,
      doctorRating,
      doctorReviews,
      avatarId,
      dateLabel,
      timeSlot,
      mode,
      status: "Pending",
    });

    res.status(201).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
}

export async function updateAppointment(req, res, next) {
  try {
    const existing = await Appointment.findById(req.params.id);
    if (!existing) {
      res.status(404);
      throw new Error("Appointment not found");
    }

    if (req.body?.doctorName && normalizeDoctorName(req.body.doctorName) !== normalizeDoctorName(existing.doctorName)) {
      res.status(403);
      throw new Error("Access denied: You can only respond to appointments addressed to you.");
    }

    const { doctorName: _actor, ...updateFields } = req.body || {};
    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { $set: updateFields },
      { new: true }
    );

    const pCode = appointment.patientCode || "P00128";
    if (updateFields.status === "Confirmed") {
      await Connection.findOneAndUpdate(
        { patientCode: pCode, doctorName: appointment.doctorName },
        {
          $set: {
            patientName: appointment.patientName,
            doctorEmail: appointment.doctorEmail || "",
            appointmentId: appointment._id,
            status: "accepted",
          },
        },
        { upsert: true, new: true }
      );
    } else if (updateFields.status === "Rejected") {
      const existingConn = await Connection.findOne({
        patientCode: pCode,
        doctorName: appointment.doctorName,
      });
      if (!existingConn) {
        await Connection.create({
          patientCode: pCode,
          patientName: appointment.patientName,
          doctorName: appointment.doctorName,
          doctorEmail: appointment.doctorEmail || "",
          appointmentId: appointment._id,
          status: "rejected",
        });
      } else if (existingConn.status !== "accepted") {
        existingConn.status = "rejected";
        existingConn.appointmentId = appointment._id;
        await existingConn.save();
      }
    }

    res.json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
}

async function buildEnrichedPrescriptions(prescriptions) {
  if (!prescriptions.length) return [];
  const docNames = [...new Set(prescriptions.map((p) => p.doctorName).filter(Boolean))];
  const patientCodes = [...new Set(prescriptions.map((p) => p.patientCode).filter(Boolean))];

  const [doctors, records] = await Promise.all([
    Doctor.find({ name: { $in: docNames } }).lean(),
    PatientRecord.find({ patientCode: { $in: patientCodes } }).lean(),
  ]);

  const docMap = new Map(doctors.map((d) => [d.name, d]));
  const recMap = new Map(records.map((r) => [r.patientCode, r]));

  return prescriptions.map((rx) => {
    const obj = typeof rx.toObject === "function" ? rx.toObject() : { ...rx };
    const doc = docMap.get(obj.doctorName) || {};
    const rec = recMap.get(obj.patientCode) || {};
    const allergiesText = (rec.allergies || []).length
      ? rec.allergies.map((a) => `${a.name} (${a.severity || "Moderate"})`).join(", ")
      : "None Known";
    const vitalsText = rec.vitals
      ? [
          rec.vitals.temperature && `Temp: ${rec.vitals.temperature}`,
          rec.vitals.heartRate && `Pulse: ${rec.vitals.heartRate}`,
          rec.vitals.spo2 && `SpO2: ${rec.vitals.spo2}`,
        ]
          .filter(Boolean)
          .join(", ")
      : "";

    return {
      ...obj,
      rxId: obj.rxId || `VB-RX-${new Date(obj.createdAt || Date.now()).getFullYear()}-${String(obj._id).slice(-4).toUpperCase()}`,
      doctorRegNo: obj.doctorRegNo || doc.licenseNumber || "MH-MMC-2016-48291",
      doctorQualifications: obj.doctorQualifications || doc.qualifications || "MBBS, MD (General Medicine)",
      doctorContact: obj.doctorContact || [doc.phone, doc.email].filter(Boolean).join(" | ") || "+91 98201 11223 | meera.sharma@vitabridge.in",
      clinicAddress: obj.clinicAddress || [doc.clinic, doc.city].filter(Boolean).join(", ") || "Apollo Clinic, Andheri, Mumbai, Maharashtra",
      digitalSignatureUrl: obj.digitalSignatureUrl || doc.digitalSignatureUrl || "/images/signature-meera.svg",
      patientPhone: obj.patientPhone || rec.phone || "",
      patientCity: obj.patientCity || rec.address || "",
      knownAllergies: obj.knownAllergies || allergiesText,
      clinicalFindings: obj.clinicalFindings || vitalsText || "Vitals stable on remote assessment",
      lastVisitDate: obj.lastVisitDate || rec.lastVisit || "",
    };
  });
}

export async function getPrescriptions(req, res, next) {
  try {
    const { search = "", doctorName = "", patientCode = "" } = req.query;
    const query = {};
    if (search.trim()) {
      query.$or = [
        { patientName: new RegExp(search.trim(), "i") },
        { patientCode: new RegExp(search.trim(), "i") },
        { diagnosis: new RegExp(search.trim(), "i") },
      ];
    }
    if (doctorName.trim()) {
      query.doctorName = new RegExp(`^${escapeRegex(doctorName)}$`, "i");
    }
    if (patientCode.trim()) {
      query.patientCode = patientCode.trim();
    }

    const prescriptions = await Prescription.find(query).sort({ createdAt: -1 });
    const enriched = await buildEnrichedPrescriptions(prescriptions);
    res.json({ success: true, data: enriched });
  } catch (error) {
    next(error);
  }
}

export async function createPrescription(req, res, next) {
  try {
    const {
      rxId = "",
      consultationDateTime = "",
      patientCode = "P00124",
      patientName = "Neha Kapoor",
      patientAge = 28,
      patientGender = "Female",
      patientPhone = "",
      patientCity = "",
      doctorName = "Dr. Meera Sharma",
      doctorRegNo = "",
      registrationNumber = "",
      doctorQualifications = "",
      doctorContact = "",
      clinicAddress = "",
      digitalSignatureUrl = "",
      diagnosis,
      medicines,
      instructions = "",
      consultationMode = "Video",
      consultationType = "First Consultation",
      lastVisitDate = "",
      patientConsent = "",
      consentStatus = "",
      knownAllergies = "",
      chiefComplaints = "",
      clinicalFindings = "",
      lifestyleAdvice = "",
      generalAdvice = "",
      recommendedTests = "",
      recommendedInvestigations = "",
      redFlagWarning = "",
      redFlagWarnings = "",
      followUpSchedule = "",
      followUpPlan = "",
    } = req.body;

    await assertAcceptedConnection(patientCode, doctorName, res);

    if (!diagnosis?.trim() || !Array.isArray(medicines) || medicines.length === 0) {
      res.status(400);
      throw new Error("Diagnosis and at least one medicine are required.");
    }

    const doc = await Doctor.findOne({ name: new RegExp(`^${escapeRegex(doctorName)}$`, "i") }).lean();
    const resolvedRegNo = (doctorRegNo || registrationNumber || doc?.licenseNumber || "").trim();
    const resolvedSignatureUrl = (digitalSignatureUrl || doc?.digitalSignatureUrl || "").trim();

    if (!resolvedRegNo) {
      res.status(400);
      throw new Error("Medical Registration Number is required before issuing an e-prescription.");
    }
    if (!resolvedSignatureUrl) {
      res.status(400);
      throw new Error("Doctor Digital Signature URL is required before issuing an e-prescription.");
    }

    const normalizedMedicines = medicines.map((m) => {
      const rawName = String(m.name || m.medicineName || "").trim();
      const blocked = findBlockedScheduleXDrug(rawName);
      if (blocked) {
        res.status(400);
        throw new Error(
          `Blocked substance "${blocked.toUpperCase()}": Schedule X / NDPS drugs cannot be prescribed via teleconsultation (NDPS Act, 1985 & MoHFW Guidelines).`
        );
      }
      const strength = String(m.strength || "").trim().toUpperCase();
      const fullName = strength && !rawName.toUpperCase().includes(strength)
        ? `${rawName.toUpperCase()} ${strength}`
        : rawName.toUpperCase();
      return {
        name: fullName,
        dosage: String(m.dosage || strength || "").trim(),
        frequency: String(m.frequency || m.dosageFrequency || "Once Daily").trim(),
        duration: String(m.duration || "5 Days").trim(),
        route: String(m.route || "Oral").trim(),
        instructions: String(m.instructions || "").trim(),
      };
    });

    const issuedDate = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    const patientRecord = await PatientRecord.findOne({ patientCode });
    const allergiesText = knownAllergies?.trim()
      ? knownAllergies.trim()
      : (patientRecord?.allergies || []).length
      ? patientRecord.allergies.map((a) => `${a.name} (${a.severity || "Moderate"})`).join(", ")
      : "None Known";

    const rxCodeSuffix = String(Math.floor(1000 + Math.random() * 9000));
    const resolvedAdvice = (generalAdvice || lifestyleAdvice || instructions || "Maintain adequate hydration and rest.").trim();
    const resolvedTests = (recommendedInvestigations || recommendedTests || "None").trim();
    const resolvedRedFlag = (
      redFlagWarnings ||
      redFlagWarning ||
      "Difficulty breathing, persistent high fever, chest pain, or worsening symptoms"
    ).trim();
    const resolvedFollowUp = (
      followUpPlan ||
      followUpSchedule ||
      "Tele-review on VitaBridge after 5 days or earlier if symptoms worsen"
    ).trim();
    const resolvedConsent = (consentStatus || patientConsent || "Implied - Patient Initiated").trim();

    const prescription = await Prescription.create({
      rxId: rxId || `VB-RX-${new Date().getFullYear()}-${rxCodeSuffix}`,
      consultationDateTime,
      patientCode,
      patientName,
      patientAge,
      patientGender,
      patientPhone: patientPhone || patientRecord?.phone || "",
      patientCity: patientCity || patientRecord?.address || "",
      doctorName,
      doctorRegNo: resolvedRegNo,
      doctorQualifications: doctorQualifications || doc?.qualifications || "MBBS, MD",
      doctorContact: doctorContact || [doc?.phone, doc?.email].filter(Boolean).join(" | "),
      clinicAddress: clinicAddress || [doc?.clinic, doc?.city].filter(Boolean).join(", "),
      digitalSignatureUrl: resolvedSignatureUrl,
      consultationMode,
      consultationType,
      lastVisitDate:
        lastVisitDate ||
        (patientRecord?.lastVisit && patientRecord.lastVisit !== "No visits yet" ? patientRecord.lastVisit : ""),
      patientConsent: resolvedConsent,
      knownAllergies: allergiesText,
      chiefComplaints: chiefComplaints.trim() || diagnosis.trim(),
      clinicalFindings: clinicalFindings.trim(),
      diagnosis: diagnosis.trim(),
      medicines: normalizedMedicines,
      instructions: instructions.trim() || resolvedAdvice,
      lifestyleAdvice: resolvedAdvice,
      recommendedTests: resolvedTests,
      redFlagWarning: resolvedRedFlag,
      followUpSchedule: resolvedFollowUp,
      status: "Issued",
      issuedDate,
    });

    // Update the patient's EHR from the doctor's consultation/prescription
    if (patientRecord) {
      patientRecord.lastVisit = issuedDate;
      patientRecord.medicalHistory.unshift({
        title: diagnosis.trim(),
        doctor: doctorName,
        date: issuedDate,
        summary: clinicalFindings.trim() || chiefComplaints.trim() || resolvedAdvice || "Consultation & digital prescription issued.",
        category: "checkup",
      });
      for (const med of normalizedMedicines) {
        patientRecord.prescriptions.unshift({
          medicine: med.name,
          dosage: med.dosage || med.name,
          frequency: med.frequency || "Once Daily",
          duration: med.duration || "1 Month",
          doctor: doctorName,
          date: issuedDate,
        });
      }
      await patientRecord.save();
    }

    const [enriched] = await buildEnrichedPrescriptions([prescription]);
    res.status(201).json({ success: true, data: enriched });
  } catch (error) {
    next(error);
  }
}

export async function aiAssistantChat(req, res, next) {
  try {
    const { message = "", mode = "chat" } = req.body;
    const lower = message.toLowerCase();

    if (mode === "report" || lower.includes("report") || lower.includes("lab") || lower.includes("cholesterol")) {
      return res.json({
        success: true,
        reply: {
          intro: "Here is a plain-language summary of your recent lab report:",
          bullets: [
            "Hemoglobin & CBC counts are within normal healthy ranges",
            "Total Cholesterol is slightly elevated (208 mg/dL)",
            "ECG shows normal sinus rhythm at 72 bpm",
          ],
          triage: "Self-care & Routine Follow-up",
          routeTo: "General Physician (Dr. Meera Sharma)",
          closing: "Consider reducing saturated fats and discussing these numbers during your next checkup.",
        },
      });
    }

    if (lower.includes("chest") || lower.includes("breath") || lower.includes("severe")) {
      return res.json({
        success: true,
        reply: {
          intro: "Your symptoms may require prompt clinical evaluation. Recommended steps:",
          bullets: [
            "Avoid physical exertion and sit comfortably",
            "Monitor blood pressure, pulse, and SpO₂ if available",
            "Seek immediate in-person care if pain radiates or breathing worsens",
          ],
          triage: "Urgent in-person visit",
          routeTo: "Cardiologist / Emergency Care",
          closing: "Please connect with a doctor immediately or visit the nearest hospital.",
        },
      });
    }

    if (lower.includes("headache") || lower.includes("migraine")) {
      return res.json({
        success: true,
        reply: {
          intro: "Recurring headaches can be linked to stress, hydration, or eye strain. Suggested care:",
          bullets: [
            "Drink plenty of water and rest in a quiet, dimly lit room",
            "Track headache triggers, frequency, and sleep duration",
            "Book a Tele-consult if headaches persist over several days",
          ],
          triage: "Tele-consult",
          routeTo: "General Physician",
          closing: "Dr. Meera Sharma is available today if you'd like a video consultation.",
        },
      });
    }

    return res.json({
      success: true,
      reply: {
        intro: "Based on your symptoms, you may have a common viral infection. Here's what you can do:",
        bullets: [
          "Rest and stay hydrated",
          "Take paracetamol if needed",
          "Monitor your temperature",
        ],
        triage: "Self-care / Tele-consult",
        routeTo: "General Physician",
        closing: "If symptoms persist for more than 3 days or worsen, please consult a doctor.",
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getTeleconsultMessages(req, res, next) {
  try {
    const { roomId = "" } = req.query;
    if (!roomId.trim()) {
      return res.json({ success: true, data: [] });
    }
    const messages = await TeleconsultMessage.find({ roomId: roomId.trim() })
      .sort({ createdAt: 1 })
      .limit(200);
    res.json({ success: true, data: messages });
  } catch (error) {
    next(error);
  }
}

export async function createTeleconsultMessage(req, res, next) {
  try {
    const { roomId, patientCode = "", doctorName = "", senderRole, senderName, text } = req.body;
    if (!roomId?.trim() || !text?.trim()) {
      res.status(400);
      throw new Error("Room ID and message text are required.");
    }
    const timeLabel = new Date().toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
    const saved = await TeleconsultMessage.create({
      roomId: roomId.trim(),
      patientCode,
      doctorName,
      senderRole: senderRole === "doctor" ? "doctor" : "patient",
      senderName: senderName || (senderRole === "doctor" ? "Doctor" : "Patient"),
      text: text.trim(),
      timeLabel,
    });
    res.status(201).json({ success: true, data: saved });
  } catch (error) {
    next(error);
  }
}
