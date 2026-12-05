import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  User,
  FolderOpen,
  Trash2,
  PlusCircle,
  FilePlus2,
  Search,
  CheckCircle2,
  Eye,
  FileText,
  AlertTriangle,
  Lock,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { PrescriptionPdfModal } from "../components/PrescriptionPdfModal";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { getActiveDoctorName } from "../utils/doctorUtils";
import { findBlockedScheduleXDrug } from "../utils/scheduleX";
import {
  buildAutoFetchedRxMetadata,
  generateUniqueRxId,
  formatConsultationTimestamp,
  getConsultationDraft,
  updateConsultationDraft,
} from "../utils/consultationDraft";

const DEFAULT_RED_FLAG_WARNING =
  "Seek immediate in-person care if experiencing difficulty breathing, persistent high fever, chest pain, severe dizziness, or worsening symptoms.";

function createEmptyMedRow() {
  return {
    medicineName: "",
    strength: "",
    dosageFrequency: "1-0-1",
    duration: "3 Days",
    route: "Oral",
    instructions: "After food",
  };
}

export function DoctorEPrescriptionsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentDoctorName = getActiveDoctorName(user);

  const [patients, setPatients] = useState([]);
  const [patient, setPatient] = useState(location.state?.patient || null);
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [doctorCatalog, setDoctorCatalog] = useState([]);
  const [appointments, setAppointments] = useState([]);

  // Session auto-ID & timestamp refreshed whenever patient changes or prescription is issued
  const [sessionRxId, setSessionRxId] = useState(() => generateUniqueRxId());
  const [sessionDateTime, setSessionDateTime] = useState(() =>
    formatConsultationTimestamp()
  );

  // Doctor-Entered Clinical Fields ONLY
  const [diagnosis, setDiagnosis] = useState(location.state?.diagnosis || "");
  const [chiefComplaints, setChiefComplaints] = useState("");
  const [clinicalFindings, setClinicalFindings] = useState(
    location.state?.clinicalNotes || ""
  );
  const [medicines, setMedicines] = useState([
    {
      medicineName: "PARACETAMOL",
      strength: "650 MG",
      dosageFrequency: "1 tab SOS",
      duration: "3 Days",
      route: "Oral",
      instructions: "After food if temp > 100°F",
    },
  ]);
  const [generalAdvice, setGeneralAdvice] = useState(
    "Maintain adequate hydration, take proper rest, and eat light home-cooked meals."
  );
  const [recommendedInvestigations, setRecommendedInvestigations] = useState("");
  const [redFlagWarnings, setRedFlagWarnings] = useState(DEFAULT_RED_FLAG_WARNING);
  const [followUpPlan, setFollowUpPlan] = useState("Review after 3 days");

  const [prescriptions, setPrescriptions] = useState([]);
  const [search, setSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [viewedRx, setViewedRx] = useState(null);
  const [pdfRx, setPdfRx] = useState(null);
  const [latestIssuedRx, setLatestIssuedRx] = useState(null);
  const [validationError, setValidationError] = useState("");
  const [toast, setToast] = useState("");

  async function loadPrescriptions(q = "") {
    const res = await api.getPrescriptions(q, currentDoctorName);
    setPrescriptions(res.data || []);
  }

  useEffect(() => {
    loadPrescriptions();
    api
      .getRecords("", currentDoctorName)
      .then((res) => {
        const list = res.data || [];
        setPatients(list);
        if (location.state?.patient?.patientCode) {
          const freshMatch = list.find(
            (p) => p.patientCode === location.state.patient.patientCode
          );
          if (freshMatch) setPatient(freshMatch);
        } else if (list.length) {
          const initial = list.find((p) => p.patientCode === "P00128") || list[0];
          setPatient(initial);
        } else {
          setPatient(null);
        }
      })
      .catch(() => {});

    api
      .getDoctorProfile(user?.email || "meera@vitabridge.in")
      .then((res) => setDoctorProfile(res.data || null))
      .catch(() => {});

    api
      .getDoctors()
      .then((res) => setDoctorCatalog(res.data || []))
      .catch(() => {});

    api
      .getAppointments({ doctorName: currentDoctorName })
      .then((res) => setAppointments(res.data || []))
      .catch(() => {});
  }, [currentDoctorName, user?.email]);

  // Sync diagnosis & clinical findings two-way with consultation dashboard draft for the selected patient
  useEffect(() => {
    if (!patient?.patientCode) return;
    const draft = getConsultationDraft(patient.patientCode);
    if (
      location.state?.patient?.patientCode === patient.patientCode &&
      (location.state?.diagnosis || location.state?.clinicalNotes)
    ) {
      if (location.state.diagnosis) setDiagnosis(location.state.diagnosis);
      if (location.state.clinicalNotes) setClinicalFindings(location.state.clinicalNotes);
      updateConsultationDraft(patient.patientCode, {
        diagnosis: location.state.diagnosis ?? draft.diagnosis,
        clinicalNotes: location.state.clinicalNotes ?? draft.clinicalNotes,
      });
    } else {
      setDiagnosis(draft.diagnosis || "");
      setClinicalFindings(draft.clinicalNotes || "");
    }
    setSessionDateTime(formatConsultationTimestamp());
  }, [patient?.patientCode]);

  const draftForPatient = getConsultationDraft(patient?.patientCode);
  const autoFetched = useMemo(
    () =>
      buildAutoFetchedRxMetadata({
        doctorName: currentDoctorName,
        doctorProfile,
        doctorCatalog,
        patientRecord: patient,
        appointments,
        consultationModeOverride:
          location.state?.consultationMode || draftForPatient.consultationMode,
        rxId: sessionRxId,
        consultationDateTime: sessionDateTime,
      }),
    [
      currentDoctorName,
      doctorProfile,
      doctorCatalog,
      patient,
      appointments,
      location.state?.consultationMode,
      draftForPatient.consultationMode,
      sessionRxId,
      sessionDateTime,
    ]
  );

  // Compute live Schedule X / NDPS drug matches per row
  const blockedMedMatches = medicines.map((m) =>
    findBlockedScheduleXDrug(m.medicineName)
  );
  const hasBlockedDrug = blockedMedMatches.some(Boolean);

  function updateMedicine(idx, field, val) {
    setValidationError("");
    const nextVal = field === "medicineName" ? val.toUpperCase() : val;
    setMedicines((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [field]: nextVal } : m))
    );
  }

  function addMedicineRow() {
    setMedicines((prev) => [...prev, createEmptyMedRow()]);
  }

  function removeMedicineRow(idx) {
    setMedicines((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  }

  function exportPrescriptionToPdf(mergedRxPayload) {
    setLatestIssuedRx(mergedRxPayload);
  }

  async function handleGenerate(e) {
    e.preventDefault();
    setValidationError("");

    if (!patient?.patientCode) {
      setValidationError("No accepted patient selected. Accept an appointment request first.");
      return;
    }
    if (!autoFetched.registrationNumber?.trim()) {
      setValidationError(
        "Missing Medical Registration Number (SMC / NMC) on your Doctor Profile. Please update your profile before issuing an e-prescription."
      );
      return;
    }
    if (!autoFetched.digitalSignatureUrl?.trim()) {
      setValidationError(
        "Missing Digital Signature URL on your Doctor Profile. Please configure your digital signature before issuing an e-prescription."
      );
      return;
    }
    if (!diagnosis.trim()) {
      setValidationError("Provisional / Confirmed Diagnosis is required.");
      return;
    }

    const validMeds = medicines.filter((m) => m.medicineName.trim());
    if (validMeds.length === 0) {
      setValidationError("Please enter at least one medicine.");
      return;
    }

    for (const med of validMeds) {
      const blocked = findBlockedScheduleXDrug(med.medicineName);
      if (blocked) {
        setValidationError(
          `Blocked Medicine "${blocked.toUpperCase()}": Schedule X and NDPS Act, 1985 substances are strictly prohibited in teleconsultation prescribing.`
        );
        return;
      }
    }

    // Merge auto-fetched metadata + doctor-entered clinical fields into a single payload
    const doctorEntered = {
      chiefComplaints: chiefComplaints.trim() || diagnosis.trim(),
      clinicalFindings: clinicalFindings.trim(),
      diagnosis: diagnosis.trim(),
      medicines: validMeds.map((m) => {
        const upperName = m.medicineName.trim().toUpperCase();
        const strengthUpper = m.strength.trim().toUpperCase();
        return {
          name:
            strengthUpper && !upperName.includes(strengthUpper)
              ? `${upperName} ${strengthUpper}`
              : upperName,
          medicineName: upperName,
          strength: strengthUpper,
          dosage: strengthUpper,
          frequency: m.dosageFrequency.trim() || "Once Daily",
          dosageFrequency: m.dosageFrequency.trim() || "Once Daily",
          duration: m.duration.trim() || "3 Days",
          route: m.route.trim() || "Oral",
          instructions: m.instructions.trim() || "After food",
        };
      }),
      generalAdvice: generalAdvice.trim(),
      lifestyleAdvice: generalAdvice.trim(),
      recommendedInvestigations: recommendedInvestigations.trim() || "None",
      recommendedTests: recommendedInvestigations.trim() || "None",
      redFlagWarnings: redFlagWarnings.trim() || DEFAULT_RED_FLAG_WARNING,
      redFlagWarning: redFlagWarnings.trim() || DEFAULT_RED_FLAG_WARNING,
      followUpPlan: followUpPlan.trim() || "Review after 3 days",
      followUpSchedule: followUpPlan.trim() || "Review after 3 days",
      instructions: generalAdvice.trim(),
    };

    const mergedPayload = {
      ...autoFetched,
      ...doctorEntered,
      rxId: autoFetched.prescriptionId,
      doctorRegNo: autoFetched.registrationNumber,
      doctorQualifications: autoFetched.qualifications,
      patientConsent: autoFetched.consentStatus,
    };

    setSubmitting(true);
    try {
      const res = await api.createPrescription(mergedPayload);
      const created = {
        ...mergedPayload,
        ...(res.data || {}),
      };
      await loadPrescriptions(search);
      exportPrescriptionToPdf(created);
      setSessionRxId(generateUniqueRxId());
      setSessionDateTime(formatConsultationTimestamp());
      setToast(`E-Prescription ${created.rxId || autoFetched.prescriptionId} issued for ${patient.name}!`);
      setTimeout(() => setToast(""), 7000);
    } catch (err) {
      setValidationError(err.message || "Unable to issue e-prescription.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PortalLayout mode="doctor">
      <div className="vb-page-header">
        <div>
          <h1 className="vb-page-title">E-Prescriptions</h1>
          <p className="vb-page-subtitle">
            MoHFW Telemedicine Guidelines (Annexure 2) Compliant Prescribing
          </p>
        </div>
        <div className="vb-security-pill-compact">
          <ShieldCheck size={16} /> Secure • Encrypted
        </div>
      </div>

      {toast && (
        <div
          style={{
            background: "#dcfce7",
            border: "1px solid #86efac",
            color: "#166534",
            padding: "0.75rem 1rem",
            borderRadius: 12,
            marginBottom: "1rem",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
            <CheckCircle2 size={18} /> {toast}
          </span>
          {latestIssuedRx && (
            <button
              type="button"
              className="vb-btn-primary-rect"
              style={{ padding: "0.38rem 0.9rem", fontSize: "0.84rem" }}
              onClick={() => setPdfRx(latestIssuedRx)}
            >
              <FileText size={14} /> Show PDF
            </button>
          )}
        </div>
      )}

      {validationError && (
        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#b91c1c",
            padding: "0.75rem 1rem",
            borderRadius: 12,
            marginBottom: "1rem",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: "0.55rem",
            fontSize: "0.88rem",
          }}
        >
          <AlertTriangle size={18} /> {validationError}
        </div>
      )}

      <div className="vb-split-rx">
        {/* Left: Generate E-Prescription (Clinical Fields + Read-Only Auto Metadata Header) */}
        <form onSubmit={handleGenerate} className="vb-card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "0 1.25rem", borderBottom: "1px solid #e4eff7", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div className="vb-dark-tab-header">Generate e-Prescription</div>
            {patients.length > 0 && (
              <select
                value={patient?.patientCode || ""}
                onChange={(e) => {
                  const found = patients.find((p) => p.patientCode === e.target.value);
                  if (found) setPatient(found);
                }}
                style={{
                  border: "1px solid #cbdbe8",
                  borderRadius: 8,
                  padding: "0.32rem 0.6rem",
                  fontSize: "0.8rem",
                  color: "#0C2454",
                  fontWeight: 600,
                }}
              >
                {patients.map((p) => (
                  <option key={p.patientCode} value={p.patientCode}>
                    {p.name} ({p.patientCode})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div style={{ padding: "1.15rem 1.3rem" }}>
            {/* 1. Compact Read-Only Auto-Fetched Metadata Header */}
            <div
              style={{
                background: "#f2fbfa",
                border: "1px solid #b6e3df",
                borderRadius: 12,
                padding: "0.85rem 1rem",
                marginBottom: "1.1rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.55rem", flexWrap: "wrap", gap: "0.4rem" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "0.78rem", fontWeight: 700, color: "#0a7d77", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                  <Lock size={13} /> Auto-Fetched MoHFW Annexure 2 Metadata (Read-Only)
                </span>
                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  style={{ fontSize: "0.74rem", padding: "0.22rem 0.55rem", background: "#fff" }}
                  onClick={() => navigate("/doctor/patient-records")}
                >
                  <FolderOpen size={13} /> View EHR
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.55rem 0.9rem", fontSize: "0.8rem", color: "#1e293b" }}>
                <div>
                  <strong>RMP:</strong> {autoFetched.doctorName} ({autoFetched.qualifications})
                  <div style={{ color: "#475569", marginTop: 2 }}>
                    <strong>Reg. No.:</strong>{" "}
                    {autoFetched.registrationNumber || (
                      <span style={{ color: "#dc2626", fontWeight: 700 }}>Missing Reg. No.</span>
                    )}
                  </div>
                  <div style={{ color: "#475569", marginTop: 2 }}>
                    <strong>Clinic:</strong> {autoFetched.clinicAddress}
                  </div>
                  <div style={{ color: "#475569", marginTop: 2 }}>
                    <strong>Contact:</strong> {autoFetched.doctorContact || "On file"}
                  </div>
                  <div style={{ color: "#475569", marginTop: 2, display: "flex", alignItems: "center", gap: 6 }}>
                    <strong>Signature:</strong>
                    {autoFetched.digitalSignatureUrl ? (
                      <span style={{ color: "#0a7d77", fontWeight: 700 }}>Verified on file</span>
                    ) : (
                      <span style={{ color: "#dc2626", fontWeight: 700 }}>Missing Signature</span>
                    )}
                  </div>
                </div>

                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <User size={13} color="#0a8d86" />
                    <strong>Patient:</strong> {autoFetched.patientName || "No accepted patient"} ({autoFetched.patientId || "—"})
                  </div>
                  <div style={{ color: "#475569", marginTop: 2 }}>
                    <strong>Age / Gender:</strong> {autoFetched.age || "—"} Yrs / {autoFetched.gender || "—"}
                  </div>
                  <div style={{ color: "#475569", marginTop: 2 }}>
                    <strong>Contact:</strong> {autoFetched.patientContact}
                  </div>
                  <div style={{ color: "#b45309", marginTop: 2 }}>
                    <strong>Allergies:</strong> {autoFetched.knownAllergies}
                  </div>
                  <div style={{ color: "#475569", marginTop: 2 }}>
                    <strong>Session:</strong> {autoFetched.prescriptionId} • {autoFetched.consultationDateTime}
                  </div>
                  <div style={{ color: "#0a7d77", marginTop: 2, fontWeight: 600 }}>
                    {autoFetched.consultationMode} • {autoFetched.consultationType} • Consent: {autoFetched.consentStatus}
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Doctor-Entered Clinical Fields ONLY */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontWeight: 700, fontSize: "0.88rem", marginBottom: "0.3rem" }}>
                  Provisional / Confirmed Diagnosis <span style={{ color: "#dc2626" }}>*</span>{" "}
                  <span style={{ fontWeight: 500, fontSize: "0.75rem", color: "#0b848c" }}>
                    (Synced two-way with Consultations dashboard)
                  </span>
                </label>
                <input
                  type="text"
                  value={diagnosis}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDiagnosis(val);
                    setValidationError("");
                    if (patient?.patientCode) {
                      updateConsultationDraft(patient.patientCode, { diagnosis: val });
                    }
                  }}
                  placeholder="Enter primary provisional or confirmed diagnosis..."
                  style={{
                    width: "100%",
                    border: "1px solid #cbdbe8",
                    borderRadius: 10,
                    padding: "0.58rem 0.85rem",
                    fontSize: "0.9rem",
                  }}
                  required
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontWeight: 700, fontSize: "0.86rem", marginBottom: "0.3rem" }}>
                    Chief Complaints &amp; History
                  </label>
                  <textarea
                    rows={2}
                    value={chiefComplaints}
                    onChange={(e) => setChiefComplaints(e.target.value)}
                    placeholder="Presenting symptoms, onset, duration, and relevant history..."
                    style={{
                      width: "100%",
                      border: "1px solid #cbdbe8",
                      borderRadius: 10,
                      padding: "0.55rem 0.75rem",
                      fontSize: "0.85rem",
                      resize: "vertical",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontWeight: 700, fontSize: "0.86rem", marginBottom: "0.3rem" }}>
                    Relevant Clinical Findings
                  </label>
                  <textarea
                    rows={2}
                    value={clinicalFindings}
                    onChange={(e) => {
                      const val = e.target.value;
                      setClinicalFindings(val);
                      if (patient?.patientCode) {
                        updateConsultationDraft(patient.patientCode, { clinicalNotes: val });
                      }
                    }}
                    placeholder="Remote vitals, visual assessment, clinical notes..."
                    style={{
                      width: "100%",
                      border: "1px solid #cbdbe8",
                      borderRadius: 10,
                      padding: "0.55rem 0.75rem",
                      fontSize: "0.85rem",
                      resize: "vertical",
                    }}
                  />
                </div>
              </div>

              {/* Rx Dynamic Rows */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.45rem" }}>
                  <label style={{ fontWeight: 700, fontSize: "0.88rem" }}>
                    Rx — Prescribed Medications <span style={{ fontWeight: 500, fontSize: "0.76rem", color: "#526a88" }}>(Auto-UPPERCASE · Schedule X / NDPS blocked)</span>
                  </label>
                  <button
                    type="button"
                    onClick={addMedicineRow}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                      background: "#eef8f9",
                      border: "1px solid #a8dfe4",
                      color: "#0C2454",
                      borderRadius: 8,
                      padding: "0.3rem 0.7rem",
                      fontWeight: 600,
                      fontSize: "0.78rem",
                      cursor: "pointer",
                    }}
                  >
                    <PlusCircle size={14} color="#0b848c" /> Add Medicine
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                  {medicines.map((med, idx) => {
                    const blockedMatch = blockedMedMatches[idx];
                    return (
                      <div
                        key={idx}
                        style={{
                          padding: "0.65rem 0.75rem",
                          borderRadius: 10,
                          border: blockedMatch ? "1.5px solid #dc2626" : "1px solid #dce8f2",
                          background: blockedMatch ? "#fef2f2" : "#fafdff",
                        }}
                      >
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1.5fr 0.85fr 0.9fr auto",
                            gap: "0.45rem",
                            marginBottom: "0.45rem",
                            alignItems: "center",
                          }}
                        >
                          <input
                            type="text"
                            placeholder="GENERIC MEDICINE NAME"
                            value={med.medicineName}
                            onChange={(e) => updateMedicine(idx, "medicineName", e.target.value)}
                            style={{ border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.45rem 0.65rem", fontSize: "0.82rem", fontWeight: 700 }}
                            required
                          />
                          <input
                            type="text"
                            placeholder="Strength (e.g. 650 MG)"
                            value={med.strength}
                            onChange={(e) => updateMedicine(idx, "strength", e.target.value)}
                            style={{ border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.45rem 0.65rem", fontSize: "0.82rem" }}
                          />
                          <input
                            type="text"
                            placeholder="Dosage / Freq (1-0-1)"
                            value={med.dosageFrequency}
                            onChange={(e) => updateMedicine(idx, "dosageFrequency", e.target.value)}
                            style={{ border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.45rem 0.65rem", fontSize: "0.82rem" }}
                          />
                          <button
                            type="button"
                            onClick={() => removeMedicineRow(idx)}
                            title="Remove medicine"
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 8,
                              border: "1px solid #fecaca",
                              background: "#fff5f5",
                              color: "#dc2626",
                              display: "grid",
                              placeItems: "center",
                              cursor: "pointer",
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "0.8fr 0.8fr 1.6fr", gap: "0.45rem" }}>
                          <input
                            type="text"
                            placeholder="Duration (e.g. 3 Days)"
                            value={med.duration}
                            onChange={(e) => updateMedicine(idx, "duration", e.target.value)}
                            style={{ border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.42rem 0.65rem", fontSize: "0.8rem" }}
                          />
                          <select
                            value={med.route}
                            onChange={(e) => updateMedicine(idx, "route", e.target.value)}
                            style={{ border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.42rem 0.5rem", fontSize: "0.8rem", background: "#fff" }}
                          >
                            <option value="Oral">Oral</option>
                            <option value="Topical">Topical</option>
                            <option value="Sublingual">Sublingual</option>
                            <option value="Inhaled">Inhaled</option>
                            <option value="Ophthalmic">Ophthalmic</option>
                            <option value="Nasal">Nasal</option>
                          </select>
                          <input
                            type="text"
                            placeholder="Instructions (e.g. After food)"
                            value={med.instructions}
                            onChange={(e) => updateMedicine(idx, "instructions", e.target.value)}
                            style={{ border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.42rem 0.65rem", fontSize: "0.8rem" }}
                          />
                        </div>
                        {blockedMatch && (
                          <div style={{ color: "#b91c1c", fontSize: "0.76rem", fontWeight: 700, marginTop: 4 }}>
                            Schedule X / NDPS Prohibited Substance detected ({blockedMatch.toUpperCase()}) — remove before submitting.
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Advice & Follow-Up */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontWeight: 700, fontSize: "0.85rem", marginBottom: "0.3rem" }}>
                    General Advice
                  </label>
                  <textarea
                    rows={2}
                    value={generalAdvice}
                    onChange={(e) => setGeneralAdvice(e.target.value)}
                    placeholder="Hydration, rest, dietary guidance..."
                    style={{ width: "100%", border: "1px solid #cbdbe8", borderRadius: 10, padding: "0.52rem 0.72rem", fontSize: "0.84rem" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontWeight: 700, fontSize: "0.85rem", marginBottom: "0.3rem" }}>
                    Recommended Investigations <span style={{ fontWeight: 400, color: "#64748b" }}>(Optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    value={recommendedInvestigations}
                    onChange={(e) => setRecommendedInvestigations(e.target.value)}
                    placeholder="Optional lab tests / imaging (leave blank for None)..."
                    style={{ width: "100%", border: "1px solid #cbdbe8", borderRadius: 10, padding: "0.52rem 0.72rem", fontSize: "0.84rem" }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontWeight: 700, fontSize: "0.85rem", marginBottom: "0.3rem" }}>
                  Red-Flag Warnings
                </label>
                <textarea
                  rows={2}
                  value={redFlagWarnings}
                  onChange={(e) => setRedFlagWarnings(e.target.value)}
                  style={{ width: "100%", border: "1px solid #cbdbe8", borderRadius: 10, padding: "0.52rem 0.72rem", fontSize: "0.84rem" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontWeight: 700, fontSize: "0.85rem", marginBottom: "0.3rem" }}>
                  Follow-Up Plan
                </label>
                <input
                  type="text"
                  value={followUpPlan}
                  onChange={(e) => setFollowUpPlan(e.target.value)}
                  placeholder="e.g. Review after 3 days"
                  style={{ width: "100%", border: "1px solid #cbdbe8", borderRadius: 10, padding: "0.52rem 0.75rem", fontSize: "0.86rem" }}
                />
              </div>

              <div style={{ textAlign: "center", paddingTop: "0.25rem" }}>
                <button
                  type="submit"
                  className="vb-btn-primary-rect"
                  disabled={submitting || hasBlockedDrug}
                  style={{
                    padding: "0.75rem 1.9rem",
                    fontSize: "0.95rem",
                    opacity: submitting || hasBlockedDrug ? 0.6 : 1,
                  }}
                >
                  <FilePlus2 size={17} /> {submitting ? "Generating..." : "Generate e-Prescription"}
                </button>
              </div>
            </div>
          </div>
        </form>

        {/* Right: Past E-Prescriptions */}
        <div className="vb-card" style={{ overflow: "hidden" }}>
          <div
            style={{
              padding: "0 1.2rem",
              borderBottom: "1px solid #e4eff7",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.75rem",
            }}
          >
            <div className="vb-dark-tab-header">Past E-Prescriptions</div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.45rem",
                border: "1px solid #d5e3ef",
                borderRadius: 10,
                padding: "0.38rem 0.7rem",
                margin: "0.45rem 0",
                flex: 1,
                maxWidth: 210,
              }}
            >
              <Search size={15} color="#526a88" />
              <input
                type="text"
                placeholder="Search by patient name..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  loadPrescriptions(e.target.value);
                }}
                style={{ border: "none", outline: "none", width: "100%", fontSize: "0.82rem" }}
              />
            </div>
          </div>

          <div style={{ padding: "1rem 1.2rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {prescriptions.map((rx) => (
              <div
                key={rx._id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0.8rem 0.9rem",
                  borderRadius: 12,
                  border: "1px solid #e6f0f8",
                  background: "#fafdff",
                  gap: "0.65rem",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <h4 style={{ fontSize: "1rem", marginBottom: 2 }}>{rx.patientName}</h4>
                  <div style={{ fontSize: "0.82rem", color: "#526a88" }}>
                    {rx.patientCode} &nbsp;|&nbsp; {rx.issuedDate}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                  <span className="vb-security-pill-compact" style={{ padding: "0.26rem 0.65rem", fontSize: "0.78rem" }}>
                    <CheckCircle2 size={13} /> {rx.status}
                  </span>
                  <button
                    type="button"
                    className="vb-btn-outline-rect"
                    style={{ fontSize: "0.82rem", padding: "0.38rem 0.7rem" }}
                    onClick={() => setViewedRx(rx)}
                  >
                    <Eye size={14} /> View
                  </button>
                  <button
                    type="button"
                    className="vb-btn-primary-rect"
                    style={{ fontSize: "0.82rem", padding: "0.38rem 0.75rem" }}
                    onClick={() => setPdfRx(rx)}
                  >
                    <FileText size={14} /> Show PDF
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* View Prescription Modal */}
      {viewedRx && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(12,36,84,0.4)",
            display: "grid",
            placeItems: "center",
            zIndex: 100,
          }}
          onClick={() => setViewedRx(null)}
        >
          <div
            className="vb-card"
            style={{ width: "min(480px, 92vw)", padding: "1.5rem" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <h3>Digital E-Prescription</h3>
              <span className="vb-security-pill-compact">{viewedRx.status}</span>
            </div>
            <p style={{ fontSize: "0.88rem", color: "#4e6785", marginBottom: "0.75rem" }}>
              <strong>{viewedRx.patientName}</strong> ({viewedRx.patientCode}) • Issued {viewedRx.issuedDate}
            </p>
            <p style={{ fontSize: "0.9rem", marginBottom: "0.75rem" }}>
              <strong>Diagnosis:</strong> {viewedRx.diagnosis}
            </p>
            <ul style={{ paddingLeft: "1.2rem", marginBottom: "0.85rem", fontSize: "0.9rem" }}>
              {viewedRx.medicines.map((m, i) => (
                <li key={i}>
                  <strong>{m.name}</strong> — {m.frequency} ({m.duration})
                </li>
              ))}
            </ul>
            {viewedRx.instructions && (
              <p style={{ fontSize: "0.86rem", color: "#3d5575", marginBottom: "1rem" }}>
                <strong>Instructions:</strong> {viewedRx.instructions}
              </p>
            )}
            <div style={{ display: "flex", gap: "0.65rem", justifyContent: "flex-end" }}>
              <button
                type="button"
                className="vb-btn-outline-rect"
                onClick={() => {
                  const target = viewedRx;
                  setViewedRx(null);
                  setPdfRx(target);
                }}
              >
                <FileText size={15} /> Show PDF
              </button>
              <button type="button" className="vb-btn-primary-rect" onClick={() => setViewedRx(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <PrescriptionPdfModal prescription={pdfRx} onClose={() => setPdfRx(null)} />
    </PortalLayout>
  );
}
