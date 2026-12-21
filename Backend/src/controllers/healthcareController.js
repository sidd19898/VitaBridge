import Doctor from "../models/Doctor.js";
import DoctorProfile from "../models/DoctorProfile.js";
import DoctorReview from "../models/DoctorReview.js";
import PatientRecord from "../models/PatientRecord.js";
import Appointment from "../models/Appointment.js";
import Prescription from "../models/Prescription.js";
import Connection from "../models/Connection.js";
import TeleconsultMessage from "../models/TeleconsultMessage.js";
import { findBlockedScheduleXDrug } from "../utils/scheduleX.js";
import {
  computeEstimatedReachTime,
  findConflictingSlot,
  findNextAvailableSlot,
  getLocalClock,
  getNextAppointmentNumber,
  isSlotInPastForDate,
  recalculateSlotQueue,
  slotsOverlap,
} from "../utils/appointmentQueue.js";
import {
  enrichDoctorLocation,
  geocodeAddressSafe,
  getRouteAndDistanceSafe,
  haversineKm,
} from "../utils/locationUtils.js";
import {
  deriveDoctorFees,
  getFeeForMode,
  validateModeFees,
} from "../utils/doctorFees.js";
import {
  generateFreeAiDoctorReply,
  inferTargetSpecialty,
  scoreDoctorForIssue,
} from "../utils/aiDoctorService.js";

// Returns today's local calendar date formatted as YYYY-MM-DD.
function getLocalTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Normalizes an ISO date or readable date string into YYYY-MM-DD format.
function resolveDateIso(dateIso = "", dateLabel = "") {
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(dateIso).trim())) {
    return String(dateIso).trim();
  }
  const cleaned = String(dateLabel).replace(/^(Today|Tomorrow),\s*/i, "").trim();
  const parsed = new Date(cleaned);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const d = String(parsed.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return "";
}

const EHR_SECTIONS = {
  medicalHistory: "medicalHistory",
  prescriptions: "prescriptions",
  allergies: "allergies",
};

// Escapes special regex characters so user input can be safely used in MongoDB queries.
function escapeRegex(value = "") {
  return value.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Converts a doctor's name to trimmed lowercase for consistent matching.
function normalizeDoctorName(name = "") {
  return name.trim().toLowerCase();
}

// Verifies the doctor has an accepted appointment or connection before granting patient EHR access.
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

// Ensures only the doctor who authored an EHR entry can edit or delete it.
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

// Technology: Express.js & MongoDB Mongoose (Doctor Search, Filters, Fees & Reviews)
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
    const allReviews = await DoctorReview.find().sort({ createdAt: -1 }).lean();
    const reviewMap = new Map();
    for (const r of allReviews) {
      const key = (r.doctorName || "").toLowerCase();
      if (!reviewMap.has(key)) reviewMap.set(key, []);
      reviewMap.get(key).push(r);
    }

    const enrichedDoctors = doctors.map((d) => {
      const withLoc = enrichDoctorLocation(d);
      const fees = deriveDoctorFees(withLoc);
      const docReviews = reviewMap.get((withLoc.name || "").toLowerCase()) || [];
      return {
        ...withLoc,
        fees,
        fee: fees.video,
        reviewCount: docReviews.length,
        recentReviews: docReviews.slice(0, 3),
      };
    });

    res.json({ success: true, data: enrichedDoctors });
  } catch (error) {
    next(error);
  }
}

// Technology: Express.js, OpenStreetMap Geocoder & Haversine Distance Filter
export async function findNearbyDoctorsFromMap(req, res, next) {
  try {
    const {
      patientAddress = "",
      patientLat = null,
      patientLng = null,
      radiusKm = 0,
    } = req.body || {};

    const origin =
      Number.isFinite(Number(patientLat)) && Number.isFinite(Number(patientLng)) && patientLat !== null && patientLng !== null
        ? {
            lat: Number(patientLat),
            lng: Number(patientLng),
            label: patientAddress || "Your Current GPS Location",
            source: "gps",
          }
        : await geocodeAddressSafe(patientAddress || "Andheri, Mumbai");

    const allDoctors = await Doctor.find().lean();
    const allReviews = await DoctorReview.find().sort({ createdAt: -1 }).lean();
    const reviewMap = new Map();
    for (const r of allReviews) {
      const key = (r.doctorName || "").toLowerCase();
      if (!reviewMap.has(key)) reviewMap.set(key, []);
      reviewMap.get(key).push(r);
    }

    const mapped = allDoctors
      .map((d) => {
        const withLoc = enrichDoctorLocation(d);
        const fees = deriveDoctorFees(withLoc);
        const straightKm = haversineKm(
          origin.lat,
          origin.lng,
          withLoc.coordinates.lat,
          withLoc.coordinates.lng
        );
        const roadKm = Number(Math.max(0.4, straightKm * 1.2).toFixed(1));
        const durationMin = Math.max(3, Math.round((roadKm / 24) * 60));
        const docReviews = reviewMap.get((withLoc.name || "").toLowerCase()) || [];
        return {
          ...withLoc,
          fees,
          fee: fees.video,
          distanceKm: roadKm,
          liveDistanceKm: roadKm,
          durationMin,
          reviewCount: docReviews.length,
          recentReviews: docReviews.slice(0, 3),
        };
      })
      .filter((d) => (!Number(radiusKm) ? true : d.liveDistanceKm <= Number(radiusKm)))
      .sort((a, b) => a.liveDistanceKm - b.liveDistanceKm);

    res.json({
      success: true,
      data: {
        origin,
        doctors: mapped,
      },
    });
  } catch (error) {
    next(error);
  }
}

