"use client";

// Technology: Next.js App Router, React & Doctor Queue/EHR Dashboard
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "../utils/appNavigation";
import {
  Video,
  MessageSquare,
  Search,
  CheckCircle2,
  XCircle,
  FilePlus2,
  ClipboardList,
  Plus,
  X,
  Building2,
  MapPin,
  Clock,
  Hash,
  Calendar,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { AppointmentRequestsCard } from "../components/AppointmentRequestsCard";
import { EhrEntryModal } from "../components/EhrEntryModal";
import { DoubleConfirmModal } from "../components/DoubleConfirmModal";
import { UnifiedEhrTimeline } from "../components/UnifiedEhrTimeline";
import { ConsultationsDashboardSkeleton } from "../components/Skeleton";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { getActiveDoctorName, isOwnEhrEntry } from "../utils/doctorUtils";
import { getConsultationDraft, updateConsultationDraft } from "../utils/consultationDraft";

const PAGE_SIZE = 4;

// Converts date labels into numeric timestamps for sorting consultations.
function parseSortTimestamp(dateLabel = "") {
  const cleaned = String(dateLabel).replace(/^Today,\s*/i, "").trim();
  const parsed = new Date(cleaned);
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
}

// Renders an SVG donut chart showing Video vs Chat consultation percentage split.
function TypeDonut({ videoPct, chatPct }) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const videoDash = (videoPct / 100) * circumference;
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" style={{ flexShrink: 0 }} aria-label="Consultation type split">
      <circle
        cx="28"
        cy="28"
        r={radius}
        fill="none"
        stroke="#e08b3c"
        strokeWidth="9"
      />
      <circle
        cx="28"
        cy="28"
        r={radius}
        fill="none"
        stroke="#1d6fb8"
        strokeWidth="9"
        strokeDasharray={`${videoDash} ${circumference}`}
        transform="rotate(-90 28 28)"
      />
    </svg>
  );
}

