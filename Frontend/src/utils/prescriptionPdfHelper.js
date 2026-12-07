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

  const medsList =
    Array.isArray(ehrRx.visitMeds) && ehrRx.visitMeds.length > 0
      ? ehrRx.visitMeds
      : [ehrRx];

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
    chiefComplaints:
      ehrRx.visitSummary || matchingVisit?.summary || matchingVisit?.title || "Teleconsultation evaluation",
    clinicalFindings: vitalsText,
    diagnosis: ehrRx.visitTitle || matchingVisit?.title || `Prescribed ${ehrRx.medicine}`,
    medicines: medsList.map((med) => ({
      name: med.medicine,
      dosage: med.dosage || "",
      frequency: med.frequency || "Once Daily",
      duration: med.duration || "7 Days",
      route: "Oral",
      instructions: "",
    })),
    instructions: ehrRx.visitSummary || matchingVisit?.summary || "Take medication as advised.",
    lifestyleAdvice: "Maintain adequate hydration, rest, and balanced nutrition.",
    recommendedTests: "None",
    redFlagWarning:
      "Difficulty breathing, persistent high fever, chest pain, or worsening symptoms",
    followUpSchedule: "Tele-review on VitaBridge after 5 days or earlier if symptoms worsen",
    issuedDate: ehrRx.date || new Date().toLocaleDateString("en-US"),
    status: "Issued",
  };
}

/**
 * Combine stored Prescription documents with EHR-recorded visit prescriptions
 * so Telemedicine displays a complete history without navigating to another page.
 */
export function mergePrescriptionsWithEhr({
  fullPrescriptions = [],
  record = null,
  doctors = [],
}) {
  const list = [...(fullPrescriptions || [])];
  if (!record || !Array.isArray(record.prescriptions) || record.prescriptions.length === 0) {
    return list;
  }

  const coveredRxIds = new Set(list.map((p) => p.rxId).filter(Boolean));
  const coveredDocDates = new Set(
    list.map(
      (p) =>
        `${String(p.doctorName || "").trim().toLowerCase()}|${String(p.issuedDate || "").trim()}`
    )
  );

  const grouped = new Map();
  for (const med of record.prescriptions) {
    if (med.rxId && coveredRxIds.has(med.rxId)) continue;
    const docKey = `${String(med.doctor || "").trim().toLowerCase()}|${String(med.date || "").trim()}`;
    if (coveredDocDates.has(docKey)) continue;
    if (!grouped.has(docKey)) {
      grouped.set(docKey, []);
    }
    grouped.get(docKey).push(med);
  }

  const histories = record.medicalHistory || [];
  for (const meds of grouped.values()) {
    const first = meds[0];
    const matchingVisit = histories.find(
      (h) =>
        (h.doctor || "").trim().toLowerCase() === (first.doctor || "").trim().toLowerCase() &&
        (h.date || "") === (first.date || "")
    );
    const pdfReady = buildPdfPayloadFromEhr({
      ehrRx: {
        ...first,
        visitMeds: meds,
        visitTitle: matchingVisit?.title || meds.map((m) => m.medicine).join(", "),
        visitSummary: matchingVisit?.summary || "",
      },
      record,
      fullPrescriptions: list,
      doctors,
    });
    if (pdfReady) {
      list.push({
        ...pdfReady,
        _id: first._id || `${first.doctor}-${first.date}-${first.medicine}`,
      });
    }
  }

  return list;
}
