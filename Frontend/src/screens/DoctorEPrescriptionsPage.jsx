"use client";

// Technology: Next.js App Router, React & Digital E-Prescription Generator
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "../utils/appNavigation";
import {
  User,
  FolderOpen,
  Trash2,
  PlusCircle,
  FilePlus2,
  Search,
  CheckCircle2,
  FileText,
  AlertTriangle,
  Lock,
  Clock,
  Save,
  ArrowRight,
  RotateCcw,
  Pencil,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { PrescriptionPdfModal } from "../components/PrescriptionPdfModal";
import { PaginationControls } from "../components/PaginationControls";
import { PrescriptionListSkeleton } from "../components/Skeleton";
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

// Helper function (createEmptyMedRow) supporting DoctorEPrescriptionsPage.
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

// React UI component (DoctorEPrescriptionsPage) rendering part of DoctorEPrescriptionsPage.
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
  const [loadingRx, setLoadingRx] = useState(true);
  const [rxPage, setRxPage] = useState(1);
  const [medPage, setMedPage] = useState(1);
  const [editingDraftId, setEditingDraftId] = useState("");
  const [editingDraftRxId, setEditingDraftRxId] = useState("");
  const [editingRxStatus, setEditingRxStatus] = useState("");
  const skipNextDraftSyncRef = useRef(false);
  const [formTab, setFormTab] = useState("clinical"); // "clinical" | "medicines"
  const [search, setSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [pdfRx, setPdfRx] = useState(null);
  const [latestIssuedRx, setLatestIssuedRx] = useState(null);
  const [validationError, setValidationError] = useState("");
  const [toast, setToast] = useState("");

  // Loads issued and draft e-prescriptions filtered by search query.
  async function loadPrescriptions(q = "") {
    setLoadingRx(true);
    try {
      const res = await api.getPrescriptions(q, currentDoctorName);
      setPrescriptions(res.data || []);
    } catch {
      // ignore transient errors
    } finally {
      setLoadingRx(false);
    }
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
    if (skipNextDraftSyncRef.current) {
      skipNextDraftSyncRef.current = false;
      return;
    }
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

  // Updates a field on a specific medication row while uppercasing medicine names.
  function updateMedicine(idx, field, val) {
    setValidationError("");
    const nextVal = field === "medicineName" ? val.toUpperCase() : val;
    setMedicines((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [field]: nextVal } : m))
    );
  }

  // Appends another blank medication row to the prescription form.
  function addMedicineRow() {
    setMedicines((prev) => [...prev, createEmptyMedRow()]);
  }

  // Removes a medication row from the prescription form safely.
  function removeMedicineRow(idx) {
    if (medicines.length <= 1) {
      setMedicines([
        {
          medicineName: "",
          strength: "",
          dosageFrequency: "",
          duration: "",
          route: "Oral",
          instructions: "",
        },
      ]);
      setMedPage(1);
      return;
    }
    const nextLength = medicines.length - 1;
    setMedicines((prev) => prev.filter((_, i) => i !== idx));
    setMedPage((p) => Math.max(1, Math.min(p, nextLength)));
  }

  // Enriches prescription data with doctor metadata and opens the full-screen PDF viewer.
  function exportPrescriptionToPdf(mergedRxPayload) {
    setLatestIssuedRx(mergedRxPayload);
  }

  // Assembles clinical inputs, Schedule X check, and metadata into the API payload.
  function buildPrescriptionPayload(targetStatus = "Issued") {
    const validMeds = medicines.filter((m) => m.medicineName.trim());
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
      recommendedInvestigations: recommendedInvestigations.trim() || (targetStatus === "Draft" ? "" : "None"),
      recommendedTests: recommendedInvestigations.trim() || (targetStatus === "Draft" ? "" : "None"),
      redFlagWarnings: redFlagWarnings.trim() || DEFAULT_RED_FLAG_WARNING,
      redFlagWarning: redFlagWarnings.trim() || DEFAULT_RED_FLAG_WARNING,
      followUpPlan: followUpPlan.trim() || "Review after 3 days",
      followUpSchedule: followUpPlan.trim() || "Review after 3 days",
      instructions: generalAdvice.trim(),
    };

    return {
      ...autoFetched,
      ...doctorEntered,
      rxId: editingDraftRxId || autoFetched.prescriptionId,
      doctorRegNo: autoFetched.registrationNumber,
      doctorQualifications: autoFetched.qualifications,
      patientConsent: autoFetched.consentStatus,
      status: targetStatus,
    };
  }

  // Loads an existing draft prescription back into the editor form.
  function handleLoadPrescriptionForEdit(rx) {
    setValidationError("");
    if (rx.patientCode && rx.patientCode !== patient?.patientCode) {
      skipNextDraftSyncRef.current = true;
    }
    const matchedPatient = patients.find((p) => p.patientCode === rx.patientCode);
    if (matchedPatient) {
      setPatient(matchedPatient);
    } else {
      setPatient({
        patientCode: rx.patientCode,
        name: rx.patientName,
        age: rx.patientAge,
        gender: rx.patientGender,
        phone: rx.patientPhone,
        address: rx.patientCity,
      });
    }
    setEditingDraftId(rx._id || "");
    setEditingDraftRxId(rx.rxId || "");
    setEditingRxStatus(rx.status || "Draft");
    if (rx.consultationDateTime) {
      setSessionDateTime(rx.consultationDateTime);
    }
    setDiagnosis(rx.diagnosis || "");
    setChiefComplaints(rx.chiefComplaints || "");
    setClinicalFindings(rx.clinicalFindings || "");
    setGeneralAdvice(rx.lifestyleAdvice || rx.instructions || "");
    setRecommendedInvestigations(rx.recommendedTests === "None" ? "" : rx.recommendedTests || "");
    setRedFlagWarnings(rx.redFlagWarning || DEFAULT_RED_FLAG_WARNING);
    setFollowUpPlan(rx.followUpSchedule || "Review after 3 days");

    if (Array.isArray(rx.medicines) && rx.medicines.length > 0) {
      setMedicines(
        rx.medicines.map((m) => {
          const strength = String(m.dosage || "").trim();
          const rawName = String(m.name || "").trim();
          const strippedName =
            strength && rawName.toUpperCase().endsWith(strength.toUpperCase())
              ? rawName.slice(0, rawName.length - strength.length).trim()
              : rawName;
          return {
            medicineName: strippedName || rawName,
            strength,
            dosageFrequency: m.frequency || "1-0-1",
            duration: m.duration || "3 Days",
            route: m.route || "Oral",
            instructions: m.instructions || "After food",
          };
        })
      );
    } else {
      setMedicines([createEmptyMedRow()]);
    }
    setMedPage(1);
    setFormTab("clinical");
  }

  // Clears editor fields to start a fresh prescription draft.
  function handleResetNewDraft() {
    setEditingDraftId("");
    setEditingDraftRxId("");
    setEditingRxStatus("");
    setDiagnosis("");
    setChiefComplaints("");
    setClinicalFindings("");
    setMedicines([createEmptyMedRow()]);
    setMedPage(1);
    setFormTab("clinical");
    setValidationError("");
  }

  // Saves the current prescription inputs as an editable Draft record.
  async function handleSaveDraft() {
    setValidationError("");
    if (!patient?.patientCode) {
      setValidationError("No accepted patient selected. Accept an appointment request first.");
      return;
    }
    for (const med of medicines.filter((m) => m.medicineName.trim())) {
      const blocked = findBlockedScheduleXDrug(med.medicineName);
      if (blocked) {
        setValidationError(
          `Blocked Medicine "${blocked.toUpperCase()}": Schedule X and NDPS Act, 1985 substances cannot be saved or prescribed.`
        );
        return;
      }
    }

    const payload = buildPrescriptionPayload("Draft");
    setSubmitting(true);
    try {
      const res = editingDraftId
        ? await api.updatePrescription(editingDraftId, payload)
        : await api.createPrescription(payload);
      const saved = res.data || {};
      if (saved._id) {
        setEditingDraftId(saved._id);
        setEditingDraftRxId(saved.rxId || payload.rxId);
        setEditingRxStatus("Draft");
      }
      await loadPrescriptions(search);
      setRxPage(1);
      setToast(`Draft saved for ${patient.name} — click Continue anytime to finish & issue.`);
      setTimeout(() => setToast(""), 6000);
    } catch (err) {
      setValidationError(err.message || "Unable to save draft.");
    } finally {
      setSubmitting(false);
    }
  }

  // Validates diagnosis and Schedule X safety, issues the E-Prescription, and syncs EHR.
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
      setFormTab("clinical");
      setValidationError("Main Diagnosis is required before generating an e-prescription.");
      return;
    }

    const validMeds = medicines.filter((m) => m.medicineName.trim());
    if (validMeds.length === 0) {
      setFormTab("medicines");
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

    const isEditingIssued = Boolean(editingDraftId) && editingRxStatus === "Issued";
    const mergedPayload = buildPrescriptionPayload("Issued");

    setSubmitting(true);
    try {
      const res = editingDraftId
        ? await api.updatePrescription(editingDraftId, mergedPayload)
        : await api.createPrescription(mergedPayload);
      const created = {
        ...mergedPayload,
        ...(res.data || {}),
      };
      handleResetNewDraft();
      await loadPrescriptions(search);
      exportPrescriptionToPdf(created);
      setSessionRxId(generateUniqueRxId());
      setSessionDateTime(formatConsultationTimestamp());
      setToast(
        isEditingIssued
          ? `E-Prescription ${created.rxId || autoFetched.prescriptionId} updated & EHR synced for ${patient.name}!`
          : `E-Prescription ${created.rxId || autoFetched.prescriptionId} issued for ${patient.name}!`
      );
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
            Quick, clear digital prescriptions synced with patient records
          </p>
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
        {/* Left: Generate E-Prescription (2-Step Non-Scrolling Builder) */}
        <form onSubmit={handleGenerate} className="vb-card" style={{ overflow: "hidden", display: "flex", flexDirection: "column", minHeight: 0 }}>
          <div style={{ padding: "0 1.15rem", borderBottom: "1px solid #e4eff7", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0, gap: "0.5rem" }}>
            <div style={{ display: "flex", gap: "0.35rem" }}>
              {[
                { id: "clinical", label: "1. Patient & Diagnosis" },
                { id: "medicines", label: `2. Medicines (${medicines.length}) & Advice` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFormTab(t.id)}
                  style={{
                    border: "none",
                    borderBottom: formTab === t.id ? "2.5px solid #0a8d86" : "2.5px solid transparent",
                    background: "transparent",
                    padding: "0.68rem 0.55rem",
                    fontSize: "0.84rem",
                    fontWeight: 700,
                    color: formTab === t.id ? "#0C2454" : "#526a88",
                    cursor: "pointer",
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              {editingDraftId && (
                <button
                  type="button"
                  onClick={handleResetNewDraft}
                  title="Cancel editing and start a new prescription"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    border: editingRxStatus === "Issued" ? "1px solid #bae6fd" : "1px solid #fde68a",
                    background: editingRxStatus === "Issued" ? "#e0f2fe" : "#fef3c7",
                    color: editingRxStatus === "Issued" ? "#0369a1" : "#92400e",
                    borderRadius: 8,
                    padding: "0.26rem 0.55rem",
                    fontSize: "0.74rem",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {editingRxStatus === "Issued" ? "Editing Issued" : "Draft"} <RotateCcw size={12} />
                </button>
              )}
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
          </div>

          <div style={{ padding: "0.95rem 1.15rem", flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            {formTab === "clinical" ? (
            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            {/* 1. Compact Read-Only Auto-Fetched Metadata Header */}
            <div
              style={{
                background: "#f2fbfa",
                border: "1px solid #b6e3df",
                borderRadius: 12,
                padding: "0.75rem 0.95rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.55rem", flexWrap: "wrap", gap: "0.4rem" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "0.78rem", fontWeight: 700, color: "#0a7d77", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                  <Lock size={13} /> Doctor &amp; Patient Details (Auto-Filled)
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
                  <strong>Doctor:</strong> {autoFetched.doctorName} ({autoFetched.qualifications})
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
            <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem", flex: 1, minHeight: 0 }}>
              <div>
                <label style={{ display: "block", fontWeight: 700, fontSize: "0.88rem", marginBottom: "0.3rem" }}>
                  Main Diagnosis <span style={{ color: "#dc2626" }}>*</span>{" "}
                  <span style={{ fontWeight: 500, fontSize: "0.75rem", color: "#0b848c" }}>
                    (Synced with Consultations)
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
                  placeholder="Enter main diagnosis (e.g. Viral Fever, Mild Hypertension)..."
                  style={{
                    width: "100%",
                    border: "1px solid #cbdbe8",
                    borderRadius: 10,
                    padding: "0.58rem 0.85rem",
                    fontSize: "0.9rem",
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontWeight: 700, fontSize: "0.86rem", marginBottom: "0.3rem" }}>
                    Symptoms &amp; History
                  </label>
                  <textarea
                    rows={3}
                    value={chiefComplaints}
                    onChange={(e) => setChiefComplaints(e.target.value)}
                    placeholder="Presenting symptoms, onset, duration, and relevant history..."
                    style={{
                      width: "100%",
                      border: "1px solid #cbdbe8",
                      borderRadius: 10,
                      padding: "0.55rem 0.75rem",
                      fontSize: "0.85rem",
                      resize: "none",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontWeight: 700, fontSize: "0.86rem", marginBottom: "0.3rem" }}>
                    Examination Notes
                  </label>
                  <textarea
                    rows={3}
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
                      resize: "none",
                    }}
                  />
                </div>
              </div>

              <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "0.35rem", gap: "0.6rem" }}>
                {editingRxStatus === "Issued" ? (
                  <button
                    type="button"
                    disabled={submitting}
                    className="vb-btn-outline-rect"
                    onClick={handleResetNewDraft}
                  >
                    <RotateCcw size={15} color="#0b848c" /> Cancel Edit
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting || hasBlockedDrug}
                    className="vb-btn-outline-rect"
                    onClick={handleSaveDraft}
                  >
                    <Save size={15} color="#0b848c" /> {submitting ? "Saving..." : editingDraftId ? "Update Draft" : "Save as Draft"}
                  </button>
                )}
                <button
                  type="button"
                  className="vb-btn-primary-rect"
                  onClick={() => setFormTab("medicines")}
                >
                  Next: Medicines &amp; Advice →
                </button>
              </div>
            </div>
            </div>
            ) : (
            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: "0.65rem" }}>
              {/* Rx Dynamic Rows (Compact 2-at-a-time view) */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.45rem", gap: "0.5rem" }}>
                  <label style={{ fontWeight: 700, fontSize: "0.86rem" }}>
                    Medicines <span style={{ fontWeight: 500, fontSize: "0.74rem", color: "#526a88" }}>({medicines.length} added)</span>
                  </label>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    {medicines.length > 1 && (
                      <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "0.75rem", color: "#3d5575", fontWeight: 600 }}>
                        <button
                          type="button"
                          disabled={medPage <= 1}
                          onClick={() => setMedPage((p) => Math.max(1, p - 1))}
                          style={{ border: "1px solid #cbdbe8", background: "#fff", borderRadius: 6, padding: "0.18rem 0.45rem", cursor: medPage <= 1 ? "not-allowed" : "pointer" }}
                        >
                          Prev
                        </button>
                        <span>Med {Math.min(medPage, medicines.length)}/{medicines.length}</span>
                        <button
                          type="button"
                          disabled={medPage >= medicines.length}
                          onClick={() => setMedPage((p) => Math.min(medicines.length, p + 1))}
                          style={{ border: "1px solid #cbdbe8", background: "#fff", borderRadius: 6, padding: "0.18rem 0.45rem", cursor: medPage >= medicines.length ? "not-allowed" : "pointer" }}
                        >
                          Next
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        addMedicineRow();
                        setMedPage(medicines.length + 1);
                      }}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        background: "#eef8f9",
                        border: "1px solid #a8dfe4",
                        color: "#0C2454",
                        borderRadius: 8,
                        padding: "0.28rem 0.65rem",
                        fontWeight: 600,
                        fontSize: "0.76rem",
                        cursor: "pointer",
                      }}
                    >
                      <PlusCircle size={13} color="#0b848c" /> Add Medicine
                    </button>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                  {(() => {
                    const idx = Math.min(medPage, medicines.length) - 1;
                    const med = medicines[idx];
                    if (!med) return null;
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
                            gridTemplateColumns: "minmax(0, 1.45fr) minmax(0, 0.8fr) minmax(0, 0.95fr) 34px",
                            gap: "0.45rem",
                            marginBottom: "0.45rem",
                            alignItems: "center",
                          }}
                        >
                          <input
                            type="text"
                            placeholder="Medicine Name (e.g. PARACETAMOL)"
                            value={med.medicineName}
                            onChange={(e) => updateMedicine(idx, "medicineName", e.target.value)}
                            style={{ width: "100%", minWidth: 0, border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.45rem 0.65rem", fontSize: "0.82rem", fontWeight: 700 }}
                          />
                          <input
                            type="text"
                            placeholder="Strength (e.g. 650 MG)"
                            value={med.strength}
                            onChange={(e) => updateMedicine(idx, "strength", e.target.value)}
                            style={{ width: "100%", minWidth: 0, border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.45rem 0.65rem", fontSize: "0.82rem" }}
                          />
                          <input
                            type="text"
                            placeholder="Dosage / Freq (1-0-1)"
                            value={med.dosageFrequency}
                            onChange={(e) => updateMedicine(idx, "dosageFrequency", e.target.value)}
                            style={{ width: "100%", minWidth: 0, border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.45rem 0.65rem", fontSize: "0.82rem" }}
                          />
                          <button
                            type="button"
                            onClick={() => removeMedicineRow(idx)}
                            title={medicines.length > 1 ? "Remove medicine" : "Clear medicine fields"}
                            aria-label={medicines.length > 1 ? "Remove medicine" : "Clear medicine fields"}
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: 8,
                              border: "1px solid #fecaca",
                              background: "#fff5f5",
                              color: "#dc2626",
                              display: "grid",
                              placeItems: "center",
                              cursor: "pointer",
                              flexShrink: 0,
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 0.8fr) minmax(0, 0.8fr) minmax(0, 1.6fr)", gap: "0.45rem" }}>
                          <input
                            type="text"
                            placeholder="Duration (e.g. 3 Days)"
                            value={med.duration}
                            onChange={(e) => updateMedicine(idx, "duration", e.target.value)}
                            style={{ width: "100%", minWidth: 0, border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.42rem 0.65rem", fontSize: "0.8rem" }}
                          />
                          <select
                            value={med.route}
                            onChange={(e) => updateMedicine(idx, "route", e.target.value)}
                            style={{ width: "100%", minWidth: 0, border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.42rem 0.5rem", fontSize: "0.8rem", background: "#fff" }}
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
                            style={{ width: "100%", minWidth: 0, border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.42rem 0.65rem", fontSize: "0.8rem" }}
                          />
                        </div>
                        {blockedMatch && (
                          <div style={{ color: "#b91c1c", fontSize: "0.76rem", fontWeight: 700, marginTop: 4 }}>
                            Schedule X / NDPS Prohibited Substance detected ({blockedMatch.toUpperCase()}) — remove before submitting.
                          </div>
                        )}
                      </div>
                    );
                  })()}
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
                    Lab Tests / Scans <span style={{ fontWeight: 400, color: "#64748b" }}>(Optional)</span>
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
                  Emergency Warning Signs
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

              <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "0.25rem", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  onClick={() => setFormTab("clinical")}
                >
                  ← Back
                </button>
                <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                  {editingRxStatus === "Issued" ? (
                    <>
                      <button
                        type="button"
                        disabled={submitting}
                        className="vb-btn-outline-rect"
                        onClick={handleResetNewDraft}
                      >
                        <RotateCcw size={15} color="#0b848c" /> Cancel Edit
                      </button>
                      <button
                        type="submit"
                        className="vb-btn-primary-rect"
                        disabled={submitting || hasBlockedDrug}
                        style={{
                          padding: "0.62rem 1.35rem",
                          fontSize: "0.9rem",
                          opacity: submitting || hasBlockedDrug ? 0.6 : 1,
                        }}
                      >
                        <CheckCircle2 size={16} /> {submitting ? "Saving..." : "Save Changes"}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={submitting || hasBlockedDrug}
                        className="vb-btn-outline-rect"
                        onClick={handleSaveDraft}
                      >
                        <Save size={15} color="#0b848c" /> {submitting ? "Saving..." : editingDraftId ? "Update Draft" : "Save as Draft"}
                      </button>
                      <button
                        type="submit"
                        className="vb-btn-primary-rect"
                        disabled={submitting || hasBlockedDrug}
                        style={{
                          padding: "0.62rem 1.35rem",
                          fontSize: "0.9rem",
                          opacity: submitting || hasBlockedDrug ? 0.6 : 1,
                        }}
                      >
                        <FilePlus2 size={16} /> {submitting ? "Generating..." : "Generate e-Prescription"}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
            )}
          </div>
        </form>

        {/* Right: Past E-Prescriptions (Paginated) */}
        {(() => {
          const RX_PAGE_SIZE = 4;
          const totalRxPages = Math.max(1, Math.ceil(prescriptions.length / RX_PAGE_SIZE));
          const safeRxPage = Math.min(rxPage, totalRxPages);
          const pagedPrescriptions = prescriptions.slice(
            (safeRxPage - 1) * RX_PAGE_SIZE,
            safeRxPage * RX_PAGE_SIZE
          );
          return (
        <div className="vb-card" style={{ overflow: "hidden", display: "flex", flexDirection: "column", minHeight: 0 }}>
          <div
            style={{
              padding: "0 1.2rem",
              borderBottom: "1px solid #e4eff7",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.75rem",
              flexShrink: 0,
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
                  setRxPage(1);
                  loadPrescriptions(e.target.value);
                }}
                style={{ border: "none", outline: "none", width: "100%", fontSize: "0.82rem" }}
              />
            </div>
          </div>

          <div style={{ padding: "0.85rem 1.1rem", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
            <div style={{ flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column", gap: "0.52rem" }}>
            {loadingRx && prescriptions.length === 0 ? (
              <PrescriptionListSkeleton count={4} />
            ) : (
            pagedPrescriptions.map((rx) => {
              const isDraft = rx.status === "Draft";
              const isEditingThis = editingDraftId === rx._id;
              return (
              <div
                key={rx._id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  padding: "0.62rem 0.85rem",
                  borderRadius: 12,
                  border: isEditingThis
                    ? "1.5px solid #0b848c"
                    : isDraft
                    ? "1px solid #fde68a"
                    : "1px solid #e6f0f8",
                  background: isEditingThis ? "#f0fdfa" : isDraft ? "#fffdf5" : "#fafdff",
                  gap: "0.45rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
                  <h4
                    style={{
                      fontSize: "0.94rem",
                      margin: 0,
                      minWidth: 0,
                      flex: 1,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {rx.patientName}
                  </h4>
                  {isDraft ? (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        background: "#fef3c7",
                        border: "1px solid #fde68a",
                        color: "#b45309",
                        borderRadius: 9999,
                        padding: "0.18rem 0.56rem",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      <Clock size={11} /> Draft
                    </span>
                  ) : (
                    <span
                      className="vb-security-pill-compact"
                      style={{ padding: "0.18rem 0.56rem", fontSize: "0.72rem", flexShrink: 0 }}
                    >
                      <CheckCircle2 size={11} /> {rx.status}
                    </span>
                  )}
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
                  <div
                    style={{
                      fontSize: "0.77rem",
                      color: "#526a88",
                      minWidth: 0,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {rx.patientCode} &nbsp;|&nbsp; {rx.issuedDate}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", flexShrink: 0 }}>
                    {isDraft ? (
                      <button
                        type="button"
                        className="vb-btn-primary-rect"
                        style={{ fontSize: "0.75rem", padding: "0.26rem 0.62rem" }}
                        onClick={() => handleLoadPrescriptionForEdit(rx)}
                      >
                        Continue <ArrowRight size={12} />
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="vb-btn-outline-rect"
                          style={{ fontSize: "0.75rem", padding: "0.26rem 0.55rem" }}
                          onClick={() => handleLoadPrescriptionForEdit(rx)}
                          title="Edit prescription"
                        >
                          <Pencil size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          className="vb-btn-primary-rect"
                          style={{ fontSize: "0.75rem", padding: "0.26rem 0.6rem" }}
                          onClick={() => setPdfRx(rx)}
                        >
                          <FileText size={12} /> Show PDF
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
              );
            })
            )}
            </div>
            <PaginationControls
              page={safeRxPage}
              totalPages={totalRxPages}
              totalItems={prescriptions.length}
              pageSize={RX_PAGE_SIZE}
              itemLabel="prescriptions"
              onPageChange={setRxPage}
            />
          </div>
        </div>
          );
        })()}
      </div>

      <PrescriptionPdfModal prescription={pdfRx} onClose={() => setPdfRx(null)} />
    </PortalLayout>
  );
}