// React UI component (DoctorConsultationsPage) rendering part of DoctorConsultationsPage.
export function DoctorConsultationsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentDoctorName = getActiveDoctorName(user);

  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [activeFilterTab, setActiveFilterTab] = useState("all"); // "all" | "upcoming" | "completed" | "pending"
  const [typeFilter, setTypeFilter] = useState("all"); // "all" | "video" | "chat"
  const [dateFilter, setDateFilter] = useState("all"); // "all" | "today" | "past"
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Selected patient for EHR detail modal & clinical CRUD
  const [ehrModalRecord, setEhrModalRecord] = useState(null);
  const [visitTitle, setVisitTitle] = useState("");
  const [visitSummary, setVisitSummary] = useState("");
  const [ehrSavedMsg, setEhrSavedMsg] = useState("");
  const [ehrErrorMsg, setEhrErrorMsg] = useState("");
  const [modalState, setModalState] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [decisionTarget, setDecisionTarget] = useState(null);
  const [clinicDetailRow, setClinicDetailRow] = useState(null);
  const [ehrBusy, setEhrBusy] = useState(false);
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [dismissedCancelledIds, setDismissedCancelledIds] = useState([]);

  const cancelledStorageKey = `vb_dismissed_cancelled_${currentDoctorName
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")}`;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(cancelledStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setDismissedCancelledIds(Array.isArray(parsed) ? parsed : []);
    } catch {
      setDismissedCancelledIds([]);
    }
  }, [cancelledStorageKey]);

  // Dismisses one or more patient cancellation alert rows and persists across reloads.
  function dismissCancelledNotice(ids = []) {
    if (!Array.isArray(ids) || ids.length === 0) return;
    setDismissedCancelledIds((prev) => {
      const merged = Array.from(new Set([...prev, ...ids]));
      try {
        localStorage.setItem(cancelledStorageKey, JSON.stringify(merged));
      } catch {
        // Ignore storage quota errors
      }
      return merged;
    });
  }

  // Loads doctor consultations and authorized patient EHR records in parallel.
  async function loadDashboardData(focusPatientCode = "") {
    setLoadingDashboard(true);
    try {
      const [recRes, apptRes] = await Promise.all([
        api.getRecords("", currentDoctorName),
        api.getAppointments({ doctorName: currentDoctorName }),
      ]);
      const recList = recRes.data || [];
      const apptList = apptRes.data || [];
      setPatients(recList);
      setAppointments(apptList);

      if (ehrModalRecord?.patientCode || focusPatientCode) {
        const targetCode = focusPatientCode || ehrModalRecord?.patientCode;
        const found = recList.find((p) => p.patientCode === targetCode);
        if (found) setEhrModalRecord(found);
      }
    } catch {
      setPatients([]);
      setAppointments([]);
    } finally {
      setLoadingDashboard(false);
    }
  }

  useEffect(() => {
    loadDashboardData();
  }, [currentDoctorName]);

  useEffect(() => {
    if (!ehrModalRecord?.patientCode) return;
    const draft = getConsultationDraft(ehrModalRecord.patientCode);
    setVisitTitle(draft.diagnosis || "");
    setVisitSummary(draft.clinicalNotes || "");
  }, [ehrModalRecord?.patientCode]);

  // Combine live Appointments + authorized patient medicalHistory entries owned by this doctor
  const consultationRows = useMemo(() => {
    const patientMap = new Map(patients.map((p) => [p.patientCode, p]));
    const seenKeys = new Set();

    const rows = appointments.map((a) => {
      const code = a.patientCode || "P00128";
      const rec = patientMap.get(code);
      const modeLower = (a.mode || "").toLowerCase();
      const isPhysical = modeLower.includes("physical") || modeLower.includes("person");
      const isChat = modeLower.includes("chat");
      const statusNorm =
        a.status === "Confirmed"
          ? "Upcoming"
          : a.status === "Pending"
          ? "Pending"
          : a.status === "Rejected"
          ? "Declined"
          : a.status || "Completed";

      const key = `${code}_${String(a.dateLabel || "").replace(/^Today,\s*/i, "")}`.toLowerCase();
      seenKeys.add(key);

      const latestVisit = (rec?.medicalHistory || []).find((h) =>
        isOwnEhrEntry(h, currentDoctorName)
      );

      return {
        id: a._id,
        source: "appointment",
        rawAppointment: a,
        patientCode: code,
        patientName: a.patientName || rec?.name || "Patient",
        patientRecord: rec || null,
        dateTimeLabel: `${a.dateLabel || "Today"}, ${a.timeSlot || ""}`.replace(/,\s*$/, ""),
        sortTs:
          statusNorm === "Pending" || statusNorm === "Upcoming"
            ? Date.now() + 10000000 - (a.queuePosition || 1)
            : parseSortTimestamp(a.dateLabel),
        type: isPhysical ? "physical" : isChat ? "chat" : "video",
        typeLabel: isPhysical ? "Physical Visit" : isChat ? "Chat" : "Video Call",
        appointmentNumber: a.appointmentNumber || null,
        queuePosition: a.queuePosition || null,
        isWaitlisted: Boolean(a.isWaitlisted),
        estimatedReachTime: a.estimatedReachTime || "",
        paymentStatus: a.paymentStatus || (a.status === "Confirmed" ? "Accepted" : "Paid"),
        paymentAmount: a.paymentAmount || 500,
        refundAmount: a.refundAmount || 0,
        cancelledBy: a.cancelledBy || "",
        cancellationMessage: a.cancellationMessage || "",
        rescheduledReason: a.rescheduledReason || "",
        rescheduledNotice: a.rescheduledNotice || "",
        clinicName: a.clinicName || "",
        clinicAddress: a.clinicAddress || "",
        reason: latestVisit?.title || a.doctorSpecialty || "General Checkup",
        status: statusNorm,
      };
    });

    for (const p of patients) {
      for (const h of p.medicalHistory || []) {
        if (!isOwnEhrEntry(h, currentDoctorName)) continue;
        const key = `${p.patientCode}_${h.date || ""}`.toLowerCase();
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);

        const isFollowUp = (h.title || "").toLowerCase().includes("follow") || (h.title || "").toLowerCase().includes("review");
        rows.push({
          id: `${p.patientCode}_${h._id || h.title}`,
          source: "ehr",
          patientCode: p.patientCode,
          patientName: p.name,
          patientRecord: p,
          dateTimeLabel: `${h.date || "Recent"}, 10:30 AM`,
          sortTs: parseSortTimestamp(h.date),
          type: isFollowUp ? "chat" : "video",
          typeLabel: isFollowUp ? "Chat" : "Video Call",
          reason: h.title || "Clinical Consultation",
          status: "Completed",
        });
      }
    }

    return rows.sort((a, b) => b.sortTs - a.sortTs);
  }, [appointments, patients, currentDoctorName]);

  // Live KPI metrics
  const upcomingRows = consultationRows.filter((r) => r.status === "Upcoming");
  const pendingRows = consultationRows.filter((r) => r.status === "Pending");
  const completedRows = consultationRows.filter((r) => r.status === "Completed");
  const patientCancelledRows = consultationRows.filter(
    (r) => r.status === "Cancelled" && (r.cancelledBy === "patient" || !r.cancelledBy)
  );
  const visibleCancelledRows = patientCancelledRows.filter(
    (c) => !dismissedCancelledIds.includes(c.id)
  );
  const patientRescheduledRows = consultationRows.filter(
    (r) => (r.rescheduledReason || r.rescheduledNotice) && r.status !== "Cancelled"
  );
  const nextSession = upcomingRows[0] || pendingRows[0] || null;

  const videoCount = consultationRows.filter((r) => r.type === "video").length;
  const chatCount = consultationRows.filter((r) => r.type === "chat").length;
  const splitDenom = videoCount + chatCount;
  const videoPct = splitDenom ? Math.round((videoCount / splitDenom) * 100) : 65;
  const chatPct = splitDenom ? 100 - videoPct : 35;

  // Apply tabs + filters + search
  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return consultationRows.filter((row) => {
      if (activeFilterTab === "upcoming" && row.status !== "Upcoming" && row.status !== "Pending") {
        return false;
      }
      if (activeFilterTab === "completed" && row.status !== "Completed") {
        return false;
      }
      if (activeFilterTab === "pending" && row.status !== "Pending") {
        return false;
      }
      if (typeFilter !== "all" && row.type !== typeFilter) {
        return false;
      }
      if (dateFilter === "upcoming" && row.status === "Completed") {
        return false;
      }
      if (dateFilter === "past" && row.status !== "Completed") {
        return false;
      }
      if (q) {
        const hay = `${row.patientName} ${row.patientCode} ${row.reason} ${row.typeLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [consultationRows, activeFilterTab, typeFilter, dateFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pagedRows = filteredRows.slice(pageStart, pageStart + PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [activeFilterTab, typeFilter, dateFilter, search]);

  // Displays a temporary EHR save confirmation message.
  function flashSaved(msg) {
    setEhrErrorMsg("");
    setEhrSavedMsg(msg);
    setTimeout(() => setEhrSavedMsg(""), 3500);
  }

  // Logs a new clinical consultation diagnosis directly into the patient's EHR.
  async function handleAddEhrNote(e) {
    e.preventDefault();
    if (!ehrModalRecord?.patientCode || !visitTitle.trim()) return;
    try {
      const res = await api.addDoctorEhrEntry(ehrModalRecord.patientCode, {
        title: visitTitle,
        summary: visitSummary,
        doctorName: currentDoctorName,
      });
      setEhrModalRecord(res.data);
      setPatients((prev) => prev.map((p) => (p.patientCode === res.data.patientCode ? res.data : p)));
      setVisitTitle("");
      setVisitSummary("");
      flashSaved(`Added consultation to ${res.data.name}'s EHR!`);
    } catch (err) {
      setEhrErrorMsg(err.message || "Could not update EHR.");
    }
  }

  // Creates or updates a medical history, prescription, or allergy entry in EHR.
  async function handleModalSave(payload) {
    if (!ehrModalRecord?.patientCode || !modalState) return;
    setEhrBusy(true);
    try {
      let res;
      if (modalState.mode === "edit") {
        res = await api.updateDoctorEhrEntry(
          ehrModalRecord.patientCode,
          modalState.section,
          modalState.entry._id,
          { ...payload, doctorName: currentDoctorName }
        );
      } else {
        const body = { doctorName: currentDoctorName };
        if (modalState.section === "medicalHistory") {
          body.title = payload.title;
          body.summary = payload.summary;
        } else if (modalState.section === "prescriptions") {
          body.prescription = payload;
        } else if (modalState.section === "allergies") {
          body.allergy = payload;
        }
        res = await api.addDoctorEhrEntry(ehrModalRecord.patientCode, body);
      }
      setEhrModalRecord(res.data);
      setPatients((prev) => prev.map((p) => (p.patientCode === res.data.patientCode ? res.data : p)));
      setModalState(null);
      flashSaved(modalState.mode === "edit" ? "EHR entry updated." : "EHR entry added.");
    } catch (err) {
      setEhrErrorMsg(err.message || "Operation not permitted.");
    } finally {
      setEhrBusy(false);
    }
  }

  // Deletes the selected doctor-owned EHR entry after double confirmation.
  async function handleConfirmDelete() {
    if (!ehrModalRecord?.patientCode || !deleteTarget) return;
    setEhrBusy(true);
    try {
      const res = await api.deleteDoctorEhrEntry(
        ehrModalRecord.patientCode,
        deleteTarget.section,
        deleteTarget.entry._id,
        currentDoctorName
      );
      setEhrModalRecord(res.data);
      setPatients((prev) => prev.map((p) => (p.patientCode === res.data.patientCode ? res.data : p)));
      setDeleteTarget(null);
      flashSaved("Your EHR entry was deleted.");
    } catch (err) {
      setEhrErrorMsg(err.message || "Delete not permitted.");
      setDeleteTarget(null);
    } finally {
      setEhrBusy(false);
    }
  }

  // Prompts two-step confirmation before accepting or rejecting a booking request.
  function promptAppointmentDecision(appt, status) {
    const isAccept = status === "Confirmed";
    setDecisionTarget({
      appt,
      status,
      tone: isAccept ? "primary" : "danger",
      title: isAccept ? "Accept Appointment Request?" : "Reject Appointment Request?",
      message: isAccept
        ? `Confirm accepting request from ${appt.patientName} (${appt.patientCode || "P00128"}) for ${appt.dateLabel} · ${appt.timeSlot}?`
        : `Confirm rejecting request from ${appt.patientName} (${appt.patientCode || "P00128"})?`,
      finalMessage: isAccept
        ? `Final confirmation: Accepting unlocks read access to ${appt.patientName}'s previous EHR and permission to manage your EHR entries.`
        : `Final confirmation: Declining notifies ${appt.patientName} and keeps their EHR inaccessible to you.`,
      stepOneLabel: isAccept ? "Accept" : "Reject",
      finalLabel: isAccept ? "Yes, Accept & Unlock EHR" : "Yes, Reject Request",
    });
  }

  // Sends the confirmed appointment acceptance or rejection decision to the backend.
  async function handleConfirmAppointmentDecision() {
    if (!decisionTarget) return;
    setEhrBusy(true);
    try {
      await api.updateAppointment(decisionTarget.appt._id, {
        status: decisionTarget.status,
        doctorName: currentDoctorName,
      });
      await loadDashboardData(decisionTarget.appt.patientCode || "");
      setDecisionTarget(null);
    } finally {
      setEhrBusy(false);
    }
  }

  // Opens the authorized patient's Electronic Health Record modal timeline.
  function openPatientEhr(row) {
    if (row.patientRecord) {
      setEhrModalRecord(row.patientRecord);
      return;
    }
    api
      .getRecordByCode(row.patientCode, currentDoctorName)
      .then((res) => {
        if (res.data) setEhrModalRecord(res.data);
      })
      .catch(() => {});
  }

  // Opens Clinic Details modal for physical visits or launches Telemedicine for video/chat.
  function openTelemedicineForRow(row) {
    if (row.type === "physical") {
      setClinicDetailRow(row);
      return;
    }
    const patientObj = row.patientRecord || {
      patientCode: row.patientCode,
      name: row.patientName,
    };
    navigate("/doctor/telemedicine", {
      state: { patient: patientObj, preferredMode: row.type, appointmentId: row.id },
    });
  }

  // Marks an in-person physical clinic appointment as Completed.
  async function handleCompletePhysicalVisit(row) {
    if (!row?.id) return;
    setEhrBusy(true);
    try {
      await api.updateAppointment(row.id, {
        status: "Completed",
        doctorName: currentDoctorName,
      });
      await loadDashboardData(row.patientCode || "");
      setClinicDetailRow(null);
    } finally {
      setEhrBusy(false);
    }
  }

  // Renders the consultation modality pill used across desktop table rows and mobile cards.
  function renderTypeBadge(row) {
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 5,
          background: row.type === "physical" ? "#e0f2fe" : "#eef4f8",
          border: "1px solid #d5e2ec",
          borderRadius: 9999,
          padding: "0.22rem 0.7rem",
          fontSize: "0.78rem",
          fontWeight: 600,
          color: row.type === "physical" ? "#0369a1" : "#0C2454",
          whiteSpace: "nowrap",
        }}
      >
        {row.type === "physical" ? (
          <Building2 size={13} color="#0369a1" />
        ) : row.type === "video" ? (
          <Video size={13} color="#0b848c" />
        ) : (
          <MessageSquare size={13} color="#0b848c" />
        )}
        {row.typeLabel}
      </span>
    );
  }

  // Renders status pill and payment status sub-label consistently across views.
  function renderStatusBlock(row, alignRight = false) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: alignRight ? "flex-end" : "flex-start", gap: 4 }}>
        <span
          style={{
            display: "inline-block",
            borderRadius: 9999,
            padding: "0.22rem 0.7rem",
            fontSize: "0.76rem",
            fontWeight: 700,
            whiteSpace: "nowrap",
            background:
              row.status === "Upcoming"
                ? "#dcf4f2"
                : row.status === "Pending"
                ? "#fef3c7"
                : row.status === "Declined" || row.status === "Cancelled"
                ? "#fee2e2"
                : "#eef2f6",
            color:
              row.status === "Upcoming"
                ? "#0a7d77"
                : row.status === "Pending"
                ? "#b45309"
                : row.status === "Declined" || row.status === "Cancelled"
                ? "#b91c1c"
                : "#475569",
          }}
        >
          {row.status === "Pending"
            ? "Pending Approval"
            : row.status === "Cancelled"
            ? "Cancelled by Patient"
            : row.status}
        </span>
        {row.source === "appointment" && (
          <span
            style={{
              fontSize: "0.71rem",
              fontWeight: 700,
              whiteSpace: "nowrap",
              color:
                row.paymentStatus === "Accepted"
                  ? "#166534"
                  : row.paymentStatus === "Refunded"
                  ? "#b91c1c"
                  : "#0369a1",
            }}
          >
            {row.paymentStatus === "Accepted"
              ? `Payment Accepted (₹${row.paymentAmount || 500})`
              : row.paymentStatus === "Refunded"
              ? `Refunded (₹${row.refundAmount || row.paymentAmount || 500})`
              : `Paid (₹${row.paymentAmount || 500})`}
          </span>
        )}
      </div>
    );
  }

  // Renders contextual row actions (Accept/Reject, EHR/Join Video, or View Summary).
  function renderRowActions(row, compactMobile = false) {
    const wrapStyle = compactMobile
      ? { display: "flex", gap: "0.45rem", flexWrap: "wrap", width: "100%" }
      : { display: "inline-flex", gap: "0.4rem" };

    if (row.status === "Pending" && row.rawAppointment) {
      return (
        <div style={wrapStyle}>
          <button
            type="button"
            className="vb-btn-outline-rect"
            style={{ color: "#dc2626", borderColor: "#fecaca", padding: "0.35rem 0.7rem", fontSize: "0.78rem", flex: compactMobile ? 1 : undefined }}
            onClick={() => promptAppointmentDecision(row.rawAppointment, "Rejected")}
          >
            <XCircle size={13} /> Reject
          </button>
          <button
            type="button"
            className="vb-btn-primary-rect"
            style={{ padding: "0.35rem 0.75rem", fontSize: "0.78rem", flex: compactMobile ? 1 : undefined }}
            onClick={() => promptAppointmentDecision(row.rawAppointment, "Confirmed")}
          >
            <CheckCircle2 size={13} /> Accept
          </button>
        </div>
      );
    }

    if (row.status === "Upcoming") {
      return (
        <div style={wrapStyle}>
          <button
            type="button"
            className="vb-btn-outline-rect"
            style={{ padding: "0.38rem 0.7rem", fontSize: "0.78rem", flex: compactMobile ? "0 0 auto" : undefined }}
            onClick={() => openPatientEhr(row)}
          >
            EHR
          </button>
          <button
            type="button"
            className="vb-btn-primary-rect"
            style={{ padding: "0.38rem 0.9rem", fontSize: "0.8rem", flex: compactMobile ? 1 : undefined }}
            onClick={() => openTelemedicineForRow(row)}
          >
            {row.type === "physical"
              ? "Clinic Details"
              : row.type === "chat"
              ? "Open Chat"
              : "Join Video"}
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        className="vb-btn-outline-rect"
        style={{ padding: "0.38rem 0.85rem", fontSize: "0.8rem", background: "#f8fafc", width: compactMobile ? "100%" : undefined }}
        onClick={() => openPatientEhr(row)}
      >
        View Summary
      </button>
    );
  }

  return (
    <PortalLayout mode="doctor">
      {/* Header */}
      <div className="vb-page-header" style={{ alignItems: "center" }}>
        <div>
          <h1 className="vb-page-title">{currentDoctorName}</h1>
          <p className="vb-page-subtitle">Consultation Overview &amp; Schedule</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
          <button
            type="button"
            className="vb-btn-outline-rect"
            style={{ fontSize: "0.84rem", padding: "0.45rem 0.9rem" }}
            onClick={() => navigate("/doctor/telemedicine")}
          >
            <Video size={15} /> Open Video Call
          </button>
          <span className="vb-security-pill-compact">
            <span style={{ width: 9, height: 9, borderRadius: "50%", background: "#16a34a" }} />
            Online
          </span>
        </div>
      </div>

      {loadingDashboard && consultationRows.length === 0 ? (
        <ConsultationsDashboardSkeleton rowCount={4} />
      ) : (
      <>
      {/* 4 Top KPI Summary Cards */}
      <div className="vb-kpi-4col">
        <div className="vb-card" style={{ padding: "0.72rem 1rem" }}>
          <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "#334d70", marginBottom: "0.2rem" }}>
            Total Consultations Completed
          </div>
          <div style={{ fontSize: "1.55rem", fontWeight: 800, color: "#15803d", lineHeight: 1.1 }}>
            {completedRows.length}
          </div>
        </div>

        <div className="vb-card" style={{ padding: "0.72rem 1rem" }}>
          <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "#334d70", marginBottom: "0.2rem" }}>
            Upcoming Consultations
          </div>
          <div style={{ fontSize: "1.4rem", fontWeight: 800, color: "#0f5298", lineHeight: 1.15 }}>
            {upcomingRows.length + pendingRows.length} Upcoming
          </div>
          {pendingRows.length > 0 && (
            <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#b45309", marginTop: 2 }}>
              {pendingRows.length} awaiting approval
            </div>
          )}
        </div>

        <div className="vb-card" style={{ padding: "0.72rem 1rem" }}>
          <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "#334d70", marginBottom: "0.2rem" }}>
            Next Scheduled Session
          </div>
          {nextSession ? (
            <>
              <div style={{ fontSize: "0.9rem", fontWeight: 800, color: "#0C2454", lineHeight: 1.3 }}>
                {nextSession.dateTimeLabel}
              </div>
              <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "#1e3a6e" }}>
                (Patient: {nextSession.patientName})
              </div>
            </>
          ) : (
            <div style={{ fontSize: "0.85rem", color: "#64748b", fontWeight: 600 }}>
              No upcoming sessions scheduled
            </div>
          )}
        </div>

        <div className="vb-card" style={{ padding: "0.7rem 1rem" }}>
          <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "#334d70", marginBottom: "0.25rem" }}>
            Consultation Type Split
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
            <TypeDonut videoPct={videoPct} chatPct={chatPct} />
            <div style={{ fontSize: "0.8rem", color: "#0C2454", lineHeight: 1.45, fontWeight: 600 }}>
              <div>Video Call: {videoPct}%</div>
              <div>Chat: {chatPct}%</div>
            </div>
          </div>
        </div>
      </div>

      {/* Incoming Booking Requests Banner (Surfaces automatically when requests are Pending) */}
      <AppointmentRequestsCard
        doctorName={currentDoctorName}
        compactWhenEmpty
        onAccepted={(appt) => loadDashboardData(appt?.patientCode || "")}
      />

      {/* Patient Cancellations & Automatic Refunds Alert */}
      {visibleCancelledRows.length > 0 && (
        <div
          className="vb-card"
          style={{
            padding: "0.95rem 1.2rem",
            marginBottom: "1.15rem",
            background: "#fff8f1",
            border: "1px solid #fed7aa",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.55rem", gap: "0.5rem" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <button
                type="button"
                title="Dismiss cancellation notices"
                aria-label="Dismiss cancellation notices"
                onClick={() => dismissCancelledNotice(visibleCancelledRows.map((c) => c.id))}
                style={{
                  border: "none",
                  background: "transparent",
                  padding: 2,
                  borderRadius: 9999,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: "#dc2626",
                }}
              >
                <XCircle size={18} color="#dc2626" />
              </button>
              <strong style={{ color: "#9a3412", fontSize: "0.95rem" }}>
                Appointments Cancelled by Patient
              </strong>
            </div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#9a3412", background: "#ffedd5", padding: "0.18rem 0.6rem", borderRadius: 9999 }}>
                {visibleCancelledRows.length} Cancelled
              </span>
              <button
                type="button"
                title="Close cancellation alert"
                aria-label="Close cancellation alert"
                onClick={() => dismissCancelledNotice(visibleCancelledRows.map((c) => c.id))}
                style={{
                  width: 24,
                  height: 24,
                  border: "1px solid #fed7aa",
                  background: "#ffffff",
                  color: "#9a3412",
                  borderRadius: 9999,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <X size={13} />
              </button>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
            {visibleCancelledRows.slice(0, 3).map((c) => (
              <div
                key={c.id}
                style={{
                  background: "#ffffff",
                  border: "1px solid #fde6c4",
                  borderRadius: 10,
                  padding: "0.55rem 0.8rem",
                  fontSize: "0.82rem",
                  color: "#7c2d12",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.65rem",
                }}
              >
                <div>
                  <strong>{c.patientName} ({c.patientCode})</strong> cancelled their{" "}
                  <strong>{c.typeLabel}</strong> ({c.dateTimeLabel}).{" "}
                  <span style={{ color: "#b91c1c", fontWeight: 600 }}>
                    Full refund of ₹{c.refundAmount || c.paymentAmount || 500} issued to patient.
                  </span>
                  {c.cancellationMessage && c.cancellationMessage.includes("automatically assigned") && (
                    <span style={{ color: "#075b67", fontWeight: 600 }}>
                      {" "}Slot automatically reassigned to next patient in queue.
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  title="Dismiss this notice"
                  aria-label={`Dismiss cancellation notice for ${c.patientName}`}
                  onClick={() => dismissCancelledNotice([c.id])}
                  style={{
                    width: 24,
                    height: 24,
                    border: "none",
                    background: "#fff7ed",
                    color: "#9a3412",
                    borderRadius: 9999,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  <X size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Patient Reschedule Notices Alert */}
      {patientRescheduledRows.length > 0 && (
        <div
          className="vb-card"
          style={{
            padding: "0.9rem 1.2rem",
            marginBottom: "1.15rem",
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem", gap: "0.5rem" }}>
            <strong style={{ color: "#1e3a8a", fontSize: "0.94rem", display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Calendar size={17} color="#1d4ed8" /> Appointments Rescheduled by Patient
            </strong>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#1e40af", background: "#dbeafe", padding: "0.18rem 0.6rem", borderRadius: 9999 }}>
              {patientRescheduledRows.length} Updated
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            {patientRescheduledRows.slice(0, 3).map((r) => (
              <div
                key={`res-${r.id}`}
                style={{
                  background: "#ffffff",
                  border: "1px solid #dbeafe",
                  borderRadius: 10,
                  padding: "0.55rem 0.8rem",
                  fontSize: "0.82rem",
                  color: "#1e3a8a",
                }}
              >
                <strong>{r.patientName} ({r.patientCode})</strong> rescheduled {r.typeLabel} to{" "}
                <strong>{r.dateTimeLabel}</strong>
                {r.rescheduledReason ? ` — Reason: "${r.rescheduledReason}"` : "."}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Consultations Table Card */}
      <div className="vb-card" style={{ flex: "1 0 auto", display: "flex", flexDirection: "column", padding: "0.95rem 1.15rem" }}>
        <h2 style={{ fontSize: "1.12rem", fontWeight: 800, color: "#0C2454", marginBottom: "0.45rem", flexShrink: 0 }}>
          Consultations
        </h2>

        {/* Filter Tabs + Controls */}
        <div className="vb-consult-toolbar">
          <div className="vb-consult-tabs">
            {[
              { id: "all", label: `All (${consultationRows.length})` },
              { id: "upcoming", label: `Upcoming (${upcomingRows.length + pendingRows.length})` },
              ...(pendingRows.length > 0 ? [{ id: "pending", label: `Pending (${pendingRows.length})` }] : []),
              { id: "completed", label: `Completed (${completedRows.length})` },
            ].map((t) => {
              const active = activeFilterTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveFilterTab(t.id)}
                  style={{
                    border: "none",
                    borderBottom: active ? "2.5px solid #0a8d86" : "2.5px solid transparent",
                    background: "transparent",
                    padding: "0.4rem 0.75rem",
                    fontSize: "0.88rem",
                    fontWeight: active ? 700 : 500,
                    color: active ? "#0C2454" : "#526a88",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="vb-consult-controls">
            <select
              className="vb-consult-select"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by consultation type"
            >
              <option value="all">Consultation Type</option>
              <option value="video">Video Call</option>
              <option value="chat">Chat</option>
              <option value="physical">Physical Visit</option>
            </select>

            <select
              className="vb-consult-select"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by date range"
            >
              <option value="all">Date range</option>
              <option value="upcoming">Upcoming / Active</option>
              <option value="past">Past Consultations</option>
            </select>

            <div className="vb-consult-search">
              <input
                type="text"
                placeholder="Search patient..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search patient consultations"
                style={{ border: "none", outline: "none", fontSize: "0.83rem", flex: 1, minWidth: 0, background: "transparent" }}
              />
              <Search size={15} color="#526a88" style={{ flexShrink: 0 }} />
            </div>
          </div>
        </div>

        {/* Desktop & Tablet Table */}
        <div className="vb-consult-table-wrap">
          <table className="vb-consult-table">
            <thead>
              <tr style={{ textAlign: "left", color: "#0C2454", borderBottom: "1px solid #e4eff7" }}>
                <th style={{ padding: "0.65rem 0.55rem", fontWeight: 700 }}>Date &amp; Time</th>
                <th style={{ padding: "0.65rem 0.55rem", fontWeight: 700 }}>Patient Name &amp; ID</th>
                <th style={{ padding: "0.65rem 0.55rem", fontWeight: 700 }}>Consultation Type</th>
                <th style={{ padding: "0.65rem 0.55rem", fontWeight: 700 }}>Reason</th>
                <th style={{ padding: "0.65rem 0.55rem", fontWeight: 700 }}>Status</th>
                <th style={{ padding: "0.65rem 0.55rem", fontWeight: 700, textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: "1.6rem", textAlign: "center", color: "#64748b" }}>
                    No consultations match the selected filters.
                  </td>
                </tr>
              ) : (
                pagedRows.map((row) => (
                  <tr key={row.id} style={{ borderBottom: "1px solid #eef4fa" }}>
                    <td style={{ padding: "0.75rem 0.55rem", color: "#1e293b", whiteSpace: "nowrap" }}>
                      <div>{row.dateTimeLabel}</div>
                      {row.estimatedReachTime && (row.status === "Upcoming" || row.status === "Pending") && (
                        <div style={{ fontSize: "0.74rem", color: "#0b848c", fontWeight: 600 }}>
                          Reach: {row.estimatedReachTime}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "0.75rem 0.55rem", fontWeight: 600, color: "#0C2454" }}>
                      <div>{row.patientName} ({row.patientCode})</div>
                      {row.appointmentNumber && (row.status === "Upcoming" || row.status === "Pending") && (
                        <div style={{ display: "inline-flex", flexWrap: "wrap", gap: 6, marginTop: 3, fontSize: "0.72rem" }}>
                          <span style={{ background: "#075b67", color: "#fff", padding: "0.1rem 0.45rem", borderRadius: 9999, fontWeight: 700 }}>
                            Appt #{row.appointmentNumber}
                          </span>
                          <span
                            style={{
                              background: row.isWaitlisted ? "#fef3c7" : "#dcfce7",
                              color: row.isWaitlisted ? "#b45309" : "#15803d",
                              padding: "0.1rem 0.45rem",
                              borderRadius: 9999,
                              fontWeight: 700,
                            }}
                          >
                            {row.isWaitlisted ? `Queue #${row.queuePosition}` : "Queue #1"}
                          </span>
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "0.75rem 0.55rem" }}>{renderTypeBadge(row)}</td>
                    <td style={{ padding: "0.75rem 0.55rem", color: "#334155" }}>{row.reason}</td>
                    <td style={{ padding: "0.75rem 0.55rem" }}>{renderStatusBlock(row)}</td>
                    <td style={{ padding: "0.75rem 0.55rem", textAlign: "right", whiteSpace: "nowrap" }}>
                      {renderRowActions(row)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View (<768px) */}
        <div className="vb-consult-mobile-list">
          {pagedRows.length === 0 ? (
            <div style={{ padding: "1.5rem 0.75rem", textAlign: "center", color: "#64748b", fontSize: "0.86rem" }}>
              No consultations match the selected filters.
            </div>
          ) : (
            pagedRows.map((row) => (
              <div key={`mobile-${row.id}`} className="vb-consult-mobile-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.6rem" }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: "0.94rem", color: "#0C2454" }}>
                      {row.patientName} ({row.patientCode})
                    </div>
                    <div style={{ fontSize: "0.8rem", color: "#334155", marginTop: 2 }}>
                      {row.dateTimeLabel}
                    </div>
                    {row.estimatedReachTime && (row.status === "Upcoming" || row.status === "Pending") && (
                      <div style={{ fontSize: "0.74rem", color: "#0b848c", fontWeight: 600, marginTop: 1 }}>
                        Reach: {row.estimatedReachTime}
                      </div>
                    )}
                  </div>
                  {renderStatusBlock(row, true)}
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                    {renderTypeBadge(row)}
                    <span style={{ fontSize: "0.8rem", color: "#475569", fontWeight: 500 }}>
                      {row.reason}
                    </span>
                  </div>
                  {row.appointmentNumber && (row.status === "Upcoming" || row.status === "Pending") && (
                    <div style={{ display: "inline-flex", gap: 5, fontSize: "0.71rem" }}>
                      <span style={{ background: "#075b67", color: "#fff", padding: "0.1rem 0.45rem", borderRadius: 9999, fontWeight: 700 }}>
                        Appt #{row.appointmentNumber}
                      </span>
                      <span
                        style={{
                          background: row.isWaitlisted ? "#fef3c7" : "#dcfce7",
                          color: row.isWaitlisted ? "#b45309" : "#15803d",
                          padding: "0.1rem 0.45rem",
                          borderRadius: 9999,
                          fontWeight: 700,
                        }}
                      >
                        {row.isWaitlisted ? `Queue #${row.queuePosition}` : "Queue #1"}
                      </span>
                    </div>
                  )}
                </div>

                <div style={{ paddingTop: "0.25rem", borderTop: "1px solid #eef4fa" }}>
                  {renderRowActions(row, true)}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination Footer */}
        <div
          style={{
            marginTop: "auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            paddingTop: "0.75rem",
            flexWrap: "wrap",
            fontSize: "0.82rem",
            color: "#334d70",
            flexShrink: 0,
          }}
        >
          <div>
            Showing {filteredRows.length === 0 ? 0 : pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, filteredRows.length)} of{" "}
            {filteredRows.length} consultations
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="vb-btn-outline-rect"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              style={{ padding: "0.34rem 0.75rem", fontSize: "0.8rem", opacity: safePage <= 1 ? 0.5 : 1 }}
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
              <button
                key={pNum}
                type="button"
                onClick={() => setPage(pNum)}
                style={{
                  minWidth: 32,
                  height: 32,
                  borderRadius: 8,
                  border: pNum === safePage ? "none" : "1px solid #d5e3ef",
                  background: pNum === safePage ? "#0a8d86" : "#ffffff",
                  color: pNum === safePage ? "#ffffff" : "#0C2454",
                  fontWeight: 700,
                  fontSize: "0.8rem",
                  cursor: "pointer",
                }}
              >
                {pNum}
              </button>
            ))}
            <button
              type="button"
              className="vb-btn-outline-rect"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              style={{ padding: "0.34rem 0.75rem", fontSize: "0.8rem", opacity: safePage >= totalPages ? 0.5 : 1 }}
            >
              Next
            </button>
          </div>
        </div>
      </div>
      </>
      )}

      {/* Interactive Patient EHR Summary Modal (Opened on View Summary / EHR click) */}
      {ehrModalRecord && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(12,36,84,0.45)",
            display: "grid",
            placeItems: "center",
            zIndex: 105,
            padding: "1rem",
          }}
          onClick={() => setEhrModalRecord(null)}
        >
          <div
            className="vb-card"
            style={{ width: "min(760px, 96vw)", maxHeight: "90vh", overflowY: "auto", padding: "1.35rem" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "0.85rem", flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                <ClipboardList size={20} color="#0a8d86" />
                <div>
                  <h3 style={{ fontSize: "1.12rem" }}>
                    {ehrModalRecord.name} ({ehrModalRecord.patientCode}) — Patient EHR
                  </h3>
                  <div style={{ fontSize: "0.8rem", color: "#526a88" }}>
                    Age: {ehrModalRecord.age} · {ehrModalRecord.gender}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  style={{ padding: "0.35rem 0.7rem", fontSize: "0.78rem" }}
                  onClick={() => setModalState({ mode: "create", section: "medicalHistory" })}
                >
                  <Plus size={13} /> Add Visit
                </button>
                <button
                  type="button"
                  className="vb-btn-primary-rect"
                  style={{ padding: "0.35rem 0.75rem", fontSize: "0.78rem" }}
                  onClick={() =>
                    navigate("/doctor/e-prescriptions", {
                      state: {
                        patient: ehrModalRecord,
                        diagnosis: visitTitle,
                        clinicalNotes: visitSummary,
                      },
                    })
                  }
                >
                  <FilePlus2 size={14} /> Generate e-Prescription
                </button>
                <button
                  type="button"
                  onClick={() => setEhrModalRecord(null)}
                  style={{ border: "1px solid #cbdbe8", background: "#fff", borderRadius: 8, width: 32, height: 32, display: "grid", placeItems: "center", cursor: "pointer" }}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <UnifiedEhrTimeline
              record={ehrModalRecord}
              editable
              currentDoctorName={currentDoctorName}
              pageSize={2}
              onAddEntry={(section) => setModalState({ mode: "create", section })}
              onEditEntry={(section, entry) => setModalState({ mode: "edit", section, entry })}
              onDeleteEntry={(section, entry) => {
                const label =
                  section === "medicalHistory"
                    ? entry.title
                    : section === "prescriptions"
                    ? entry.medicine
                    : entry.name;
                setDeleteTarget({
                  section,
                  entry,
                  tone: "danger",
                  title: "Delete Your EHR Entry?",
                  message: `Delete "${label}" from ${ehrModalRecord.name}'s EHR?`,
                  finalMessage: "Final confirmation: This permanently deletes your EHR entry.",
                  stepOneLabel: "Delete",
                  finalLabel: "Yes, Delete Entry",
                });
              }}
            />

            <form onSubmit={handleAddEhrNote} style={{ display: "flex", flexDirection: "column", gap: "0.45rem", marginTop: "0.9rem" }}>
              <div style={{ display: "flex", gap: "0.55rem", alignItems: "center", flexWrap: "wrap" }}>
                <input
                  type="text"
                  placeholder="Add consultation diagnosis/visit..."
                  value={visitTitle}
                  onChange={(e) => {
                    const val = e.target.value;
                    setVisitTitle(val);
                    updateConsultationDraft(ehrModalRecord.patientCode, { diagnosis: val });
                  }}
                  style={{ flex: 1, minWidth: 200, border: "1px solid #d5e3ef", borderRadius: 9, padding: "0.52rem 0.75rem", fontSize: "0.84rem" }}
                  required
                />
                <button type="submit" className="vb-btn-primary-rect" style={{ padding: "0.52rem 0.95rem", fontSize: "0.82rem" }}>
                  + Log New Consultation
                </button>
              </div>
              {ehrSavedMsg && <div style={{ fontSize: "0.76rem", color: "#15803d", fontWeight: 600 }}>{ehrSavedMsg}</div>}
              {ehrErrorMsg && <div style={{ fontSize: "0.76rem", color: "#dc2626", fontWeight: 600 }}>{ehrErrorMsg}</div>}
            </form>
          </div>
        </div>
      )}

      {clinicDetailRow && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(12, 36, 84, 0.45)",
            display: "grid",
            placeItems: "center",
            zIndex: 135,
            padding: "1rem",
          }}
        >
          <div className="vb-card" style={{ maxWidth: 520, width: "100%", padding: "1.35rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", marginBottom: "0.95rem" }}>
              <div>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    background: "#e0f2fe",
                    color: "#0369a1",
                    padding: "0.2rem 0.65rem",
                    borderRadius: 9999,
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    marginBottom: "0.4rem",
                  }}
                >
                  <Building2 size={13} /> In-Person Physical Consultation
                </span>
                <h3 style={{ margin: 0, fontSize: "1.18rem", color: "#0C2454" }}>
                  {clinicDetailRow.patientName} ({clinicDetailRow.patientCode})
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close clinic details"
                onClick={() => setClinicDetailRow(null)}
                style={{ border: "none", background: "transparent", cursor: "pointer", color: "#64748b" }}
              >
                <X size={20} />
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "0.75rem",
                background: "#f8fbfd",
                border: "1px solid #d9e7f3",
                borderRadius: 12,
                padding: "0.9rem",
                marginBottom: "0.9rem",
                fontSize: "0.84rem",
              }}
            >
              <div>
                <div style={{ fontSize: "0.73rem", color: "#526a88", fontWeight: 600 }}>Appointment Number</div>
                <strong style={{ color: "#0C2454", display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Hash size={13} color="#0A7D77" /> Appt #{clinicDetailRow.appointmentNumber || 1}
                </strong>
              </div>
              <div>
                <div style={{ fontSize: "0.73rem", color: "#526a88", fontWeight: 600 }}>Queue Position</div>
                <strong style={{ color: clinicDetailRow.isWaitlisted ? "#b45309" : "#15803d" }}>
                  {clinicDetailRow.isWaitlisted
                    ? `Waitlist Queue #${clinicDetailRow.queuePosition}`
                    : "Queue #1 (Confirmed Slot)"}
                </strong>
              </div>
              <div>
                <div style={{ fontSize: "0.73rem", color: "#526a88", fontWeight: 600 }}>Date &amp; Slot</div>
                <strong style={{ color: "#0C2454", display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Calendar size={13} color="#0A7D77" /> {clinicDetailRow.dateTimeLabel}
                </strong>
              </div>
              <div>
                <div style={{ fontSize: "0.73rem", color: "#526a88", fontWeight: 600 }}>Patient Arrival Time</div>
                <strong style={{ color: "#0b848c", display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Clock size={13} /> {clinicDetailRow.estimatedReachTime || "15 mins prior"}
                </strong>
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <div style={{ fontSize: "0.73rem", color: "#526a88", fontWeight: 600 }}>Clinic Location</div>
                <strong style={{ color: "#0C2454", display: "inline-flex", alignItems: "flex-start", gap: 5 }}>
                  <MapPin size={14} color="#0A7D77" style={{ marginTop: 2, flexShrink: 0 }} />
                  <span>
                    {clinicDetailRow.clinicName ? `${clinicDetailRow.clinicName} — ` : ""}
                    {clinicDetailRow.clinicAddress || user?.clinicAddress || "VitaBridge Partner Clinic"}
                  </span>
                </strong>
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <div style={{ fontSize: "0.73rem", color: "#526a88", fontWeight: 600 }}>Visit Fee &amp; Status</div>
                <strong style={{ color: "#15803d" }}>
                  {clinicDetailRow.paymentStatus === "Accepted"
                    ? `Payment Accepted (₹${clinicDetailRow.paymentAmount || 800})`
                    : `Paid (₹${clinicDetailRow.paymentAmount || 800})`}
                </strong>
              </div>
              {clinicDetailRow.rescheduledReason && (
                <div style={{ gridColumn: "1 / -1", color: "#1e3a8a", background: "#eff6ff", padding: "0.5rem 0.65rem", borderRadius: 8 }}>
                  <strong>Reschedule Note:</strong> {clinicDetailRow.rescheduledReason}
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.55rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className="vb-btn-outline-rect"
                onClick={() => {
                  const target = clinicDetailRow;
                  setClinicDetailRow(null);
                  openPatientEhr(target);
                }}
              >
                Open Patient EHR
              </button>
              <button
                type="button"
                className="vb-btn-primary-rect"
                disabled={ehrBusy}
                onClick={() => handleCompletePhysicalVisit(clinicDetailRow)}
              >
                <CheckCircle2 size={15} /> {ehrBusy ? "Updating..." : "Mark Visit Completed"}
              </button>
            </div>
          </div>
        </div>
      )}

      <EhrEntryModal
        modalState={modalState}
        busy={ehrBusy}
        onClose={() => setModalState(null)}
        onSave={handleModalSave}
      />
      <DoubleConfirmModal
        action={deleteTarget || decisionTarget}
        busy={ehrBusy}
        onCancel={() => {
          setDeleteTarget(null);
          setDecisionTarget(null);
        }}
        onConfirm={() => {
          if (deleteTarget) return handleConfirmDelete();
          if (decisionTarget) return handleConfirmAppointmentDecision();
        }}
      />
    </PortalLayout>
  );
}