// Technology: Express.js, OpenStreetMap Geocoder & OSRM Routing API
export async function trackClinicDistance(req, res, next) {
  try {
    const {
      patientAddress = "",
      patientLat = null,
      patientLng = null,
      doctorId = "",
      doctorName = "",
    } = req.body || {};

    let doctorDoc = null;
    if (doctorId) {
      doctorDoc = await Doctor.findById(doctorId).lean().catch(() => null);
    }
    if (!doctorDoc && doctorName) {
      doctorDoc = await Doctor.findOne({
        name: new RegExp(`^${escapeRegex(doctorName)}$`, "i"),
      }).lean();
    }

    const enrichedDoc = doctorDoc
      ? enrichDoctorLocation(doctorDoc)
      : enrichDoctorLocation({
          name: doctorName || "Dr. Meera Sharma",
          clinic: "Apollo Clinic, Andheri",
          city: "Mumbai, Maharashtra",
        });

    const destination = {
      lat: enrichedDoc.coordinates.lat,
      lng: enrichedDoc.coordinates.lng,
      label: enrichedDoc.fullAddress || [enrichedDoc.clinic, enrichedDoc.city].filter(Boolean).join(", "),
      clinicName: enrichedDoc.clinic,
    };

    const origin =
      Number.isFinite(Number(patientLat)) && Number.isFinite(Number(patientLng)) && patientLat !== null && patientLng !== null
        ? {
            lat: Number(patientLat),
            lng: Number(patientLng),
            label: patientAddress || "Your Current GPS Location",
            source: "gps",
          }
        : await geocodeAddressSafe(patientAddress || "Andheri, Mumbai");

    const routeInfo = await getRouteAndDistanceSafe(origin, destination);

    res.json({
      success: true,
      data: {
        origin,
        destination,
        ...routeInfo,
      },
    });
  } catch (error) {
    next(error);
  }
}

// Returns the doctor's profile along with 3-tier mode fees and clinic details.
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

// Updates doctor profile information, clinic address, and validated 3-tier fees.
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

    if (
      req.body.physicalFee !== undefined ||
      req.body.videoFee !== undefined ||
      req.body.chatFee !== undefined
    ) {
      const existingDoc = await Doctor.findOne({ name: targetName }).lean();
      const base = deriveDoctorFees(existingDoc || {});
      const validated = validateModeFees({
        physicalFee: req.body.physicalFee ?? base.physical,
        videoFee: req.body.videoFee ?? base.video,
        chatFee: req.body.chatFee ?? base.chat,
      });
      updates.fees = validated;
      updates.fee = validated.video;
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

    if (updates.fees) {
      const userDoc = await DoctorProfile.findOne().populate("userId").lean();
      if (userDoc) {
        // Sync DoctorProfile fees if matching email/user exists
        await DoctorProfile.updateMany(
          {},
          {
            $set: {
              // Only update matching profile via User lookup below
            },
          }
        ).catch(() => {});
      }
    }

    const enriched = enrichDoctorLocation(updated);
    const fees = deriveDoctorFees(enriched);
    res.json({
      success: true,
      data: {
        ...enriched,
        fees,
        physicalFee: fees.physical,
        videoFee: fees.video,
        chatFee: fees.chat,
      },
    });
  } catch (error) {
    next(error);
  }
}

// Technology: Express.js & MongoDB Mongoose (Authorized Patient EHR Records)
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

// Loads a single patient's EHR record by patient code after checking doctor authorization.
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

// Updates allowed patient demographic, emergency contact, and allergy fields in EHR.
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
      "allergies",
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

// Technology: Express.js & MongoDB Mongoose (Doctor EHR Entry Creation)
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

// Edits an existing medical history, prescription, or allergy entry owned by the doctor.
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

// Removes an EHR entry authored by the requesting doctor.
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

// Builds a date filter matching appointments on a given date label or ISO date.
function buildDoctorDateFilter(resolvedIso = "", dateLabel = "") {
  const cleanLabel = String(dateLabel || "").trim();
  if (resolvedIso && cleanLabel) {
    const strippedLabel = cleanLabel.replace(/^(Today|Tomorrow),\s*/i, "").trim();
    const labelCandidates = [...new Set([cleanLabel, strippedLabel].filter(Boolean))];
    return {
      $or: [
        { dateIso: resolvedIso },
        { dateLabel: { $in: labelCandidates } },
      ],
    };
  }
  if (resolvedIso) {
    return { dateIso: resolvedIso };
  }
  if (cleanLabel) {
    const strippedLabel = cleanLabel.replace(/^(Today|Tomorrow),\s*/i, "").trim();
    const labelCandidates = [...new Set([cleanLabel, strippedLabel].filter(Boolean))];
    return { dateLabel: { $in: labelCandidates } };
  }
  return {};
}

