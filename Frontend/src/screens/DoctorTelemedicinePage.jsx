"use client";

// Technology: Next.js App Router, Socket.IO Chat, WebRTC Video & Clinical Notes
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "../utils/appNavigation";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  FileText,
  FolderOpen,
  Hash,
  Info,
  Lock,
  MapPin,
  MessageSquare,
  PhoneOff,
  Save,
  Video,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { AppointmentRequestsCard } from "../components/AppointmentRequestsCard";
import { DoctorAvatar } from "../components/DoctorAvatar";
import { LiveVideoCallStage } from "../components/LiveVideoCallStage";
import { PrescriptionPdfModal } from "../components/PrescriptionPdfModal";
import {
  TeleconsultLockedView,
  TeleconsultPhysicalView,
  TeleconsultReadyView,
} from "../components/TeleconsultPreJoinViews";
import { TeleconsultRightPanel } from "../components/TeleconsultRightPanel";
import { TeleconsultStageSkeleton } from "../components/Skeleton";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { getActiveDoctorName } from "../utils/doctorUtils";
import {
  buildAutoFetchedRxMetadata,
  formatConsultationTimestamp,
  generateUniqueRxId,
  getConsultationDraft,
  updateConsultationDraft,
} from "../utils/consultationDraft";
import { buildTeleconsultRoomId, useTeleconsultRoom } from "../hooks/useTeleconsultRoom";
import {
  formatDurationMmSs,
  getConsultationAvailability,
  normalizePreferredTeleMode,
} from "../utils/teleconsultSchedule";
import { mergePrescriptionsWithEhr } from "../utils/prescriptionPdfHelper";

// Selects a local fallback doctor avatar ID and photo path from doctor name.
function getDoctorVisual(doctorName = "") {
  const lower = doctorName.toLowerCase();
  if (lower.includes("rajesh")) return { id: "rajesh", src: "/images/doctor-rajesh.jpg" };
  if (lower.includes("priya")) return { id: "priya", src: "/images/doctor-priya.jpg" };
  return { id: "meera", src: "/images/doctor-meera.jpg" };
}

