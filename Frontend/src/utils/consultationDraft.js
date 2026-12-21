// Technology: Browser sessionStorage & Prescription Metadata Helper
const DRAFT_PREFIX = "vb_consult_draft_";

// Reads temporary clinical notes and diagnosis draft from sessionStorage for a patient.
export function getConsultationDraft(patientCode) {
  if (typeof window === "undefined" || !patientCode) {
    return { diagnosis: "", clinicalNotes: "", consultationMode: "Video" };
  }
  try {
    const raw = sessionStorage.getItem(`${DRAFT_PREFIX}${patientCode}`);
    if (!raw) return { diagnosis: "", clinicalNotes: "", consultationMode: "Video" };
    const parsed = JSON.parse(raw);
    return {
      diagnosis: parsed.diagnosis || "",
      clinicalNotes: parsed.clinicalNotes || "",
      consultationMode: parsed.consultationMode || "Video",
    };
  } catch {
    return { diagnosis: "", clinicalNotes: "", consultationMode: "Video" };
  }
}

// Saves updated diagnosis or clinical note drafts to sessionStorage across doctor pages.
export function updateConsultationDraft(patientCode, partial) {
  if (typeof window === "undefined" || !patientCode) return;
  try {
    const current = getConsultationDraft(patientCode);
    const next = { ...current, ...partial };
    sessionStorage.setItem(`${DRAFT_PREFIX}${patientCode}`, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

// Generates a unique prescription reference ID in VB-RX-YEAR-CODE format.
export function generateUniqueRxId() {
  const year = new Date().getFullYear();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  const num = String(Math.floor(10 + Math.random() * 90));
  return `VB-RX-${year}-${rand}${num}`;
}

// Formats the current timestamp into DD-MM-YYYY, HH:MM AM/PM for e-prescriptions.
export function formatConsultationTimestamp(date = new Date()) {
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const y = date.getFullYear();
  const time = date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return `${d}-${m}-${y}, ${time}`;
}

// Maps raw booking mode strings into standard Video, Audio, or Text/Chat prescription labels.
function normalizeConsultationMode(rawMode = "") {
  const lower = String(rawMode || "").toLowerCase();
  if (lower.includes("audio")) return "Audio";
  if (lower.includes("chat") || lower.includes("text")) return "Text/Chat";
  return "Video";
}

// Checks patient EHR history to determine whether a visit qualifies as Follow-Up vs First Consultation.
function hasRecentVisitWithinSixMonths(medicalHistory = [], doctorName = "") {
  const sixMonthsMs = 183 * 24 * 60 * 60 * 1000;
  const now = Date.now();
  const actorLower = (doctorName || "").trim().toLowerCase();

  let latestMatchDate = "";
  let matched = false;

  for (const visit of medicalHistory) {
    const docMatch = !actorLower || (visit.doctor || "").trim().toLowerCase() === actorLower;
    if (!docMatch) continue;
    const parsed = new Date(visit.date);
    if (!Number.isNaN(parsed.getTime()) && now - parsed.getTime() <= sixMonthsMs) {
      matched = true;
      if (!latestMatchDate) latestMatchDate = visit.date;
    }
  }

  return { isFollowUp: matched, lastVisitDate: latestMatchDate };
}

/**
 * Automatically assemble doctor, patient/EHR, and consultation session metadata
 * per MoHFW Telemedicine Practice Guidelines (Annexure 2).
 */
export function buildAutoFetchedRxMetadata({
  doctorName,
  doctorProfile,
  doctorCatalog = [],
  patientRecord,
  appointments = [],
  consultationModeOverride = "",
  rxId = "",
  consultationDateTime = "",
}) {
  const catalogMatch =
    doctorCatalog.find(
      (d) => (d.name || "").trim().toLowerCase() === (doctorName || "").trim().toLowerCase()
    ) || {};

  const resolvedDoctorName =
    doctorProfile?.name || catalogMatch.name || doctorName || "Dr. Meera Sharma";

  const qualifications =
    doctorProfile?.qualificationsText ||
    (Array.isArray(doctorProfile?.qualifications)
      ? doctorProfile.qualifications.map((q) => q.degree || q).filter(Boolean).join(", ")
      : doctorProfile?.qualifications) ||
    catalogMatch.qualifications ||
    "MBBS, MD (General Medicine)";

  const registrationNumber =
    doctorProfile?.registrationNumber || catalogMatch.licenseNumber || "";

  const clinicAddress =
    [
      doctorProfile?.clinic || catalogMatch.clinic,
      doctorProfile?.city || catalogMatch.city,
    ]
      .filter(Boolean)
      .join(", ") || "Apollo Clinic, Andheri, Mumbai, Maharashtra";

  const doctorContact = [
    doctorProfile?.phone || catalogMatch.phone,
    doctorProfile?.email || catalogMatch.email,
  ]
    .filter(Boolean)
    .join(" | ");

  const digitalSignatureUrl =
    doctorProfile?.digitalSignatureUrl || catalogMatch.digitalSignatureUrl || "";

  const patientCode = patientRecord?.patientCode || "";
  const knownAllergies = (patientRecord?.allergies || []).length
    ? patientRecord.allergies
        .map((a) => `${a.name}${a.severity ? ` (${a.severity})` : ""}`)
        .join(", ")
    : "None Known";

  const patientContact = [
    patientRecord?.phone || "",
    patientRecord?.address || "",
  ]
    .filter(Boolean)
    .join(" | ") || "On file";

  // Match patient appointments with this doctor
  const patientAppts = appointments.filter(
    (a) =>
      (!patientCode || (a.patientCode || "P00128") === patientCode) &&
      (!resolvedDoctorName ||
        (a.doctorName || "").trim().toLowerCase() === resolvedDoctorName.trim().toLowerCase())
  );
  const activeAppt =
    patientAppts.find((a) => a.status === "Confirmed") || patientAppts[0] || null;

  const consultationMode = normalizeConsultationMode(
    consultationModeOverride || activeAppt?.mode || "Video"
  );

  const visitCheck = hasRecentVisitWithinSixMonths(
    patientRecord?.medicalHistory || [],
    resolvedDoctorName
  );
  const consultationType = visitCheck.isFollowUp ? "Follow-Up" : "First Consultation";
  const consentStatus = activeAppt ? "Implied - Patient Initiated" : "Explicit";

  return {
    doctorName: resolvedDoctorName,
    qualifications,
    registrationNumber,
    clinicAddress,
    doctorContact,
    digitalSignatureUrl,
    patientName: patientRecord?.name || "",
    patientId: patientCode,
    patientCode,
    age: patientRecord?.age || "",
    gender: patientRecord?.gender || "",
    patientPhone: patientRecord?.phone || "",
    patientCity: patientRecord?.address || "",
    patientContact,
    knownAllergies,
    prescriptionId: rxId || generateUniqueRxId(),
    consultationDateTime: consultationDateTime || formatConsultationTimestamp(),
    consultationMode,
    consultationType,
    lastVisitDate: visitCheck.lastVisitDate || patientRecord?.lastVisit || "",
    consentStatus,
  };
}