// Computes next sequential appointment number, queue position, booked slots, and reach time.
export async function getAppointmentQueueSummary(req, res, next) {
  try {
    const {
      doctorName = "",
      dateIso = "",
      dateLabel = "",
      timeSlot = "",
      excludeId = "",
      tzOffsetMinutes = null,
    } = req.query;
    if (!doctorName.trim()) {
      res.status(400);
      throw new Error("doctorName is required");
    }

    const docRegex = new RegExp(`^${escapeRegex(doctorName)}$`, "i");
    const doc = await Doctor.findOne({ name: docRegex }).lean();
    const clinicName = doc?.clinic || "VitaBridge Partner Clinic";
    const clinicAddress = [doc?.clinic, doc?.city].filter(Boolean).join(", ") || clinicName;

    const resolvedIso = resolveDateIso(dateIso, dateLabel);
    const activeDateQuery = {
      doctorName: docRegex,
      status: { $in: ["Pending", "Confirmed"] },
      ...buildDoctorDateFilter(resolvedIso, dateLabel),
    };
    if (excludeId.trim()) {
      activeDateQuery._id = { $ne: excludeId.trim() };
    }

    const activeOnDate = await Appointment.find(activeDateQuery)
      .sort({ appointmentNumber: 1, createdAt: 1 })
      .lean();

    const bookedSlots = [
      ...new Set(activeOnDate.map((a) => String(a.timeSlot || "").trim()).filter(Boolean)),
    ];
    const targetSlot = timeSlot.trim();
    const activeInSlot = targetSlot
      ? activeOnDate.filter((a) => slotsOverlap(a.timeSlot, targetSlot))
      : activeOnDate;
    const conflictingSlot = targetSlot ? findConflictingSlot(targetSlot, bookedSlots) : null;
    const nextAvailableSlot = findNextAvailableSlot(
      targetSlot || "11:00 AM – 11:30 AM",
      bookedSlots,
      resolvedIso,
      tzOffsetMinutes
    );

    const nextQueuePosition = activeInSlot.length + 1;
    const nextAppointmentNumber = await getNextAppointmentNumber(
      doctorName,
      dateLabel.trim() || "Mar 12, 2025"
    );
    const estimatedReachTime = computeEstimatedReachTime(
      targetSlot || "11:00 AM – 11:30 AM",
      nextQueuePosition
    );

    res.json({
      success: true,
      data: {
        bookedSlots,
        isSlotBooked: Boolean(conflictingSlot),
        conflictingSlot: conflictingSlot || "",
        nextAvailableSlot,
        activeInSlotCount: activeInSlot.length,
        nextQueuePosition,
        nextAppointmentNumber,
        willBeWaitlisted: activeInSlot.length > 0,
        estimatedReachTime,
        clinicName,
        clinicAddress,
      },
    });
  } catch (error) {
    next(error);
  }
}

// Lists appointments filtered by doctor name, patient code, or consultation status.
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

    // Enrich any older seeded appointments missing clinic/queue metadata
    const doctorNames = [...new Set(appointments.map((a) => a.doctorName).filter(Boolean))];
    const docs = doctorNames.length
      ? await Doctor.find({ name: { $in: doctorNames } }).lean()
      : [];
    const docMap = new Map(docs.map((d) => [d.name.toLowerCase(), d]));

    const enriched = await Promise.all(
      appointments.map(async (appt) => {
        const obj = appt.toObject();
        const doc = docMap.get((obj.doctorName || "").toLowerCase());
        const fallbackClinic = doc?.clinic || "Apollo Clinic, Andheri";
        const fallbackAddress = [doc?.clinic, doc?.city].filter(Boolean).join(", ") || fallbackClinic;

        if (!obj.clinicName || !obj.clinicAddress || (!obj.estimatedReachTime && ["Pending", "Confirmed"].includes(obj.status))) {
          const pos = obj.queuePosition || 1;
          const reach = obj.estimatedReachTime || computeEstimatedReachTime(obj.timeSlot, pos);
          obj.clinicName = obj.clinicName || fallbackClinic;
          obj.clinicAddress = obj.clinicAddress || fallbackAddress;
          obj.estimatedReachTime = reach;
          if (!obj.appointmentNumber) {
            obj.appointmentNumber = pos;
          }
          if (!obj.queuePosition && ["Pending", "Confirmed"].includes(obj.status)) {
            obj.queuePosition = pos;
          }
        }
        return obj;
      })
    );

    res.json({ success: true, data: enriched });
  } catch (error) {
    next(error);
  }
}

