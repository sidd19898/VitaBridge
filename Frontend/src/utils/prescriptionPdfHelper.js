/**
 * Resolve a full MoHFW E-Prescription payload from an EHR prescription entry,
 * matching against stored Prescription documents and Doctor catalog details.
 */
export function buildPdfPayloadFromEhr({
  ehrRx,
  record,
  fullPrescriptions = [],
  doctors = [],
}) {
  if (!ehrRx) return null;

  const matched = fullPrescriptions.find(
    (p) =>
      p.patientCode === record?.patientCode &&
      (p.doctorName || "").toLowerCase() === (ehrRx.doctor || "").toLowerCase() &&
      (p.medicines || []).some(
        (m) => (m.name || "").toLowerCase() === (ehrRx.medicine || "").toLowerCase()
      )
  );
  if (matched) return matched;

  const docInfo =
    doctors.find(
      (d) => (d.name || "").toLowerCase() === (ehrRx.doctor || "").toLowerCase()
    ) || {};

  const matchingVisit = (record?.medicalHistory || []).find(
    (h) =>
      (h.date || "") === (ehrRx.date || "") ||
      (h.doctor || "").toLowerCase() === (ehrRx.doctor || "").toLowerCase()
  );

  const allergiesText = (record?.allergies || []).length
    ? record.allergies
        .map((a) => `${a.name} (${a.severity || "Moderate"})`)
        .join(", ")
    : "None Known";

  const vitalsText = record?.vitals
    ? [
        record.vitals.temperature && `Temp: ${record.vitals.temperature}`,
        record.vitals.heartRate && `Pulse: ${record.vitals.heartRate}`,
        record.vitals.spo2 && `SpO2: ${record.vitals.spo2}`,
      ]
        .filter(Boolean)
        .join(", ")
    : "Vitals stable";

  const rawCode = String(ehrRx._id || record?.patientCode || "0001");
  return {
    rxId: `VB-RX-${new Date().getFullYear()}-${rawCode.slice(-4).toUpperCase()}`,
    patientCode: record?.patientCode || "P00128",
    patientName: record?.name || "Patient",
    patientAge: record?.age || 24,
    patientGender: record?.gender || "—",
    patientPhone: record?.phone || "",
    patientCity: record?.address || "",
    doctorName: ehrRx.doctor || "Dr. Meera Sharma",
    doctorRegNo: docInfo.licenseNumber || "MH-MMC-2016-48291",
    doctorQualifications: docInfo.qualifications || "MBBS, MD (General Medicine)",
    doctorContact:
      [docInfo.phone, docInfo.email].filter(Boolean).join(" | ") ||
      "+91 98201 11223 | meera.sharma@vitabridge.in",
    clinicAddress:
      [docInfo.clinic, docInfo.city].filter(Boolean).join(", ") ||
      "Apollo Clinic, Andheri, Mumbai, Maharashtra",
    consultationMode: "Video",
    consultationType: "First",
    lastVisitDate: record?.lastVisit || "",
    patientConsent: "Implied",
    knownAllergies: allergiesText,
    chiefComplaints: matchingVisit?.summary || matchingVisit?.title || "Teleconsultation evaluation",
    clinicalFindings: vitalsText,
    diagnosis: matchingVisit?.title || `Prescribed ${ehrRx.medicine}`,
    medicines: [
      {
        name: ehrRx.medicine,
        dosage: ehrRx.dosage || "",
        frequency: ehrRx.frequency || "Once Daily",
        duration: ehrRx.duration || "7 Days",
        route: "Oral",
        instructions: "",
      },
    ],
    instructions: matchingVisit?.summary || "Take medication as advised.",
    lifestyleAdvice: "Maintain adequate hydration, rest, and balanced nutrition.",
    recommendedTests: "None",
    redFlagWarning:
      "Difficulty breathing, persistent high fever, chest pain, or worsening symptoms",
    followUpSchedule: "Tele-review on VitaBridge after 5 days or earlier if symptoms worsen",
    issuedDate: ehrRx.date || new Date().toLocaleDateString("en-US"),
    status: "Issued",
  };
}
