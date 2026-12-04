import Doctor from "../models/Doctor.js";
import PatientRecord from "../models/PatientRecord.js";
import Appointment from "../models/Appointment.js";
import Prescription from "../models/Prescription.js";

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
    const { search = "" } = req.query;
    const query = search.trim()
      ? {
          $or: [
            { name: new RegExp(search.trim(), "i") },
            { patientCode: new RegExp(search.trim(), "i") },
          ],
        }
      : {};

    const records = await PatientRecord.find(query).sort({ patientCode: 1 });
    res.json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
}

export async function getPatientRecordByCode(req, res, next) {
  try {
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

export async function getAppointments(req, res, next) {
  try {
    const appointments = await Appointment.find().sort({ createdAt: -1 });
    res.json({ success: true, data: appointments });
  } catch (error) {
    next(error);
  }
}

export async function createAppointment(req, res, next) {
  try {
    const {
      patientName = "Siddhant Angane",
      doctorName,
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
      patientName,
      doctorName,
      doctorSpecialty,
      doctorRating,
      doctorReviews,
      avatarId,
      dateLabel,
      timeSlot,
      mode,
      status: "Confirmed",
    });

    res.status(201).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
}

export async function updateAppointment(req, res, next) {
  try {
    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    if (!appointment) {
      res.status(404);
      throw new Error("Appointment not found");
    }
    res.json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
}

export async function getPrescriptions(req, res, next) {
  try {
    const { search = "" } = req.query;
    const query = search.trim()
      ? {
          $or: [
            { patientName: new RegExp(search.trim(), "i") },
            { patientCode: new RegExp(search.trim(), "i") },
            { diagnosis: new RegExp(search.trim(), "i") },
          ],
        }
      : {};

    const prescriptions = await Prescription.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: prescriptions });
  } catch (error) {
    next(error);
  }
}

export async function createPrescription(req, res, next) {
  try {
    const {
      patientCode = "P00124",
      patientName = "Neha Kapoor",
      patientAge = 28,
      patientGender = "Female",
      doctorName = "Dr. Meera Sharma",
      diagnosis,
      medicines,
      instructions = "",
    } = req.body;

    if (!diagnosis || !Array.isArray(medicines) || medicines.length === 0) {
      res.status(400);
      throw new Error("Diagnosis and at least one medicine are required.");
    }

    const issuedDate = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    const prescription = await Prescription.create({
      patientCode,
      patientName,
      patientAge,
      patientGender,
      doctorName,
      diagnosis,
      medicines,
      instructions,
      status: "Issued",
      issuedDate,
    });

    res.status(201).json({ success: true, data: prescription });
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