// Technology: Express.js, MongoDB Mongoose & Queue Engine (Create Paid Appointment Request)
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
      clinicName: bodyClinicName = "",
      clinicAddress: bodyClinicAddress = "",
      dateIso: bodyDateIso = "",
      dateLabel = "",
      timeSlot = "11:00 AM – 11:30 AM",
      mode = "Video Consultation",
      paymentAmount = null,
      paymentMethod = "UPI",
      paymentId = "",
      tzOffsetMinutes = null,
    } = req.body;

    if (!doctorName) {
      res.status(400);
      throw new Error("Doctor name is required");
    }

    const { todayIso } = getLocalClock(tzOffsetMinutes);
    const resolvedIso = resolveDateIso(bodyDateIso, dateLabel) || todayIso;
    if (resolvedIso < todayIso) {
      res.status(400);
      throw new Error("Past dates cannot be booked. Please select today or an upcoming date.");
    }

    if (isSlotInPastForDate(timeSlot, resolvedIso, tzOffsetMinutes)) {
      const nextAvailableSlot = findNextAvailableSlot(timeSlot, [], resolvedIso, tzOffsetMinutes);
      return res.status(400).json({
        success: false,
        message: nextAvailableSlot
          ? `Time slot "${timeSlot}" has already passed. Next available upcoming slot: ${nextAvailableSlot}.`
          : `Time slot "${timeSlot}" has already passed for today. Please choose another upcoming date.`,
        pastSlot: true,
        nextAvailableSlot,
      });
    }

    const finalDateLabel =
      dateLabel ||
      new Date(`${resolvedIso}T00:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });

    const docRegex = new RegExp(`^${escapeRegex(doctorName)}$`, "i");
    const docRaw = await Doctor.findOne({ name: docRegex }).lean();
    const doc = docRaw ? enrichDoctorLocation(docRaw) : null;
    const resolvedClinicName = bodyClinicName || doc?.clinic || "Apollo Clinic, Andheri";
    const resolvedClinicAddress =
      bodyClinicAddress || doc?.fullAddress || [doc?.clinic, doc?.city].filter(Boolean).join(", ") || resolvedClinicName;

    const activeOnDate = await Appointment.find({
      doctorName: docRegex,
      ...buildDoctorDateFilter(resolvedIso, finalDateLabel),
      status: { $in: ["Pending", "Confirmed"] },
    })
      .select("timeSlot")
      .lean();
    const bookedSlots = activeOnDate.map((a) => String(a.timeSlot || "").trim()).filter(Boolean);
    const conflictingSlot = findConflictingSlot(timeSlot, bookedSlots);
    if (conflictingSlot) {
      const nextAvailableSlot = findNextAvailableSlot(
        timeSlot,
        bookedSlots,
        resolvedIso,
        tzOffsetMinutes
      );
      return res.status(409).json({
        success: false,
        message: nextAvailableSlot
          ? `Time slot "${timeSlot}" overlaps an already booked slot (${conflictingSlot}) for ${doctorName} on ${finalDateLabel}. Next available slot: ${nextAvailableSlot}.`
          : `Time slot "${timeSlot}" is already booked for ${doctorName} on ${finalDateLabel}. Please choose another available time slot or date.`,
        conflictingSlot,
        nextAvailableSlot,
      });
    }

    const activeInSlotCount = 0;

    const appointmentNumber = await getNextAppointmentNumber(doctorName, finalDateLabel);
    const queuePosition = activeInSlotCount + 1;
    const isWaitlisted = activeInSlotCount > 0;
    const estimatedReachTime = computeEstimatedReachTime(timeSlot, queuePosition);

    const feeAmount = Number(paymentAmount ?? getFeeForMode(doc || {}, mode));
    const resolvedPaymentId =
      paymentId || `PAY-VB-${Date.now().toString(36).toUpperCase()}`;

    const appointment = await Appointment.create({
      patientCode,
      patientName,
      doctorName,
      doctorEmail: doctorEmail || doc?.email || "",
      doctorSpecialty: doctorSpecialty || doc?.specialty || "General Physician",
      doctorRating: doctorRating || doc?.rating || 4.8,
      doctorReviews: doctorReviews || doc?.reviewsLabel || "1.2k reviews",
      avatarId: avatarId || doc?.avatarId || "meera",
      clinicName: resolvedClinicName,
      clinicAddress: resolvedClinicAddress,
      dateIso: resolvedIso,
      dateLabel: finalDateLabel,
      timeSlot,
      mode,
      status: "Pending",
      appointmentNumber,
      queuePosition,
      isWaitlisted,
      estimatedReachTime,
      promotedFromWaitlist: false,
      paymentStatus: "Paid",
      paymentAmount: feeAmount,
      paymentMethod,
      paymentId: resolvedPaymentId,
      paidAt: new Date(),
    });

    res.status(201).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
}

// Technology: Express.js & MongoDB Mongoose (Accept, Reject, or Complete Consultation)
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
    if (req.body?.patientCode && existing.patientCode && req.body.patientCode !== existing.patientCode) {
      res.status(403);
      throw new Error("Access denied: You can only update your own appointment.");
    }

    const { doctorName: _actor, patientCode: _pActor, ...updateFields } = req.body || {};

    if (updateFields.lockOverridden === true) {
      if (!req.body?.doctorName || normalizeDoctorName(req.body.doctorName) !== normalizeDoctorName(existing.doctorName)) {
        res.status(403);
        throw new Error("Access denied: Only the assigned doctor can override the waiting lock.");
      }
      updateFields.lockOverridden = true;
      updateFields.lockOverriddenAt = existing.lockOverriddenAt || new Date();
      updateFields.lockOverriddenBy = existing.doctorName;
    }

    const leavesQueue = ["Rejected", "Cancelled", "Completed"].includes(updateFields.status);
    if (leavesQueue) {
      updateFields.queuePosition = null;
      updateFields.isWaitlisted = false;
    }

    if (updateFields.status === "Completed") {
      updateFields.completedAt = new Date();
      updateFields.completedBy = updateFields.completedBy === "patient" ? "patient" : "doctor";
      if (existing.paymentStatus !== "Refunded") {
        updateFields.paymentStatus = "Accepted";
        updateFields.paymentAcceptedAt = existing.paymentAcceptedAt || new Date();
      }
    } else if (updateFields.status === "Confirmed") {
      updateFields.paymentStatus = "Accepted";
      updateFields.paymentAcceptedAt = new Date();
    } else if (updateFields.status === "Rejected") {
      const refundAmt = existing.paymentAmount || 500;
      updateFields.paymentStatus = "Refunded";
      updateFields.refundAmount = refundAmt;
      updateFields.refundedAt = new Date();
      updateFields.cancelledBy = "doctor";
      updateFields.cancelledAt = new Date();
      updateFields.cancellationMessage = `Request declined by ${existing.doctorName}. Full refund of ₹${refundAmt} issued to patient.`;
    }

    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { $set: updateFields },
      { new: true }
    );

    if (updateFields.status === "Completed") {
      const codePart = String(appointment.patientCode || "P00128").trim().toUpperCase();
      const docPart = String(appointment.doctorName || "Dr. Meera Sharma")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
      await TeleconsultMessage.deleteMany({ roomId: `room_${codePart}_${docPart}` });
    }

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

    let promotedAppointment = null;
    if (leavesQueue) {
      const queueRes = await recalculateSlotQueue(
        existing.doctorName,
        existing.dateLabel,
        existing.timeSlot
      );
      promotedAppointment = queueRes.promotedAppointment;
    }

    res.json({ success: true, data: appointment, promotedAppointment });
  } catch (error) {
    next(error);
  }
}

// Technology: Express.js, MongoDB Mongoose & Auto-Refund Queue Promotion
export async function cancelAppointment(req, res, next) {
  try {
    const existing = await Appointment.findById(req.params.id);
    if (!existing) {
      res.status(404);
      throw new Error("Appointment not found");
    }

    const { patientCode } = req.body || {};
    if (patientCode && existing.patientCode && patientCode !== existing.patientCode) {
      res.status(403);
      throw new Error("Access denied: You can only cancel your own appointments.");
    }
    if (existing.status === "Completed") {
      res.status(400);
      throw new Error(
        "Consultation has already been completed. Completed consultations cannot be cancelled or refunded."
      );
    }
    if (existing.status === "Cancelled" || existing.paymentStatus === "Refunded") {
      res.status(400);
      throw new Error("This appointment has already been cancelled and refunded.");
    }

    const docRaw = await Doctor.findOne({
      name: new RegExp(`^${escapeRegex(existing.doctorName)}$`, "i"),
    }).lean();
    const refundAmt = existing.paymentAmount || docRaw?.fee || 500;

    existing.status = "Cancelled";
    existing.queuePosition = null;
    existing.isWaitlisted = false;
    existing.cancelledBy = "patient";
    existing.cancelledAt = new Date();
    existing.paymentStatus = "Refunded";
    existing.refundAmount = refundAmt;
    existing.refundedAt = new Date();

    await existing.save();

    const { promotedAppointment } = await recalculateSlotQueue(
      existing.doctorName,
      existing.dateLabel,
      existing.timeSlot
    );

    const promoText = promotedAppointment
      ? ` Slot automatically assigned to ${promotedAppointment.patientName} (next in queue).`
      : "";
    existing.cancellationMessage = `Cancelled by patient ${existing.patientName} (${existing.patientCode || "P00128"}). Full refund of ₹${refundAmt} processed.${promoText}`;
    await existing.save();

    res.json({
      success: true,
      data: existing,
      promotedAppointment,
      refundAmount: refundAmt,
    });
  } catch (error) {
    next(error);
  }
}

// Technology: Express.js & MongoDB Mongoose (Free Appointment Rescheduling & Doctor Notice)
export async function rescheduleAppointment(req, res, next) {
  try {
    const existing = await Appointment.findById(req.params.id);
    if (!existing) {
      res.status(404);
      throw new Error("Appointment not found");
    }

    const {
      patientCode,
      dateIso = "",
      dateLabel = "",
      timeSlot = "",
      reason = "",
      tzOffsetMinutes = null,
    } = req.body || {};
    if (patientCode && existing.patientCode && patientCode !== existing.patientCode) {
      res.status(403);
      throw new Error("Access denied: You can only reschedule your own appointments.");
    }
    if (["Completed", "Cancelled", "Rejected"].includes(existing.status)) {
      res.status(400);
      throw new Error(`This appointment is already ${existing.status.toLowerCase()} and cannot be rescheduled.`);
    }
    if (!reason.trim()) {
      res.status(400);
      throw new Error("Please provide a reason for rescheduling.");
    }

    const { todayIso } = getLocalClock(tzOffsetMinutes);
    const resolvedIso = resolveDateIso(dateIso, dateLabel) || todayIso;
    if (resolvedIso < todayIso) {
      res.status(400);
      throw new Error("Past dates cannot be selected. Please pick today or an upcoming date.");
    }

    const finalDateLabel =
      dateLabel ||
      new Date(`${resolvedIso}T00:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    const nextSlot = timeSlot.trim() || existing.timeSlot;
    if (isSlotInPastForDate(nextSlot, resolvedIso, tzOffsetMinutes)) {
      const nextAvailableSlot = findNextAvailableSlot(nextSlot, [], resolvedIso, tzOffsetMinutes);
      return res.status(400).json({
        success: false,
        message: nextAvailableSlot
          ? `Time slot "${nextSlot}" has already passed. Next available upcoming slot: ${nextAvailableSlot}.`
          : `Time slot "${nextSlot}" has already passed for today. Please choose another date.`,
        pastSlot: true,
        nextAvailableSlot,
      });
    }

    const oldDateLabel = existing.dateLabel;
    const oldTimeSlot = existing.timeSlot;
    const prevScheduleStr = `${oldDateLabel} · ${oldTimeSlot}`;

    const docRegex = new RegExp(`^${escapeRegex(existing.doctorName)}$`, "i");
    const activeOthers = await Appointment.find({
      _id: { $ne: existing._id },
      doctorName: docRegex,
      ...buildDoctorDateFilter(resolvedIso, finalDateLabel),
      status: { $in: ["Pending", "Confirmed"] },
    })
      .select("timeSlot")
      .lean();
    const bookedSlots = activeOthers.map((a) => String(a.timeSlot || "").trim()).filter(Boolean);
    const conflictingSlot = findConflictingSlot(nextSlot, bookedSlots);
    if (conflictingSlot) {
      const nextAvailableSlot = findNextAvailableSlot(
        nextSlot,
        bookedSlots,
        resolvedIso,
        tzOffsetMinutes
      );
      return res.status(409).json({
        success: false,
        message: nextAvailableSlot
          ? `Time slot "${nextSlot}" overlaps an existing booking (${conflictingSlot}) on ${finalDateLabel}. Next available slot: ${nextAvailableSlot}.`
          : `Time slot "${nextSlot}" for ${existing.doctorName} on ${finalDateLabel} is already booked. Please choose another available time slot.`,
        conflictingSlot,
        nextAvailableSlot,
      });
    }

    const activeInNewSlot = 0;

    const newApptNumber =
      finalDateLabel === oldDateLabel && existing.appointmentNumber
        ? existing.appointmentNumber
        : await getNextAppointmentNumber(existing.doctorName, finalDateLabel);
    const newQueuePosition = activeInNewSlot + 1;
    const newWaitlisted = activeInNewSlot > 0;
    const newReachTime = computeEstimatedReachTime(nextSlot, newQueuePosition);

    existing.dateIso = resolvedIso;
    existing.dateLabel = finalDateLabel;
    existing.timeSlot = nextSlot;
    existing.appointmentNumber = newApptNumber;
    existing.queuePosition = newQueuePosition;
    existing.isWaitlisted = newWaitlisted;
    existing.estimatedReachTime = newReachTime;
    existing.promotedFromWaitlist = false;
    existing.previousSchedule = prevScheduleStr;
    existing.rescheduledReason = reason.trim();
    existing.rescheduledAt = new Date();
    existing.rescheduledNotice = `Rescheduled by ${existing.patientName} from ${prevScheduleStr} to ${finalDateLabel} · ${nextSlot}. Reason: ${reason.trim()}`;
    // Payment remains valid — no re-payment required
    await existing.save();

    let promotedAppointment = null;
    if (oldDateLabel !== finalDateLabel || oldTimeSlot !== nextSlot) {
      const queueRes = await recalculateSlotQueue(
        existing.doctorName,
        oldDateLabel,
        oldTimeSlot
      );
      promotedAppointment = queueRes.promotedAppointment;
    }

    res.json({
      success: true,
      data: existing,
      promotedAppointment,
    });
  } catch (error) {
    next(error);
  }
}