// React UI component (DoctorTelemedicinePage) rendering part of DoctorTelemedicinePage.
export function DoctorTelemedicinePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentDoctorName = getActiveDoctorName(user);
  const doctorVisual = getDoctorVisual(currentDoctorName);

  const [patients, setPatients] = useState([]);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [doctorCatalog, setDoctorCatalog] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(location.state?.patient || null);
  const [activeAppt, setActiveAppt] = useState(null);
  const [loadingAppt, setLoadingAppt] = useState(true);
  const [patientPrescriptions, setPatientPrescriptions] = useState([]);

  const [hasJoined, setHasJoined] = useState(false);
  const [chosenMode, setChosenMode] = useState(() => {
    const pref = normalizePreferredTeleMode("", location.state?.preferredMode);
    return pref === "physical" ? "video" : pref;
  });
  const [bookedMode, setBookedMode] = useState(() => {
    const pref = normalizePreferredTeleMode("", location.state?.preferredMode);
    return pref;
  });

  const [rightTab, setRightTab] = useState("chat"); // "chat" | "notes" | "prescription"
  const [chatText, setChatText] = useState("");
  const [notes, setNotes] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [savedNoteMsg, setSavedNoteMsg] = useState("");
  const [endBusy, setEndBusy] = useState(false);
  const [confirmEndModal, setConfirmEndModal] = useState(false);
  const [pdfRx, setPdfRx] = useState(null);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [lockOverrides, setLockOverrides] = useState({});
  const [overrideBusy, setOverrideBusy] = useState(false);
  const [apptRefreshKey, setApptRefreshKey] = useState(0);

  async function refreshDoctorRecordsAndSelection(preferredCode = "") {
    setLoadingPatients(true);
    try {
      const [recRes, apptRes] = await Promise.all([
        api.getRecords("", currentDoctorName),
        api.getAppointments({ doctorName: currentDoctorName }).catch(() => ({ data: [] })),
      ]);
      const list = recRes.data || [];
      const appts = apptRes.data || [];
      setPatients(list);
      if (list.length) {
        const activePriorityAppt =
          appts.find((a) => a.status === "Confirmed") ||
          appts.find((a) => a.status === "Pending") ||
          null;
        const targetCode =
          preferredCode ||
          location.state?.patient?.patientCode ||
          activePriorityAppt?.patientCode ||
          "P00128";
        const initial =
          list.find((p) => p.patientCode === targetCode) ||
          list.find((p) => p.patientCode === "P00128") ||
          list[0];
        setSelectedPatient(initial);
      } else {
        setSelectedPatient(null);
      }
    } catch {
      // Keep existing list on transient error
    } finally {
      setLoadingPatients(false);
    }
  }

  useEffect(() => {
    refreshDoctorRecordsAndSelection();

    api
      .getDoctorProfile(user?.email || "meera@vitabridge.in")
      .then((res) => setDoctorProfile(res.data || null))
      .catch(() => {});

    api
      .getDoctors()
      .then((res) => setDoctorCatalog(res.data || []))
      .catch(() => {});
  }, [currentDoctorName, user?.email]);

  useEffect(() => {
    if (!selectedPatient?.patientCode) return;
    setHasJoined(false);
    setSessionSeconds(0);
    setLoadingAppt(true);
    const draft = getConsultationDraft(selectedPatient.patientCode);
    setNotes(
      draft.clinicalNotes ||
        "Checking symptoms, vitals, and clinical history during consultation."
    );
    api
      .getAppointments({
        doctorName: currentDoctorName,
        patientCode: selectedPatient.patientCode,
      })
      .then((res) => {
        const list = res.data || [];
        const preferredId = location.state?.appointmentId;
        const active =
          (preferredId && list.find((a) => a._id === preferredId)) ||
          list.find((a) => a.status === "Confirmed") ||
          list.find((a) => a.status === "Pending") ||
          list[0] ||
          null;
        setActiveAppt(active);
        const normMode = normalizePreferredTeleMode(
          active?.mode,
          location.state?.preferredMode
        );
        setBookedMode(normMode);
        const effMode = normMode === "physical" ? "video" : normMode;
        setChosenMode(effMode);
        setRightTab(effMode === "chat" ? "chat" : "prescription");
      })
      .catch(() => {
        setActiveAppt(null);
      })
      .finally(() => {
        setLoadingAppt(false);
      });

    api
      .getPrescriptions("", "", selectedPatient.patientCode)
      .then((res) => setPatientPrescriptions(res.data || []))
      .catch(() => setPatientPrescriptions([]));
  }, [
    selectedPatient?.patientCode,
    currentDoctorName,
    location.state?.appointmentId,
    location.state?.preferredMode,
    apptRefreshKey,
  ]);

  const activePatientCode = selectedPatient?.patientCode || "";
  const roomId = activePatientCode
    ? buildTeleconsultRoomId(activePatientCode, currentDoctorName)
    : "";

  const room = useTeleconsultRoom({
    roomId: bookedMode === "physical" ? "" : roomId,
    patientCode: activePatientCode,
    doctorName: currentDoctorName,
    userName: currentDoctorName,
    role: "doctor",
    initialMode: chosenMode === "chat" ? "chat" : "video",
  });

  const overrideKey = activeAppt?._id || activePatientCode;
  const isLocallyOverridden = Boolean(overrideKey && lockOverrides[overrideKey]);
  const availability = getConsultationAvailability(activeAppt, nowMs, isLocallyOverridden);
  const isSessionEnded =
    activeAppt?.status === "Completed" || Boolean(room.sessionEndedInfo);

  useEffect(() => {
    if (!availability.isLocked) return;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [availability.isLocked]);

  useEffect(() => {
    if (!hasJoined || isSessionEnded) return;
    const t = setInterval(() => setSessionSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [hasJoined, isSessionEnded]);

  useEffect(() => {
    if (!room.sessionEndedInfo || !selectedPatient?.patientCode) return;
    api
      .getAppointments({
        doctorName: currentDoctorName,
        patientCode: selectedPatient.patientCode,
      })
      .then((res) => {
        const list = res.data || [];
        const updated =
          (activeAppt?._id && list.find((a) => a._id === activeAppt._id)) ||
          list[0] ||
          null;
        if (updated) setActiveAppt(updated);
      })
      .catch(() => {});
  }, [room.sessionEndedInfo]);

  useEffect(() => {
    if (isSessionEnded && room.callState !== "idle") {
      room.resetCallState?.();
    }
  }, [isSessionEnded, room.callState]);

  // Broadcast override immediately via Socket.IO whenever this active appointment is already unlocked early
  useEffect(() => {
    if (!room.socketConnected || !activeAppt?._id || isSessionEnded) return;
    if (activeAppt.status !== "Completed" && (activeAppt.lockOverridden || isLocallyOverridden)) {
      room.notifyLockOverridden?.({
        appointmentId: activeAppt._id,
        doctorName: currentDoctorName,
      });
    }
  }, [
    room.socketConnected,
    activeAppt?._id,
    activeAppt?.status,
    activeAppt?.lockOverridden,
    isLocallyOverridden,
    isSessionEnded,
    currentDoctorName,
  ]);

  // Allows the doctor to override the scheduled waiting lock and start the consultation anytime.
  async function handleOverrideWaitingLock() {
    if (!overrideKey) return;
    setOverrideBusy(true);
    setLockOverrides((prev) => ({ ...prev, [overrideKey]: true }));
    room.notifyLockOverridden?.({
      appointmentId: activeAppt?._id || "",
      doctorName: currentDoctorName,
    });
    if (activeAppt?._id) {
      try {
        const res = await api.updateAppointment(activeAppt._id, {
          doctorName: currentDoctorName,
          lockOverridden: true,
        });
        if (res.data) {
          setActiveAppt(res.data);
        }
      } catch {
        // Local & Socket override still unlocks session immediately
      }
    }
    setOverrideBusy(false);
  }

  // Marks the user as joined and opens Chat or starts the WebRTC Video/Audio call.
  async function handleJoinConsultation() {
    if (activeAppt?.lockOverridden || isLocallyOverridden) {
      room.notifyLockOverridden?.({
        appointmentId: activeAppt?._id || "",
        doctorName: currentDoctorName,
      });
    }
    setHasJoined(true);
    if (chosenMode === "chat") {
      room.changeSessionMode?.("chat");
      setRightTab("chat");
      return;
    }
    setRightTab("prescription");
    room.changeSessionMode?.("video");
    if (!isSessionEnded) {
      await room.joinMeeting(chosenMode === "audio" ? "audio" : "video");
    }
  }

  // Marks the active consultation Completed, closes chat/video, and locks payment refunds.
  async function handleEndConsultation() {
    if (!activeAppt?._id) return;
    setEndBusy(true);
    try {
      const res = await api.updateAppointment(activeAppt._id, {
        status: "Completed",
        doctorName: currentDoctorName,
        completedBy: "doctor",
      });
      if (res.data) {
        setActiveAppt(res.data);
      }
      room.notifySessionEnded({
        endedBy: "doctor",
        endedByName: currentDoctorName,
        appointmentId: activeAppt._id,
      });
      setConfirmEndModal(false);
      setSavedNoteMsg("Consultation completed & saved to medical records.");
    } catch (err) {
      setSavedNoteMsg(err.message || "Could not end consultation right now.");
    } finally {
      setEndBusy(false);
    }
  }

  // Saves consultation clinical notes to the appointment document in MongoDB.
  async function handleSaveNotes() {
    if (!activeAppt?._id || !notes.trim()) return;
    setSavingNote(true);
    setSavedNoteMsg("");
    try {
      const modeLabel =
        bookedMode === "physical"
          ? "Physical Consultation"
          : chosenMode === "chat"
          ? "Chat Session"
          : chosenMode === "audio"
          ? "Audio Call"
          : "Video Call";
      const res = await api.saveAppointmentNotes(activeAppt._id, {
        text: notes.trim(),
        authorRole: "doctor",
        authorName: currentDoctorName,
        mode: modeLabel,
      });
      if (res.data) {
        setActiveAppt(res.data);
      }
      updateConsultationDraft(selectedPatient.patientCode, {
        clinicalNotes: notes.trim(),
        consultationMode:
          chosenMode === "chat"
            ? "Text/Chat"
            : bookedMode === "physical"
            ? "Physical Visit"
            : chosenMode === "audio"
            ? "Audio"
            : "Video",
      });
      setSavedNoteMsg("Note saved to patient consultation record.");
      setTimeout(() => setSavedNoteMsg(""), 3500);
    } catch (err) {
      setSavedNoteMsg(err.message || "Could not save note right now.");
    } finally {
      setSavingNote(false);
    }
  }

  // Submits a live doctor chat message into the Socket.IO consultation room.
  async function handleSend(e) {
    e.preventDefault();
    if (!chatText.trim() || !roomId) return;
    const text = chatText;
    setChatText("");
    await room.sendMessage(text);
  }

  // Builds and submits an inline digital prescription from the teleconsultation panel.
  async function handleCreateInlinePrescription({
    status = "Issued",
    diagnosis = "",
    chiefComplaints = "",
    clinicalFindings = "",
    recommendedInvestigations = "",
    medicines = [],
    generalAdvice = "",
    followUpPlan = "",
    redFlagWarnings = "",
  }) {
    if (!selectedPatient?.patientCode) {
      throw new Error("No patient selected.");
    }
    const modeLabel =
      chosenMode === "chat"
        ? "Text/Chat"
        : chosenMode === "audio" || room.callMode === "audio"
        ? "Audio"
        : "Video";

    const autoFetched = buildAutoFetchedRxMetadata({
      doctorName: currentDoctorName,
      doctorProfile,
      doctorCatalog,
      patientRecord: selectedPatient,
      appointments: activeAppt ? [activeAppt] : [],
      consultationModeOverride: modeLabel,
      rxId: generateUniqueRxId(),
      consultationDateTime: formatConsultationTimestamp(),
    });

    if (status === "Issued") {
      if (!autoFetched.registrationNumber?.trim()) {
        throw new Error("Missing Medical Registration Number (SMC / NMC) on your Doctor Profile.");
      }
      if (!autoFetched.digitalSignatureUrl?.trim()) {
        throw new Error("Missing Digital Signature URL on your Doctor Profile.");
      }
    }

    const mappedMeds = medicines.map((m) => {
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
    });

    const resolvedAdvice =
      generalAdvice.trim() ||
      "Maintain adequate hydration, take proper rest, and eat light home-cooked meals.";
    const resolvedRedFlags =
      redFlagWarnings.trim() ||
      "Seek immediate in-person care if experiencing difficulty breathing, persistent high fever, chest pain, severe dizziness, or worsening symptoms.";
    const resolvedFollowUp = followUpPlan.trim() || "Review after 3 days";
    const resolvedTests =
      recommendedInvestigations.trim() || (status === "Draft" ? "" : "None");

    const payload = {
      ...autoFetched,
      rxId: autoFetched.prescriptionId,
      doctorRegNo: autoFetched.registrationNumber,
      doctorQualifications: autoFetched.qualifications,
      patientConsent: autoFetched.consentStatus,
      chiefComplaints: chiefComplaints.trim() || diagnosis || notes.trim(),
      clinicalFindings: clinicalFindings.trim() || notes.trim(),
      diagnosis,
      medicines: mappedMeds,
      generalAdvice: resolvedAdvice,
      lifestyleAdvice: resolvedAdvice,
      instructions: resolvedAdvice,
      recommendedInvestigations: resolvedTests,
      recommendedTests: resolvedTests,
      redFlagWarnings: resolvedRedFlags,
      redFlagWarning: resolvedRedFlags,
      followUpPlan: resolvedFollowUp,
      followUpSchedule: resolvedFollowUp,
      status,
    };

    const res = await api.createPrescription(payload);
    const rxRes = await api.getPrescriptions("", "", selectedPatient.patientCode);
    setPatientPrescriptions(rxRes.data || []);
    return res.data;
  }

  // Navigates to the E-Prescriptions page pre-filled with current patient and note drafts.
  function handleNavigateEPrescription() {
    navigate("/doctor/e-prescriptions", {
      state: {
        patient: selectedPatient,
        diagnosis: getConsultationDraft(selectedPatient.patientCode).diagnosis,
        clinicalNotes: notes,
        consultationMode:
          bookedMode === "physical"
            ? "Physical Visit"
            : chosenMode === "chat"
            ? "Text/Chat"
            : chosenMode === "audio" || room.callMode === "audio"
            ? "Audio"
            : "Video",
      },
    });
  }

  const displayedTimer = room.callState === "connected" ? room.callSeconds : sessionSeconds;

  const isConsultationLocked = Boolean(hasJoined && !isSessionEnded && bookedMode !== "physical");

  const patientSelectorControl = patients.length > 0 && !isConsultationLocked && (
    <select
      value={activePatientCode}
      onChange={(e) => {
        const next = patients.find((p) => p.patientCode === e.target.value);
        if (next) setSelectedPatient(next);
      }}
      style={{
        border: "1px solid #cbdbe8",
        borderRadius: 9,
        padding: "0.34rem 0.68rem",
        fontSize: "0.8rem",
        color: "#0C2454",
        background: "#fff",
        fontWeight: 600,
      }}
    >
      {patients.map((p) => (
        <option key={p.patientCode} value={p.patientCode}>
          {p.name} ({p.patientCode})
        </option>
      ))}
    </select>
  );

  return (
    <PortalLayout mode="doctor" consultationLocked={isConsultationLocked} fitViewport>
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          gap: "0.75rem",
          overflowY: isConsultationLocked ? "hidden" : "auto",
          overflowX: "hidden",
        }}
      >
        {!isConsultationLocked && (
          <AppointmentRequestsCard
            doctorName={currentDoctorName}
            compactWhenEmpty
            compact
            onDecision={async (appt, decision) => {
              await refreshDoctorRecordsAndSelection(
                decision === "Confirmed" ? appt?.patientCode || "" : ""
              );
              setApptRefreshKey((k) => k + 1);
            }}
          />
        )}

      {(loadingPatients && !selectedPatient) || (selectedPatient && loadingAppt) ? (
        <TeleconsultStageSkeleton />
      ) : !selectedPatient ? (
        <div
          className="vb-card"
          style={{
            flex: 1,
            minHeight: 0,
            display: "grid",
            placeItems: "center",
            padding: "2rem",
            textAlign: "center",
            color: "#526a88",
          }}
        >
          No accepted patients yet. Accept an incoming appointment request on Consultations first to start a live video or chat session.
        </div>
      ) : bookedMode === "physical" ? (
        /* Physical In-Clinic Visit View */
        <TeleconsultPhysicalView
          mode="doctor"
          appointment={activeAppt}
          patientName={selectedPatient.name}
          patientCode={selectedPatient.patientCode}
          onViewEhr={() => navigate("/doctor/patient-records")}
          onGenerateRx={handleNavigateEPrescription}
          onEndConsultation={
            activeAppt && !isSessionEnded && ["Confirmed", "Pending"].includes(activeAppt.status)
              ? () => setConfirmEndModal(true)
              : undefined
          }
          notesValue={notes}
          onNotesChange={(val) => {
            setNotes(val);
            updateConsultationDraft(selectedPatient.patientCode, {
              clinicalNotes: val,
              consultationMode: "Physical Visit",
            });
          }}
          onSaveNotes={activeAppt?._id ? handleSaveNotes : undefined}
          savingNote={savingNote}
          noteStatus={savedNoteMsg}
          headerExtra={patientSelectorControl}
        />
      ) : availability.isLocked && !hasJoined ? (
        /* Stage 1: Doctor Locked Consultation Reference UI */
        <TeleconsultLockedView
          mode="doctor"
          appointment={activeAppt}
          patientName={selectedPatient.name}
          patientCode={selectedPatient.patientCode}
          countdownHms={availability.countdownHms}
          startTimeLabel={availability.startTimeLabel}
          reason={availability.reason}
          onOverrideLock={handleOverrideWaitingLock}
          overrideBusy={overrideBusy}
          headerExtra={patientSelectorControl}
        />
      ) : !hasJoined && !isSessionEnded ? (
        /* Stage 2: Doctor Ready to Join Reference UI */
        <TeleconsultReadyView
          mode="doctor"
          appointment={
            activeAppt
              ? { ...activeAppt, lockOverridden: Boolean(activeAppt.lockOverridden || isLocallyOverridden) }
              : activeAppt
          }
          selectedMode={chosenMode}
          onJoinConsultation={handleJoinConsultation}
          patientName={selectedPatient.name}
          patientCode={selectedPatient.patientCode}
          peerInMeeting={room.peerInMeeting}
          headerExtra={patientSelectorControl}
        />
      ) : (
        /* Stage 3: Doctor Active Live Consultation Reference UI */
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: "0.72rem", overflow: "hidden" }}>
          {/* Top Consultation Status Bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.65rem",
              flexWrap: "wrap",
              flexShrink: 0,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 7,
                  background: isSessionEnded ? "#f1f5f9" : "#dcfce7",
                  color: isSessionEnded ? "#334155" : "#0f766e",
                  padding: "0.34rem 0.85rem",
                  borderRadius: 9999,
                  fontSize: "0.82rem",
                  fontWeight: 700,
                }}
              >
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: isSessionEnded ? "#64748b" : "#16a34a" }} />
                <span>{isSessionEnded ? "Consultation Completed" : "Consultation in Progress"}</span>
              </div>
              <div
                style={{
                  background: "#eef6fc",
                  border: "1px solid #d5e6f7",
                  borderRadius: 9999,
                  padding: "0.28rem 0.82rem",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Clock size={14} color="#0C2454" />
                <div style={{ lineHeight: 1.05 }}>
                  <div style={{ fontSize: "0.84rem", fontWeight: 800, color: "#0C2454", fontVariantNumeric: "tabular-nums" }}>
                    {formatDurationMmSs(displayedTimer)}
                  </div>
                  <div style={{ fontSize: "0.61rem", color: "#4e6785", fontWeight: 600 }}>Session Time</div>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
              {patientSelectorControl}
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  background: "#f4f9fd",
                  border: "1px solid #d9e8f5",
                  borderRadius: 9999,
                  padding: "0.3rem 0.72rem",
                  fontSize: "0.76rem",
                  fontWeight: 700,
                  color: "#0C2454",
                }}
              >
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: room.peerOnline ? "#16a34a" : "#f59e0b" }} />
                {room.peerOnline ? "Patient Online" : "Waiting"}
              </span>
              {activeAppt && !isSessionEnded && ["Confirmed", "Pending"].includes(activeAppt.status) && (
                <button
                  type="button"
                  disabled={endBusy}
                  onClick={() => setConfirmEndModal(true)}
                  style={{
                    border: "none",
                    borderRadius: 9999,
                    background: "#ef4444",
                    color: "#ffffff",
                    padding: "0.42rem 0.9rem",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    cursor: "pointer",
                  }}
                >
                  <PhoneOff size={14} /> End Consultation
                </button>
              )}
            </div>
          </div>

          {isSessionEnded && (
            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                color: "#166534",
                borderRadius: 12,
                padding: "0.45rem 0.9rem",
                fontSize: "0.8rem",
                fontWeight: 700,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexShrink: 0,
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <CheckCircle2 size={15} /> Consultation Completed — Chat &amp; Video session is closed.
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: "0.75rem", color: "#334155" }}>
                <Lock size={12} /> Payment finalized (non-refundable)
              </span>
            </div>
          )}

          {/* Main Active Consultation Split Grid */}
          <div className="vb-tele-active-grid">
            {/* Left Main Column: Full-Height Live Video PiP Stage */}
            <div style={{ display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}>
              <div style={{ flex: 1, minHeight: 0 }}>
                {chosenMode === "chat" ? (
                  <div
                    className="vb-card"
                    style={{
                      height: "100%",
                      padding: "1.25rem",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      background: "linear-gradient(135deg, #f2fbfe 0%, #ffffff 100%)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.8rem" }}>
                        <DoctorAvatar id="siddhant" name={selectedPatient.name} size={60} rounded="50%" />
                        <div>
                          <div style={{ fontSize: "1.08rem", fontWeight: 700, color: "#0C2454" }}>{selectedPatient.name}</div>
                          <div style={{ fontSize: "0.82rem", color: "#526a88" }}>
                            Patient ID: {selectedPatient.patientCode} • {selectedPatient.age} yrs • {selectedPatient.gender}
                          </div>
                          <div style={{ fontSize: "0.76rem", color: room.peerOnline ? "#15803d" : "#b45309", fontWeight: 700, marginTop: 2 }}>
                            ● {room.peerOnline ? "Patient is online in chat" : "Waiting for patient in chat"}
                          </div>
                        </div>
                      </div>
                      <span style={{ background: "#d8f5f1", color: "#0a8d86", borderRadius: 9999, padding: "0.3rem 0.78rem", fontSize: "0.78rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <MessageSquare size={14} /> Text Chat Consultation
                      </span>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.65rem", background: "#f8fcff", border: "1px solid #e1edf6", borderRadius: 12, padding: "0.85rem", fontSize: "0.82rem" }}>
                      <div>
                        <div style={{ fontSize: "0.72rem", color: "#526a88" }}>Blood Group / Allergies</div>
                        <strong style={{ color: "#0C2454" }}>
                          {selectedPatient.bloodGroup || "O+"} •{" "}
                          {(selectedPatient.allergies || [])[0]?.name || "None"}
                        </strong>
                      </div>
                      <div>
                        <div style={{ fontSize: "0.72rem", color: "#526a88" }}>Scheduled Slot</div>
                        <strong style={{ color: "#0C2454" }}>{activeAppt?.timeSlot || "Active"}</strong>
                      </div>
                      <div>
                        <div style={{ fontSize: "0.72rem", color: "#526a88" }}>Consultation Mode</div>
                        <strong style={{ color: "#0a8d86" }}>Chat Only</strong>
                      </div>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                      <div style={{ fontSize: "0.8rem", color: "#526a88" }}>
                        Message {selectedPatient.name} in the right Chat drawer. Clinical notes auto-sync to E-Prescriptions.
                      </div>
                    </div>
                  </div>
                ) : (
                  <LiveVideoCallStage
                    room={room}
                    remoteLabel={`Patient • ${selectedPatient.name}`}
                    localLabel="You"
                    remoteFallbackImg="/images/patient-siddhant.jpg"
                    localFallbackImg={doctorVisual.src}
                    minHeight={280}
                    canStartCall={Boolean(activeAppt && activeAppt.status === "Confirmed" && !isSessionEnded)}
                    preferredCallMode={chosenMode}
                    showChatButton={chosenMode === "chat"}
                    onOpenChat={() => setRightTab("chat")}
                    onEndConsultation={() => setConfirmEndModal(true)}
                    leaveLabel="End Consultation"
                  />
                )}
              </div>
            </div>

            {/* Right Column: Compact Patient Details Card + Tabbed Notes/Rx Panel */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.68rem", minHeight: 0, overflow: "hidden" }}>
              <div
                className="vb-card"
                style={{
                  padding: "0.68rem 0.9rem",
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "0.65rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", minWidth: 0 }}>
                  <DoctorAvatar id="siddhant" name={selectedPatient.name} size={42} rounded="50%" />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0C2454", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {selectedPatient.name}
                    </div>
                    <div style={{ fontSize: "0.73rem", color: "#526a88" }}>
                      Patient ID: {selectedPatient.patientCode}
                    </div>
                  </div>
                </div>
                <div style={{ borderLeft: "1px solid #e4eff7", paddingLeft: "0.7rem", fontSize: "0.74rem", flexShrink: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 4, color: "#0C2454", fontWeight: 700 }}>
                    <Calendar size={12} color="#2563eb" /> {activeAppt?.dateLabel || "Active Session"}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 4, color: "#526a88", marginTop: 2 }}>
                    <Clock size={12} color="#0a8d86" /> {activeAppt?.timeSlot || "On Demand"}
                  </div>
                </div>
              </div>

              <TeleconsultRightPanel
                role="doctor"
                activeTab={rightTab}
                onTabChange={setRightTab}
                showChatTab={chosenMode === "chat"}
                room={room}
                selfAvatarId={doctorVisual.id}
                peerAvatarId="siddhant"
                peerName={selectedPatient.name}
                isSessionEnded={isSessionEnded}
                chatText={chatText}
                onChatTextChange={setChatText}
                onSendChat={handleSend}
                savedNotes={activeAppt?.consultationNotes || []}
                draftNoteText={notes}
                onDraftNoteChange={(val) => {
                  setNotes(val);
                  updateConsultationDraft(selectedPatient.patientCode, {
                    clinicalNotes: val,
                    consultationMode:
                      chosenMode === "chat"
                        ? "Text/Chat"
                        : chosenMode === "audio"
                        ? "Audio"
                        : "Video",
                  });
                }}
                onSaveNote={activeAppt?._id ? handleSaveNotes : undefined}
                savingNote={savingNote}
                noteToast={savedNoteMsg}
                prescriptions={mergePrescriptionsWithEhr({
                  fullPrescriptions: patientPrescriptions,
                  record: selectedPatient,
                  doctors: doctorCatalog,
                })}
                onShowPdf={setPdfRx}
                onCreatePrescription={handleCreateInlinePrescription}
              />
            </div>
          </div>
        </div>
      )}

      {confirmEndModal && activeAppt && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(12,36,84,0.45)",
            display: "grid",
            placeItems: "center",
            padding: "1rem",
            zIndex: 120,
          }}
          onClick={() => setConfirmEndModal(false)}
        >
          <div
            className="vb-card"
            style={{ width: "min(440px, 94vw)", padding: "1.35rem" }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ marginBottom: "0.4rem", color: "#0C2454", display: "flex", alignItems: "center", gap: 8 }}>
              <PhoneOff size={18} color="#dc2626" /> End Consultation &amp; Close Session?
            </h3>
            <p style={{ fontSize: "0.86rem", color: "#475569", lineHeight: 1.5, marginBottom: "0.9rem" }}>
              Mark the consultation with <strong>{selectedPatient?.name}</strong> as completed?
            </p>
            <ul style={{ margin: "0 0 1rem 1.1rem", padding: 0, fontSize: "0.83rem", color: "#334155", lineHeight: 1.55 }}>
              <li>Ends the active chat and video/audio call for both doctor and patient.</li>
              <li>Marks Appointment #{activeAppt.appointmentNumber || 1} as <strong>Completed</strong>.</li>
              <li>Locks the payment so the patient cannot request a cancellation refund afterward.</li>
            </ul>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
              <button
                type="button"
                className="vb-btn-outline-rect"
                disabled={endBusy}
                onClick={() => setConfirmEndModal(false)}
              >
                Keep Open
              </button>
              <button
                type="button"
                disabled={endBusy}
                onClick={handleEndConsultation}
                style={{
                  border: "none",
                  borderRadius: 10,
                  padding: "0.58rem 1rem",
                  background: "#dc2626",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: "0.85rem",
                  cursor: "pointer",
                }}
              >
                {endBusy ? "Ending..." : "Confirm Meeting Over"}
              </button>
            </div>
          </div>
        </div>
      )}

      <PrescriptionPdfModal prescription={pdfRx} onClose={() => setPdfRx(null)} />
      </div>
    </PortalLayout>
  );
}