// Technology: Express.js & MongoDB Mongoose (Save Video/Chat/Physical Notes)
export async function saveAppointmentNotes(req, res, next) {
  try {
    const existing = await Appointment.findById(req.params.id);
    if (!existing) {
      res.status(404);
      throw new Error("Appointment not found");
    }

    const { text = "", authorRole = "patient", authorName = "", mode = "" } = req.body || {};
    if (!text.trim()) {
      res.status(400);
      throw new Error("Note text cannot be empty.");
    }

    existing.consultationNotes.unshift({
      authorRole: authorRole === "doctor" ? "doctor" : "patient",
      authorName: authorName || (authorRole === "doctor" ? existing.doctorName : existing.patientName),
      text: text.trim(),
      mode: mode || existing.mode,
      savedAt: new Date(),
    });
    await existing.save();

    res.status(201).json({ success: true, data: existing });
  } catch (error) {
    next(error);
  }
}

// Enriches raw prescription records with doctor registration numbers and digital signatures.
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

// Fetches digital prescriptions filtered by search text, doctor, or patient code.
export async function getPrescriptions(req, res, next) {
  try {
    const { search = "", doctorName = "", patientCode = "", status = "" } = req.query;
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
    if (status.trim()) {
      query.status = status.trim();
    } else if (!doctorName.trim()) {
      // Never expose half-complete doctor drafts to patient-facing endpoints
      query.status = { $ne: "Draft" };
    }

    const prescriptions = await Prescription.find(query).sort({ updatedAt: -1, createdAt: -1 });
    const enriched = await buildEnrichedPrescriptions(prescriptions);
    res.json({ success: true, data: enriched });
  } catch (error) {
    next(error);
  }
}

// Validates Schedule X drug rules and formats prescription fields before saving.
async function preparePrescriptionPayload(body, res) {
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
    diagnosis = "",
    medicines = [],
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
    status = "Issued",
  } = body || {};

  const targetStatus = status === "Draft" ? "Draft" : "Issued";
  const isDraft = targetStatus === "Draft";

  await assertAcceptedConnection(patientCode, doctorName, res);

  const safeMedicines = Array.isArray(medicines)
    ? medicines.filter((m) => String(m?.name || m?.medicineName || "").trim())
    : [];

  if (!isDraft && (!diagnosis?.trim() || safeMedicines.length === 0)) {
    res.status(400);
    throw new Error("Diagnosis and at least one medicine are required.");
  }

  const doc = await Doctor.findOne({ name: new RegExp(`^${escapeRegex(doctorName)}$`, "i") }).lean();
  const resolvedRegNo = (doctorRegNo || registrationNumber || doc?.licenseNumber || "").trim();
  const resolvedSignatureUrl = (digitalSignatureUrl || doc?.digitalSignatureUrl || "").trim();

  if (!isDraft && !resolvedRegNo) {
    res.status(400);
    throw new Error("Medical Registration Number is required before issuing an e-prescription.");
  }
  if (!isDraft && !resolvedSignatureUrl) {
    res.status(400);
    throw new Error("Doctor Digital Signature URL is required before issuing an e-prescription.");
  }

  const normalizedMedicines = safeMedicines.map((m) => {
    const rawName = String(m.name || m.medicineName || "").trim();
    const blocked = findBlockedScheduleXDrug(rawName);
    if (blocked) {
      res.status(400);
      throw new Error(
        `Blocked substance "${blocked.toUpperCase()}": Schedule X / NDPS drugs cannot be prescribed via teleconsultation (NDPS Act, 1985 & MoHFW Guidelines).`
      );
    }
    const strength = String(m.strength || m.dosage || "").trim().toUpperCase();
    const fullName =
      strength && !rawName.toUpperCase().includes(strength)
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

  const dateLabel = new Date().toLocaleDateString("en-US", {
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
  const resolvedAdvice = (
    generalAdvice ||
    lifestyleAdvice ||
    instructions ||
    (isDraft ? "" : "Maintain adequate hydration and rest.")
  ).trim();
  const resolvedTests = (recommendedInvestigations || recommendedTests || (isDraft ? "" : "None")).trim();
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

  return {
    isDraft,
    patientRecord,
    dateLabel,
    fields: {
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
      status: targetStatus,
      issuedDate: dateLabel,
    },
  };
}

// Removes an unissued or deleted prescription reference from the patient's EHR list.
function removePrescriptionFromEhr(prescription, patientRecord) {
  if (!prescription || !patientRecord) return false;
  const rxId = String(prescription.rxId || "").trim();
  const prevHistoryLen = patientRecord.medicalHistory.length;
  const prevRxLen = patientRecord.prescriptions.length;

  const hasLinkedRxHistory = rxId && patientRecord.medicalHistory.some((item) => item.rxId === rxId);
  if (hasLinkedRxHistory) {
    patientRecord.medicalHistory = patientRecord.medicalHistory.filter((item) => item.rxId !== rxId);
  } else {
    let removedOne = false;
    patientRecord.medicalHistory = patientRecord.medicalHistory.filter((item) => {
      if (
        !removedOne &&
        item.doctor === prescription.doctorName &&
        item.date === prescription.issuedDate &&
        item.title === prescription.diagnosis
      ) {
        removedOne = true;
        return false;
      }
      return true;
    });
  }

  const hasLinkedRxMeds = rxId && patientRecord.prescriptions.some((item) => item.rxId === rxId);
  if (hasLinkedRxMeds) {
    patientRecord.prescriptions = patientRecord.prescriptions.filter((item) => item.rxId !== rxId);
  } else {
    const medNames = new Set((prescription.medicines || []).map((m) => String(m.name || "").trim()));
    patientRecord.prescriptions = patientRecord.prescriptions.filter((item) => {
      if (
        item.doctor === prescription.doctorName &&
        item.date === prescription.issuedDate &&
        medNames.has(String(item.medicine || "").trim())
      ) {
        medNames.delete(String(item.medicine || "").trim());
        return false;
      }
      return true;
    });
  }

  return (
    patientRecord.medicalHistory.length !== prevHistoryLen ||
    patientRecord.prescriptions.length !== prevRxLen
  );
}

// Syncs a newly issued prescription and visit note directly into the patient's EHR timeline.
async function syncIssuedPrescriptionToEhr(prescription, patientRecord) {
  if (!patientRecord || prescription.status !== "Issued") return;
  patientRecord.lastVisit = prescription.issuedDate;
  patientRecord.medicalHistory.unshift({
    title: prescription.diagnosis,
    doctor: prescription.doctorName,
    date: prescription.issuedDate,
    summary:
      prescription.clinicalFindings ||
      prescription.chiefComplaints ||
      prescription.lifestyleAdvice ||
      "Consultation & digital prescription issued.",
    category: "checkup",
    rxId: prescription.rxId || "",
  });
  for (const med of prescription.medicines || []) {
    patientRecord.prescriptions.unshift({
      medicine: med.name,
      dosage: med.dosage || med.name,
      frequency: med.frequency || "Once Daily",
      duration: med.duration || "1 Month",
      doctor: prescription.doctorName,
      date: prescription.issuedDate,
      rxId: prescription.rxId || "",
    });
  }
  await patientRecord.save();
}

// Creates a new digital prescription draft or issued record and syncs EHR when issued.
export async function createPrescription(req, res, next) {
  try {
    const { isDraft, patientRecord, fields } = await preparePrescriptionPayload(req.body, res);
    const prescription = await Prescription.create(fields);

    if (!isDraft) {
      await syncIssuedPrescriptionToEhr(prescription, patientRecord);
    }

    const [enriched] = await buildEnrichedPrescriptions([prescription]);
    res.status(201).json({ success: true, data: enriched });
  } catch (error) {
    next(error);
  }
}

// Updates an existing prescription draft or issues it with full EHR synchronization.
export async function updatePrescription(req, res, next) {
  try {
    const existing = await Prescription.findById(req.params.id);
    if (!existing) {
      res.status(404);
      throw new Error("Prescription not found.");
    }

    const previousSnapshot = existing.toObject();
    const wasDraft = existing.status === "Draft";
    const { isDraft, patientRecord, fields } = await preparePrescriptionPayload(
      {
        ...previousSnapshot,
        ...req.body,
        rxId: req.body?.rxId || existing.rxId,
      },
      res
    );

    if (!wasDraft && !isDraft && previousSnapshot.issuedDate) {
      fields.issuedDate = previousSnapshot.issuedDate;
    }

    Object.assign(existing, fields);
    await existing.save();

    if (!wasDraft) {
      const prevRecord =
        patientRecord && previousSnapshot.patientCode === existing.patientCode
          ? patientRecord
          : await PatientRecord.findOne({ patientCode: previousSnapshot.patientCode });
      if (prevRecord) {
        const changed = removePrescriptionFromEhr(previousSnapshot, prevRecord);
        if (changed && (!patientRecord || prevRecord._id.toString() !== patientRecord._id.toString() || isDraft)) {
          await prevRecord.save();
        }
      }
    }

    if (!isDraft && patientRecord) {
      await syncIssuedPrescriptionToEhr(existing, patientRecord);
    }

    const [enriched] = await buildEnrichedPrescriptions([existing]);
    res.json({ success: true, data: enriched });
  } catch (error) {
    next(error);
  }
}

// Deletes a prescription draft and cleans up its linked EHR entry.
export async function deletePrescription(req, res, next) {
  try {
    const existing = await Prescription.findById(req.params.id);
    if (!existing) {
      res.status(404);
      throw new Error("Prescription not found.");
    }

    if (existing.status === "Issued") {
      const patientRecord = await PatientRecord.findOne({ patientCode: existing.patientCode });
      if (patientRecord && removePrescriptionFromEhr(existing, patientRecord)) {
        await patientRecord.save();
      }
    }

    await existing.deleteOne();
    res.json({ success: true, message: "Prescription deleted successfully.", id: existing._id });
  } catch (error) {
    next(error);
  }
}

// Returns patient reviews and average star rating for a specified doctor.
export async function getDoctorReviews(req, res, next) {
  try {
    const { doctorName = "" } = req.query;
    const query = doctorName.trim()
      ? { doctorName: new RegExp(`^${escapeRegex(doctorName)}$`, "i") }
      : {};
    const reviews = await DoctorReview.find(query).sort({ createdAt: -1 }).lean();
    const totalCount = reviews.length;
    const avg = totalCount
      ? Number((reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / totalCount).toFixed(1))
      : null;

    res.json({
      success: true,
      data: {
        reviews,
        averageRating: avg,
        totalCount,
      },
    });
  } catch (error) {
    next(error);
  }
}

// Saves a patient's rating and written review and recalculates the doctor's average score.
export async function createDoctorReview(req, res, next) {
  try {
    const {
      doctorName,
      doctorEmail = "",
      patientCode = "P00128",
      patientName = "Siddhant Angane",
      rating,
      title = "",
      comment = "",
      consultationMode = "Video Consultation",
    } = req.body || {};

    if (!doctorName?.trim() || !comment?.trim()) {
      res.status(400);
      throw new Error("Doctor name and review comment are required.");
    }
    const numericRating = Number(rating);
    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      res.status(400);
      throw new Error("Rating must be between 1 and 5 stars.");
    }

    const docRegex = new RegExp(`^${escapeRegex(doctorName)}$`, "i");
    const doc = await Doctor.findOne({ name: docRegex });

    const saved = await DoctorReview.create({
      doctorName: doc?.name || doctorName.trim(),
      doctorEmail: doctorEmail || doc?.email || "",
      patientCode,
      patientName: patientName.trim() || "Patient",
      rating: numericRating,
      title: title.trim(),
      comment: comment.trim(),
      consultationMode,
    });

    const allForDoc = await DoctorReview.find({ doctorName: docRegex }).lean();
    const totalCount = allForDoc.length;
    const avgRating = Number(
      (allForDoc.reduce((sum, r) => sum + Number(r.rating || 5), 0) / totalCount).toFixed(1)
    );

    if (doc) {
      doc.rating = avgRating;
      doc.reviewsLabel = `${totalCount} patient review${totalCount === 1 ? "" : "s"}`;
      await doc.save();
    }

    res.status(201).json({
      success: true,
      data: saved,
      averageRating: avgRating,
      totalCount,
    });
  } catch (error) {
    next(error);
  }
}

// Technology: Express.js & Free AI Doctor Service (Symptom Triage & Report Summary)
export async function aiAssistantChat(req, res, next) {
  try {
    const { message = "", mode = "chat", reportText = "" } = req.body || {};
    if (!message.trim() && !reportText.trim()) {
      res.status(400);
      throw new Error("Please describe your symptoms or upload report text.");
    }

    const reply = await generateFreeAiDoctorReply({ message, mode, reportText });
    res.json({ success: true, reply });
  } catch (error) {
    next(error);
  }
}

// Technology: Express.js & AI Doctor Ranking Engine (Best Qualified & Reviewed Doctors)
export async function recommendDoctorsByAi(req, res, next) {
  try {
    const { issue = "", specialty = "" } = req.body || {};
    const targetSpecialty =
      specialty && specialty !== "All Specialties"
        ? specialty
        : inferTargetSpecialty(issue);

    const [allDoctors, allReviews] = await Promise.all([
      Doctor.find().lean(),
      DoctorReview.find().sort({ createdAt: -1 }).lean(),
    ]);

    const reviewMap = new Map();
    for (const r of allReviews) {
      const key = (r.doctorName || "").toLowerCase();
      if (!reviewMap.has(key)) reviewMap.set(key, []);
      reviewMap.get(key).push(r);
    }

    const ranked = allDoctors
      .map((d) => {
        const withLoc = enrichDoctorLocation(d);
        const fees = deriveDoctorFees(withLoc);
        const docReviews = reviewMap.get((withLoc.name || "").toLowerCase()) || [];
        const { matchScore, matchReasons } = scoreDoctorForIssue(
          withLoc,
          targetSpecialty,
          docReviews
        );
        return {
          ...withLoc,
          fees,
          fee: fees.video,
          matchScore,
          matchReasons,
          reviewCount: docReviews.length,
          recentReviews: docReviews.slice(0, 3),
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore);

    res.json({
      success: true,
      data: {
        targetSpecialty,
        doctors: ranked,
      },
    });
  } catch (error) {
    next(error);
  }
}

// Technology: Express.js & MongoDB Mongoose (Fetch Consultation Room Chat Messages)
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

// Stores a teleconsultation chat message over REST when Socket.IO fallback is needed.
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

// Returns STUN/TURN ICE server configuration (optionally fetching ephemeral TURN credentials from env).
export async function getTeleconsultIceServers(_req, res) {
  const iceServers = [
    {
      urls: [
        "stun:stun.l.google.com:19302",
        "stun:stun1.l.google.com:19302",
        "stun:stun.cloudflare.com:3478",
      ],
    },
  ];

  const turnUrls = (process.env.TURN_URLS || process.env.TURN_URL || "")
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean);
  if (turnUrls.length > 0) {
    iceServers.push({
      urls: turnUrls,
      username: process.env.TURN_USERNAME || undefined,
      credential: process.env.TURN_CREDENTIAL || undefined,
    });
  }

  const meteredApp = process.env.METERED_APP_NAME?.trim();
  const meteredKey = process.env.METERED_API_KEY?.trim();
  if (meteredApp && meteredKey) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      const response = await fetch(
        `https://${encodeURIComponent(meteredApp)}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(meteredKey)}`,
        { signal: controller.signal }
      );
      clearTimeout(timer);
      if (response.ok) {
        const dynamicServers = await response.json();
        if (Array.isArray(dynamicServers) && dynamicServers.length > 0) {
          return res.json({ success: true, data: dynamicServers });
        }
      }
    } catch {
      // Fall back to configured/default ICE servers
    }
  }

  res.json({ success: true, data: iceServers });
}
