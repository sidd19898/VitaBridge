"use client";

// Technology: Next.js App Router, Socket.IO Real-Time Chat & WebRTC Consultation
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "../utils/appNavigation";
import {
  Video,
  MessageSquare,
  Calendar,
  Clock,
  CheckCircle2,
  Info,
  History,
  Building2,
  FileText,
  Save,
  X,
  PhoneOff,
  Lock,
  Phone,
  ArrowLeft,
  FolderOpen,
  Pill,
  XCircle,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { DoctorAvatar } from "../components/DoctorAvatar";
import { LiveVideoCallStage } from "../components/LiveVideoCallStage";
import { PrescriptionPdfModal } from "../components/PrescriptionPdfModal";
import { PaginationControls } from "../components/PaginationControls";
import { TeleconsultStageSkeleton } from "../components/Skeleton";
import {
  BOOKING_TIME_SLOTS,
  CUSTOM_SLOT_OPTION,
  buildCustomSlotLabel,
  findConflictingBooking,
  findNextAvailableSlot,
  formatMinutes24h,
  getCurrentLocalMinutes,
  getTomorrowIso,
  isSlotInPast,
  parseSlotRange,
} from "../utils/bookingSlots";
import {
  TeleconsultLockedView,
  TeleconsultPhysicalView,
  TeleconsultReadyView,
} from "../components/TeleconsultPreJoinViews";
import { TeleconsultRightPanel } from "../components/TeleconsultRightPanel";
import {
  BookingCalendar,
  formatAppointmentDateLabel,
  toLocalIsoDate,
} from "../components/BookingCalendar";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { buildTeleconsultRoomId, useTeleconsultRoom } from "../hooks/useTeleconsultRoom";
import {
  formatDurationMmSs,
  getConsultationAvailability,
  normalizePreferredTeleMode,
} from "../utils/teleconsultSchedule";
import { mergePrescriptionsWithEhr } from "../utils/prescriptionPdfHelper";

// Selects a fallback doctor avatar ID and image asset path for telemedicine.
function getDoctorFallbackImg(avatarId = "meera", doctorName = "") {
  const lower = (avatarId || doctorName).toLowerCase();
  if (lower.includes("rajesh")) return { id: "rajesh", src: "/images/doctor-rajesh.jpg" };
  if (lower.includes("priya")) return { id: "priya", src: "/images/doctor-priya.jpg" };
  return { id: "meera", src: "/images/doctor-meera.jpg" };
}

// React UI component (TelemedicinePage) rendering part of TelemedicinePage.
export function TelemedicinePage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loadingAppts, setLoadingAppts] = useState(true);
  const [doctors, setDoctors] = useState([]);
  const [patientRecord, setPatientRecord] = useState(null);
  const [patientPrescriptions, setPatientPrescriptions] = useState([]);
  const [hasJoined, setHasJoined] = useState(false);
  const [userClickedJoin, setUserClickedJoin] = useState(false);
  const [chosenMode, setChosenMode] = useState("video"); // locked from booked appointment
  const [activeTab, setActiveTab] = useState("chat"); // "chat" | "notes" | "prescription"
  const [chatText, setChatText] = useState("");
  const [notesText, setNotesText] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [noteToast, setNoteToast] = useState("");
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyPage, setHistoryPage] = useState(1);
  const [pdfRx, setPdfRx] = useState(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [endBusy, setEndBusy] = useState(false);
  const [confirmEndTarget, setConfirmEndTarget] = useState(null);
  const [actionFeedback, setActionFeedback] = useState("");
  const [localLockOverrides, setLocalLockOverrides] = useState({});

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDateIso, setRescheduleDateIso] = useState(() => toLocalIsoDate(new Date()));
  const [rescheduleSlot, setRescheduleSlot] = useState(BOOKING_TIME_SLOTS[0]);
  const [rescheduleSlotMode, setRescheduleSlotMode] = useState("preset");
  const [rescheduleCustomTime, setRescheduleCustomTime] = useState("10:00");
  const [rescheduleBookedSlots, setRescheduleBookedSlots] = useState([]);
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [rescheduleBusy, setRescheduleBusy] = useState(false);
  const [rescheduleError, setRescheduleError] = useState("");
  const [rescheduleNextOffer, setRescheduleNextOffer] = useState("");

  const patientCode = user?.patientCode || "P00128";

  // Fetches the current patient's appointments from the Express API.
  function loadAppointments() {
    setLoadingAppts(true);
    api
      .getAppointments({ patientCode })
      .then((res) => {
        const all = res.data || [];
        const currentName = (user?.name || "").toLowerCase().trim();
        const mine = currentName
          ? all.filter((a) => (a.patientName || "").toLowerCase().trim() === currentName)
          : all;
        setAppointments(mine);
      })
      .catch(() => {})
      .finally(() => setLoadingAppts(false));
  }

  useEffect(() => {
    loadAppointments();
    api
      .getDoctors()
      .then((res) => setDoctors(res.data || []))
      .catch(() => {});
    api
      .getPrescriptions("", "", patientCode)
      .then((res) => setPatientPrescriptions(res.data || []))
      .catch(() => {});
    api
      .getRecordByCode(patientCode)
      .then((res) => setPatientRecord(res.data || null))
      .catch(() => {});
  }, [user?.name, patientCode]);

  const upcoming =
    appointments.find((a) => a.status === "Confirmed") ||
    appointments.find((a) => a.status === "Pending") ||
    null;

  const rejectedLatest = appointments.find((a) => a.status === "Rejected") || null;
  const cancelledLatest = appointments.find((a) => a.status === "Cancelled") || null;
  const pastList = appointments.filter((a) => a.status === "Completed");

  const selectedDoctorAppt = upcoming || pastList[0] || null;
  const activeDoctorName = selectedDoctorAppt?.doctorName || "Dr. Meera Sharma";

  const doctorMeta = doctors.find(
    (d) => d.name?.toLowerCase() === activeDoctorName?.toLowerCase()
  );
  const doctorSpecialty =
    selectedDoctorAppt?.doctorSpecialty || doctorMeta?.specialty || "General Physician";
  const doctorVisual = getDoctorFallbackImg(
    selectedDoctorAppt?.avatarId || doctorMeta?.avatarId,
    activeDoctorName
  );
  const roomId = buildTeleconsultRoomId(patientCode, activeDoctorName);

  const normalizedBookedMode = normalizePreferredTeleMode(
    selectedDoctorAppt?.mode || location.state?.preferredMode
  );
  const isPhysicalSession = normalizedBookedMode === "physical";
  const apptOverrideKey = selectedDoctorAppt?._id || "";

  const room = useTeleconsultRoom({
    roomId: isPhysicalSession ? "" : roomId,
    patientCode,
    doctorName: activeDoctorName,
    userName: user?.name || "Siddhant Angane",
    role: "patient",
    initialMode: chosenMode === "chat" ? "chat" : "video",
    autoAnswer: userClickedJoin && selectedDoctorAppt?.status !== "Completed",
  });

  const socketMatchedOverride = Boolean(
    room.lockOverriddenInfo &&
      (!room.lockOverriddenInfo.appointmentId ||
        !selectedDoctorAppt?._id ||
        room.lockOverriddenInfo.appointmentId === selectedDoctorAppt._id)
  );
  const effectiveLockOverridden = Boolean(
    selectedDoctorAppt?.lockOverridden ||
      (apptOverrideKey && localLockOverrides[apptOverrideKey]) ||
      socketMatchedOverride
  );
  const availability = getConsultationAvailability(
    selectedDoctorAppt,
    nowMs,
    effectiveLockOverridden
  );

  const sessionClosed =
    selectedDoctorAppt?.status === "Completed" || Boolean(room.sessionEndedInfo);

  // Sync preferred mode when switching doctors / appointments
  useEffect(() => {
    setHasJoined(false);
    setUserClickedJoin(false);
    setSessionSeconds(0);
    if (normalizedBookedMode === "chat") {
      setChosenMode("chat");
      setActiveTab("chat");
    } else if (normalizedBookedMode === "audio") {
      setChosenMode("audio");
      setActiveTab("prescription");
    } else {
      setChosenMode("video");
      setActiveTab("prescription");
    }
  }, [activeDoctorName, selectedDoctorAppt?._id, normalizedBookedMode]);

  // Periodically refresh prescriptions during active consultation so doctor's newly issued Rx appears live
  useEffect(() => {
    if (!hasJoined || sessionClosed) return;
    const t = setInterval(() => {
      api
        .getPrescriptions("", "", patientCode)
        .then((res) => setPatientPrescriptions(res.data || []))
        .catch(() => {});
    }, 8000);
    return () => clearInterval(t);
  }, [hasJoined, sessionClosed, patientCode]);

  // Countdown tick + silent appointment refresh while locked so doctor lock override unlocks patient live
  useEffect(() => {
    if (!availability.isLocked) return;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    const poll = setInterval(() => {
      api
        .getAppointments({ patientCode })
        .then((res) => {
          const all = res.data || [];
          const currentName = (user?.name || "").toLowerCase().trim();
          const mine = currentName
            ? all.filter((a) => (a.patientName || "").toLowerCase().trim() === currentName)
            : all;
          setAppointments(mine);
        })
        .catch(() => {});
    }, 5000);
    return () => {
      clearInterval(t);
      clearInterval(poll);
    };
  }, [availability.isLocked, patientCode, user?.name]);

  // Session elapsed timer once joined
  useEffect(() => {
    if (!hasJoined || sessionClosed) return;
    const t = setInterval(() => setSessionSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [hasJoined, sessionClosed]);

  // Immediately unlock patient UI in real time when doctor overrides the waiting lock over Socket.IO
  useEffect(() => {
    if (!room.lockOverriddenInfo) return;
    if (apptOverrideKey) {
      setLocalLockOverrides((prev) => ({ ...prev, [apptOverrideKey]: true }));
    }
    setActionFeedback(
      `${room.lockOverriddenInfo.overriddenBy || activeDoctorName} unlocked the consultation early — you can join now.`
    );
    if (room.callState === "idle") {
      room.requestOffer?.();
    }
    api
      .getAppointments({ patientCode })
      .then((res) => {
        const all = res.data || [];
        const currentName = (user?.name || "").toLowerCase().trim();
        const mine = currentName
          ? all.filter((a) => (a.patientName || "").toLowerCase().trim() === currentName)
          : all;
        setAppointments(mine);
      })
      .catch(() => {});
  }, [room.lockOverriddenInfo, apptOverrideKey, patientCode, user?.name, activeDoctorName]);

  // Auto-enter stage & unlock immediately if doctor initiates a live WebRTC call
  useEffect(() => {
    if (room.callState === "incoming" && !sessionClosed) {
      const doctorInitiated = room.incomingCall?.callerRole === "doctor";
      if (!availability.isLocked || doctorInitiated) {
        if (availability.isLocked && apptOverrideKey) {
          setLocalLockOverrides((prev) => ({ ...prev, [apptOverrideKey]: true }));
        }
        setHasJoined(true);
        if (room.incomingCall?.callMode === "audio") {
          setChosenMode("audio");
        } else {
          setChosenMode("video");
        }
      }
    }
  }, [
    room.callState,
    room.incomingCall?.callMode,
    room.incomingCall?.callerRole,
    availability.isLocked,
    sessionClosed,
    apptOverrideKey,
  ]);

  useEffect(() => {
    if (!room.sessionEndedInfo) return;
    loadAppointments();
    if (room.sessionEndedInfo.endedBy === "doctor") {
      setActionFeedback(
        `${room.sessionEndedInfo.endedByName || "Your doctor"} ended the consultation. Appointment marked Completed.`
      );
    }
  }, [room.sessionEndedInfo]);

  useEffect(() => {
    if (sessionClosed && room.callState !== "idle") {
      room.resetCallState?.();
    }
  }, [sessionClosed, room.callState]);

  // Marks the user as joined and opens Chat or starts the WebRTC Video/Audio call.
  async function handleJoinConsultation() {
    setUserClickedJoin(true);
    setHasJoined(true);
    if (chosenMode === "chat") {
      room.changeSessionMode("chat");
      setActiveTab("chat");
      return;
    }
    setActiveTab("prescription");
    room.changeSessionMode("video");
    if (!sessionClosed) {
      await room.startCall(chosenMode === "audio" ? "audio" : "video");
    }
  }

  // Cancels an active appointment, triggers full refund, and promotes the next queued patient.
  async function handleCancelUpcoming(appt) {
    if (!appt?._id) return;
    setCancelBusy(true);
    try {
      const res = await api.cancelAppointment(appt._id, { patientCode });
      loadAppointments();
      const refundAmt = res.refundAmount ?? appt.paymentAmount ?? 500;
      setActionFeedback(
        res.promotedAppointment
          ? `Cancelled Appt #${appt.appointmentNumber || 1}. Full refund of ₹${refundAmt} processed.`
          : `Cancelled appointment with ${appt.doctorName}. Full refund of ₹${refundAmt} processed.`
      );
      setTimeout(() => setActionFeedback(""), 7000);
    } finally {
      setCancelBusy(false);
    }
  }

  function applyRescheduleSlotChoice(slotLabel) {
    if (!slotLabel) return;
    setRescheduleError("");
    setRescheduleNextOffer("");
    if (BOOKING_TIME_SLOTS.includes(slotLabel)) {
      setRescheduleSlotMode("preset");
      setRescheduleSlot(slotLabel);
    } else {
      const range = parseSlotRange(slotLabel);
      setRescheduleSlotMode("custom");
      if (range) setRescheduleCustomTime(formatMinutes24h(range.startMinutes));
      setRescheduleSlot(slotLabel);
    }
  }

  useEffect(() => {
    if (!rescheduleTarget) {
      setRescheduleBookedSlots([]);
      return;
    }
    const now = new Date();
    api
      .getAppointmentQueueSummary({
        doctorName: rescheduleTarget.doctorName,
        dateIso: rescheduleDateIso,
        dateLabel: formatAppointmentDateLabel(rescheduleDateIso),
        excludeId: rescheduleTarget._id,
      })
      .then((res) => {
        const booked = res.data?.bookedSlots || [];
        setRescheduleBookedSlots(booked);
        if (
          rescheduleSlotMode === "preset" &&
          (!rescheduleSlot ||
            findConflictingBooking(rescheduleSlot, booked) ||
            isSlotInPast(rescheduleSlot, rescheduleDateIso, now))
        ) {
          const open = BOOKING_TIME_SLOTS.find(
            (s) => !findConflictingBooking(s, booked) && !isSlotInPast(s, rescheduleDateIso, now)
          );
          if (open) {
            setRescheduleSlot(open);
          } else {
            const nextCustom = findNextAvailableSlot(
              BOOKING_TIME_SLOTS[0],
              booked,
              rescheduleDateIso,
              now
            );
            if (nextCustom) {
              const range = parseSlotRange(nextCustom);
              setRescheduleSlotMode("custom");
              if (range) setRescheduleCustomTime(formatMinutes24h(range.startMinutes));
              setRescheduleSlot(nextCustom);
            } else {
              setRescheduleSlot("");
            }
          }
        }
      })
      .catch(() => setRescheduleBookedSlots([]));
  }, [rescheduleTarget, rescheduleDateIso]);

  // Opens the free rescheduling modal pre-populated with available future slots.
  function openRescheduleModal(appt) {
    if (!appt) return;
    const initialSlot = appt.timeSlot || BOOKING_TIME_SLOTS[0];
    setRescheduleTarget(appt);
    setRescheduleDateIso(
      appt.dateIso && appt.dateIso >= toLocalIsoDate(new Date())
        ? appt.dateIso
        : toLocalIsoDate(new Date())
    );
    applyRescheduleSlotChoice(initialSlot);
    setRescheduleReason("");
    setRescheduleError("");
    setRescheduleNextOffer("");
  }

  // Reschedules an appointment to a future open slot with required reason and no extra charge.
  async function handleConfirmReschedule(e) {
    e.preventDefault();
    if (!rescheduleTarget) return;
    const now = new Date();
    if (!rescheduleSlot || isSlotInPast(rescheduleSlot, rescheduleDateIso, now)) {
      const nextOpen = findNextAvailableSlot(
        rescheduleSlot || BOOKING_TIME_SLOTS[0],
        rescheduleBookedSlots,
        rescheduleDateIso,
        now
      );
      setRescheduleNextOffer(nextOpen);
      setRescheduleError(
        nextOpen
          ? `${rescheduleSlot || "Selected time"} has already passed. Next available upcoming slot: ${nextOpen}.`
          : "Selected time has already passed. Please pick an upcoming time or another date."
      );
      return;
    }
    const conflict = findConflictingBooking(rescheduleSlot, rescheduleBookedSlots);
    if (conflict) {
      const nextOpen = findNextAvailableSlot(
        rescheduleSlot || BOOKING_TIME_SLOTS[0],
        rescheduleBookedSlots,
        rescheduleDateIso,
        now
      );
      setRescheduleNextOffer(nextOpen);
      setRescheduleError(
        nextOpen
          ? `${rescheduleSlot} conflicts with ${conflict}. Next available slot: ${nextOpen}.`
          : "Selected slot is already booked. Please choose an available slot or date."
      );
      return;
    }
    if (!rescheduleReason.trim()) {
      setRescheduleError("Please enter a reason for rescheduling.");
      return;
    }
    setRescheduleBusy(true);
    setRescheduleError("");
    try {
      const nextLabel = formatAppointmentDateLabel(rescheduleDateIso);
      const res = await api.rescheduleAppointment(rescheduleTarget._id, {
        patientCode,
        dateIso: rescheduleDateIso,
        dateLabel: nextLabel,
        timeSlot: rescheduleSlot,
        reason: rescheduleReason.trim(),
      });
      loadAppointments();
      setRescheduleTarget(null);
      setActionFeedback(
        `Appointment rescheduled to ${nextLabel} · ${rescheduleSlot}. ${res.data?.doctorName || "Your doctor"} has been notified.`
      );
      setTimeout(() => setActionFeedback(""), 7000);
    } catch (err) {
      if (err.data?.nextAvailableSlot) {
        setRescheduleNextOffer(err.data.nextAvailableSlot);
      }
      setRescheduleError(err.message || "Could not reschedule appointment.");
    } finally {
      setRescheduleBusy(false);
    }
  }

  // Marks the active consultation Completed, closes chat/video, and locks payment refunds.
  async function handleEndConsultation(appt) {
    if (!appt?._id) return;
    setEndBusy(true);
    try {
      await api.updateAppointment(appt._id, {
        status: "Completed",
        completedBy: "patient",
        patientCode,
      });
      room.notifySessionEnded({
        endedBy: "patient",
        endedByName: user?.name || "Patient",
        appointmentId: appt._id,
      });
      loadAppointments();
      setConfirmEndTarget(null);
      setActionFeedback(`Consultation with ${appt.doctorName} ended and saved to medical records.`);
      setTimeout(() => setActionFeedback(""), 7500);
    } catch (err) {
      setActionFeedback(err.message || "Could not end consultation right now.");
    } finally {
      setEndBusy(false);
    }
  }

  // Submits a live chat message into the Socket.IO teleconsultation room.
  async function handleSendChat(e) {
    e.preventDefault();
    if (!chatText.trim()) return;
    const text = chatText;
    setChatText("");
    await room.sendMessage(text);
  }

  // Saves consultation clinical notes to the appointment document in MongoDB.
  async function handleSaveNotes() {
    if (!notesText.trim()) return;
    const targetAppt = selectedDoctorAppt || upcoming;
    if (!targetAppt?._id) {
      setNoteToast("Book an appointment first to save notes.");
      setTimeout(() => setNoteToast(""), 3500);
      return;
    }
    setSavingNote(true);
    try {
      const res = await api.saveAppointmentNotes(targetAppt._id, {
        text: notesText.trim(),
        authorRole: "patient",
        authorName: user?.name || "Siddhant Angane",
        mode: targetAppt.mode,
      });
      if (res.data) {
        setAppointments((prev) => prev.map((a) => (a._id === res.data._id ? res.data : a)));
      }
      setNoteToast("Note saved to medical records.");
      setTimeout(() => setNoteToast(""), 3500);
    } finally {
      setSavingNote(false);
    }
  }

  const combinedPrescriptions = mergePrescriptionsWithEhr({
    fullPrescriptions: patientPrescriptions,
    record: patientRecord,
    doctors,
  });

  const savedNotesForSession = selectedDoctorAppt?.consultationNotes || [];
  const displayedTimer = room.callState === "connected" ? room.callSeconds : sessionSeconds;

  const isConsultationLocked = Boolean(hasJoined && !sessionClosed && !isPhysicalSession);

  const doctorControls =
    pastList.length > 0 && !isConsultationLocked ? (
      <button
        type="button"
        className="vb-btn-outline-rect"
        style={{ fontSize: "0.78rem", padding: "0.32rem 0.68rem" }}
        onClick={() => setHistoryOpen(true)}
      >
        <History size={13} /> History ({pastList.length})
      </button>
    ) : null;

  return (
    <PortalLayout mode="patient" consultationLocked={isConsultationLocked}>
      {actionFeedback && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #86efac",
            color: "#166534",
            padding: "0.48rem 0.85rem",
            borderRadius: 10,
            fontSize: "0.8rem",
            fontWeight: 600,
            marginBottom: "0.6rem",
            flexShrink: 0,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>{actionFeedback}</span>
          <button type="button" onClick={() => setActionFeedback("")} style={{ border: "none", background: "transparent", cursor: "pointer", color: "#166534" }}>
            <X size={14} />
          </button>
        </div>
      )}

      {/* Stage 1: Loading or No Upcoming/Selected Appointment */}
      {loadingAppts && appointments.length === 0 ? (
        <TeleconsultStageSkeleton />
      ) : !selectedDoctorAppt ? (
        <div
          className="vb-card"
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            padding: "2rem",
            gap: "0.9rem",
          }}
        >
          <div style={{ width: 64, height: 64, borderRadius: 18, background: "#e0f6f8", color: "#0b848c", display: "grid", placeItems: "center" }}>
            <Video size={30} />
          </div>
          <h2 style={{ color: "#0C2454", margin: 0 }}>No Scheduled Consultations</h2>
          <p style={{ color: "#526a88", fontSize: "0.92rem", maxWidth: 440, margin: 0 }}>
            Book a Video, Audio, or Chat consultation with a doctor to join a live Telemedicine session.
          </p>
          {rejectedLatest && (
            <div style={{ fontSize: "0.82rem", color: "#b91c1c" }}>
              Last request with {rejectedLatest.doctorName} was declined (Refund issued).
            </div>
          )}
          {cancelledLatest && !rejectedLatest && (
            <div style={{ fontSize: "0.82rem", color: "#9a3412" }}>
              Appointment with {cancelledLatest.doctorName} was cancelled (Refund processed).
            </div>
          )}
          <div style={{ display: "flex", gap: "0.65rem", marginTop: "0.3rem" }}>
            <Link to="/patient/find-doctors" className="vb-btn-primary-rect">
              Find Doctors &amp; Book
            </Link>
            {pastList.length > 0 && (
              <button type="button" className="vb-btn-outline-rect" onClick={() => setHistoryOpen(true)}>
                <History size={15} /> View History ({pastList.length})
              </button>
            )}
          </div>
        </div>
      ) : isPhysicalSession ? (
        /* Physical In-Clinic Visit View */
        <TeleconsultPhysicalView
          mode="patient"
          appointment={selectedDoctorAppt}
          doctorName={activeDoctorName}
          doctorSpecialty={doctorSpecialty}
          doctorAvatarId={doctorVisual.id}
          onReschedule={() => openRescheduleModal(selectedDoctorAppt)}
          onCancel={() => handleCancelUpcoming(selectedDoctorAppt)}
          cancelBusy={cancelBusy}
          onViewEhr={() => navigate("/patient/dashboard")}
          headerExtra={doctorControls}
        />
      ) : availability.isLocked && !hasJoined ? (
        /* Stage 2: Consultation Locked Screen */
        <TeleconsultLockedView
          mode="patient"
          appointment={selectedDoctorAppt}
          doctorName={activeDoctorName}
          doctorSpecialty={doctorSpecialty}
          doctorAvatarId={doctorVisual.id}
          countdownHms={availability.countdownHms}
          startTimeLabel={availability.startTimeLabel}
          reason={availability.reason}
          onReschedule={() => openRescheduleModal(selectedDoctorAppt)}
          onCancel={() => handleCancelUpcoming(selectedDoctorAppt)}
          cancelBusy={cancelBusy}
          headerExtra={doctorControls}
        />
      ) : !hasJoined && !sessionClosed ? (
        /* Stage 3: Ready to Start + Booked Mode Confirmation + Device Check */
        <TeleconsultReadyView
          mode="patient"
          appointment={
            selectedDoctorAppt
              ? { ...selectedDoctorAppt, lockOverridden: effectiveLockOverridden }
              : selectedDoctorAppt
          }
          selectedMode={chosenMode}
          onJoinConsultation={handleJoinConsultation}
          doctorName={activeDoctorName}
          doctorSpecialty={doctorSpecialty}
          doctorAvatarId={doctorVisual.id}
          onReschedule={() => openRescheduleModal(selectedDoctorAppt)}
          onCancel={() => handleCancelUpcoming(selectedDoctorAppt)}
          cancelBusy={cancelBusy}
          headerExtra={doctorControls}
        />
      ) : (
        /* Stage 4: Active Consultation Room */
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: "0.72rem", overflow: "hidden" }}>
          {/* Active Session Status Bar matching Reference Header */}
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
                  background: sessionClosed ? "#f1f5f9" : "#dcfce7",
                  color: sessionClosed ? "#334155" : "#0f766e",
                  padding: "0.34rem 0.85rem",
                  borderRadius: 9999,
                  fontSize: "0.82rem",
                  fontWeight: 700,
                }}
              >
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: sessionClosed ? "#64748b" : "#16a34a" }} />
                <span>
                  {sessionClosed ? "Consultation Completed" : "Consultation in Progress"}
                </span>
                <span style={{ fontWeight: 500, fontSize: "0.76rem", opacity: 0.85 }}>
                  • {activeDoctorName} ({doctorSpecialty})
                </span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
              {doctorControls}
              <div
                style={{
                  background: "#dcfce7",
                  border: "1px solid #bbf7d0",
                  borderRadius: 9999,
                  padding: "0.3rem 0.8rem",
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
                  <div style={{ fontSize: "0.62rem", color: "#4e6785", fontWeight: 600 }}>Session Time</div>
                </div>
              </div>
              {selectedDoctorAppt?.status === "Confirmed" && !sessionClosed && (
                <button
                  type="button"
                  disabled={endBusy}
                  onClick={() => setConfirmEndTarget(selectedDoctorAppt)}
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

          {sessionClosed && (
            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                color: "#166534",
                borderRadius: 12,
                padding: "0.48rem 0.9rem",
                fontSize: "0.8rem",
                fontWeight: 700,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexShrink: 0,
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <CheckCircle2 size={15} /> Consultation Completed — Chat &amp; call session is closed.
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: "0.75rem", color: "#334155" }}>
                <Lock size={12} /> Payment finalized (₹{selectedDoctorAppt?.paymentAmount || 500})
              </span>
            </div>
          )}

          {/* Main Active Consultation Split Grid */}
          <div className="vb-tele-active-grid">
            {/* Left Main Column: Full-Height Live Video Stage */}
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
                        <DoctorAvatar id={doctorVisual.id} name={activeDoctorName} size={60} rounded="50%" />
                        <div>
                          <div style={{ fontSize: "1.08rem", fontWeight: 700, color: "#0C2454" }}>{activeDoctorName}</div>
                          <div style={{ fontSize: "0.82rem", color: "#526a88" }}>{doctorSpecialty}</div>
                          <div style={{ fontSize: "0.76rem", color: room.peerOnline ? "#15803d" : "#b45309", fontWeight: 700, marginTop: 2 }}>
                            ● {room.peerOnline ? "Doctor is online in chat" : "Waiting for doctor in chat"}
                          </div>
                        </div>
                      </div>
                      <span style={{ background: "#d8f5f1", color: "#0a8d86", borderRadius: 9999, padding: "0.3rem 0.78rem", fontSize: "0.78rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <MessageSquare size={14} /> Text Chat Consultation
                      </span>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.65rem", background: "#f8fcff", border: "1px solid #e1edf6", borderRadius: 12, padding: "0.85rem", fontSize: "0.82rem" }}>
                      <div>
                        <div style={{ fontSize: "0.72rem", color: "#526a88" }}>Appointment Date</div>
                        <strong style={{ color: "#0C2454" }}>{selectedDoctorAppt.dateLabel}</strong>
                      </div>
                      <div>
                        <div style={{ fontSize: "0.72rem", color: "#526a88" }}>Scheduled Slot</div>
                        <strong style={{ color: "#0C2454" }}>{selectedDoctorAppt.timeSlot}</strong>
                      </div>
                      <div>
                        <div style={{ fontSize: "0.72rem", color: "#526a88" }}>Consultation Mode</div>
                        <strong style={{ color: "#0a8d86" }}>Chat Only</strong>
                      </div>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                      <div style={{ fontSize: "0.8rem", color: "#526a88" }}>
                        Use the Chat panel on the right to message {activeDoctorName} in real time.
                      </div>
                    </div>
                  </div>
                ) : (
                  <LiveVideoCallStage
                    room={room}
                    remoteLabel={activeDoctorName}
                    localLabel="You"
                    remoteFallbackImg={doctorVisual.src}
                    localFallbackImg={user?.profilePhoto?.url || "/images/patient-siddhant.jpg"}
                    minHeight={280}
                    canStartCall={!sessionClosed && selectedDoctorAppt?.status !== "Pending"}
                    preferredCallMode={chosenMode}
                    showChatButton={chosenMode === "chat"}
                    onOpenChat={() => setActiveTab("chat")}
                    onEndConsultation={() => setConfirmEndTarget(selectedDoctorAppt)}
                    leaveLabel="Leave"
                  />
                )}
              </div>
            </div>

            {/* Right Column: Tabbed Clinical Notes / Prescription (Chat hidden during Video Call) */}
            <TeleconsultRightPanel
              role="patient"
              activeTab={activeTab}
              onTabChange={setActiveTab}
              showChatTab={chosenMode === "chat"}
              room={room}
              selfAvatarId="siddhant"
              peerAvatarId={doctorVisual.id}
              peerName={activeDoctorName}
              isSessionEnded={sessionClosed}
              chatText={chatText}
              onChatTextChange={setChatText}
              onSendChat={handleSendChat}
              savedNotes={savedNotesForSession}
              draftNoteText={notesText}
              onDraftNoteChange={setNotesText}
              onSaveNote={handleSaveNotes}
              savingNote={savingNote}
              noteToast={noteToast}
              prescriptions={combinedPrescriptions}
              onShowPdf={setPdfRx}
            />
          </div>
        </div>
      )}

      {/* History Modal (Preserves Consultation History Access cleanly in 100dvh) */}
      {historyOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(12,36,84,0.45)",
            display: "grid",
            placeItems: "center",
            padding: "1rem",
            zIndex: 115,
          }}
          onClick={() => setHistoryOpen(false)}
        >
          <div
            className="vb-card"
            style={{ width: "min(520px, 94vw)", padding: "1.25rem", display: "flex", flexDirection: "column", gap: "0.8rem" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, color: "#0C2454", display: "flex", alignItems: "center", gap: 7 }}>
                <History size={18} color="#0b848c" /> Consultation History ({pastList.length})
              </h3>
              <button type="button" onClick={() => setHistoryOpen(false)} style={{ border: "none", background: "#f1f5f9", borderRadius: 8, width: 30, height: 30, display: "grid", placeItems: "center", cursor: "pointer" }}>
                <X size={15} />
              </button>
            </div>
            {(() => {
              const HIST_PAGE_SIZE = 4;
              const totalHistPages = Math.max(1, Math.ceil(pastList.length / HIST_PAGE_SIZE));
              const safeHistPage = Math.min(historyPage, totalHistPages);
              const pagedHistory = pastList.slice(
                (safeHistPage - 1) * HIST_PAGE_SIZE,
                safeHistPage * HIST_PAGE_SIZE
              );
              return (
                <>
                  {pastList.length === 0 ? (
                    <div style={{ fontSize: "0.86rem", color: "#526a88", padding: "0.8rem 0" }}>
                      No completed consultations yet.
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                      {pagedHistory.map((item) => (
                        <div
                          key={item._id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "0.6rem 0.75rem",
                            borderRadius: 12,
                            background: "#f8fcff",
                            border: "1px solid #e6f0f8",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
                            <DoctorAvatar id={item.avatarId} name={item.doctorName} size={40} rounded="10px" />
                            <div>
                              <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "#0C2454" }}>{item.doctorName}</div>
                              <div style={{ fontSize: "0.75rem", color: "#526a88" }}>{item.dateLabel} • {item.timeSlot}</div>
                            </div>
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
                            <span style={{ fontSize: "0.71rem", fontWeight: 700, color: "#0b848c", background: "#e1f5f6", padding: "0.16rem 0.5rem", borderRadius: 9999 }}>
                              {item.mode}
                            </span>
                            <span style={{ fontSize: "0.69rem", fontWeight: 700, color: "#15803d" }}>
                              Completed (₹{item.paymentAmount || 500})
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <PaginationControls
                    page={safeHistPage}
                    totalPages={totalHistPages}
                    totalItems={pastList.length}
                    pageSize={HIST_PAGE_SIZE}
                    itemLabel="completed"
                    onPageChange={setHistoryPage}
                  />
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* End Consultation Confirmation Modal */}
      {confirmEndTarget && (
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
          onClick={() => setConfirmEndTarget(null)}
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
              Ending the consultation with <strong>{confirmEndTarget.doctorName}</strong> will:
            </p>
            <ul style={{ margin: "0 0 1rem 1.1rem", padding: 0, fontSize: "0.83rem", color: "#334155", lineHeight: 1.55 }}>
              <li>End the live chat and video/audio session for both patient and doctor.</li>
              <li>Mark Appointment #{confirmEndTarget.appointmentNumber || 1} as <strong>Completed</strong>.</li>
              <li>Finalize your payment (₹{confirmEndTarget.paymentAmount || 500}) as <strong>non-refundable</strong>.</li>
            </ul>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
              <button
                type="button"
                className="vb-btn-outline-rect"
                disabled={endBusy}
                onClick={() => setConfirmEndTarget(null)}
              >
                Keep Session Open
              </button>
              <button
                type="button"
                disabled={endBusy}
                onClick={() => handleEndConsultation(confirmEndTarget)}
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

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(12,36,84,0.45)",
            display: "grid",
            placeItems: "center",
            padding: "1rem",
            zIndex: 115,
          }}
          onClick={() => setRescheduleTarget(null)}
        >
          <form
            className="vb-card"
            style={{ width: "min(500px, 94vw)", maxHeight: "92vh", overflowY: "auto", padding: "1.4rem" }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleConfirmReschedule}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
              <h3>Reschedule Appointment (Free)</h3>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                style={{ border: "none", background: "#f1f5f9", borderRadius: 8, width: 30, height: 30, display: "grid", placeItems: "center", cursor: "pointer" }}
              >
                <X size={15} />
              </button>
            </div>
            <p style={{ fontSize: "0.83rem", color: "#526a88", marginBottom: "0.9rem" }}>
              {rescheduleTarget.doctorName} · {rescheduleTarget.mode}. No extra payment required.
            </p>

            {rescheduleError && (
              <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", padding: "0.5rem 0.75rem", borderRadius: 8, fontSize: "0.82rem", marginBottom: "0.75rem" }}>
                {rescheduleError}
              </div>
            )}

            <div style={{ marginBottom: "0.85rem" }}>
              <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 5, color: "#0C2454" }}>
                Select New Date
              </label>
              <BookingCalendar
                selectedIso={rescheduleDateIso}
                onSelect={(iso) => {
                  setRescheduleDateIso(iso);
                  setRescheduleSlotMode("preset");
                  setRescheduleSlot(BOOKING_TIME_SLOTS[0]);
                  setRescheduleError("");
                  setRescheduleNextOffer("");
                }}
              />
            </div>

            <div style={{ marginBottom: "0.85rem" }}>
              <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 5, color: "#0C2454" }}>
                Select New Time Slot
              </label>
              {(() => {
                const now = new Date();
                const conflict = findConflictingBooking(rescheduleSlot, rescheduleBookedSlots);
                const pastSlot = Boolean(
                  rescheduleSlot && isSlotInPast(rescheduleSlot, rescheduleDateIso, now)
                );
                const nextOpen = findNextAvailableSlot(
                  rescheduleSlot || BOOKING_TIME_SLOTS[0],
                  rescheduleBookedSlots,
                  rescheduleDateIso,
                  now
                );
                const minTime24 =
                  rescheduleDateIso === toLocalIsoDate(now)
                    ? formatMinutes24h(Math.min(23 * 60 + 59, getCurrentLocalMinutes(now) + 1))
                    : undefined;
                return (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                    <select
                      value={rescheduleSlotMode === "custom" ? CUSTOM_SLOT_OPTION : rescheduleSlot}
                      onChange={(e) => {
                        const val = e.target.value;
                        setRescheduleError("");
                        setRescheduleNextOffer("");
                        if (val === CUSTOM_SLOT_OPTION) {
                          setRescheduleSlotMode("custom");
                          const candidate = buildCustomSlotLabel(rescheduleCustomTime, 30);
                          if (
                            candidate &&
                            !findConflictingBooking(candidate, rescheduleBookedSlots) &&
                            !isSlotInPast(candidate, rescheduleDateIso, now)
                          ) {
                            setRescheduleSlot(candidate);
                          } else {
                            const openNext = findNextAvailableSlot(
                              candidate || BOOKING_TIME_SLOTS[0],
                              rescheduleBookedSlots,
                              rescheduleDateIso,
                              now
                            );
                            if (openNext) {
                              const range = parseSlotRange(openNext);
                              if (range) setRescheduleCustomTime(formatMinutes24h(range.startMinutes));
                              setRescheduleSlot(openNext);
                            } else {
                              setRescheduleSlot(candidate);
                            }
                          }
                        } else {
                          setRescheduleSlotMode("preset");
                          setRescheduleSlot(val);
                        }
                      }}
                      style={{ width: "100%", padding: "0.6rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                    >
                      {BOOKING_TIME_SLOTS.map((slot) => {
                        const booked = Boolean(findConflictingBooking(slot, rescheduleBookedSlots));
                        const passed = isSlotInPast(slot, rescheduleDateIso, now);
                        return (
                          <option key={slot} value={slot} disabled={booked || passed}>
                            {booked
                              ? `${slot} (Already Booked)`
                              : passed
                              ? `${slot} (Time Passed)`
                              : slot}
                          </option>
                        );
                      })}
                      <option value={CUSTOM_SLOT_OPTION}>+ Custom Time Slot...</option>
                    </select>

                    {rescheduleSlotMode === "custom" && (
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <input
                          type="time"
                          min={minTime24}
                          value={rescheduleCustomTime}
                          onChange={(e) => {
                            const nextTime = e.target.value;
                            setRescheduleCustomTime(nextTime);
                            setRescheduleError("");
                            setRescheduleNextOffer("");
                            setRescheduleSlot(buildCustomSlotLabel(nextTime, 30));
                          }}
                          style={{
                            flex: 1,
                            padding: "0.45rem 0.6rem",
                            borderRadius: 8,
                            border: pastSlot || conflict ? "1.5px solid #dc2626" : "1px solid #cbdbe8",
                            fontSize: "0.84rem",
                          }}
                        />
                        <span style={{ fontSize: "0.76rem", fontWeight: 700, color: pastSlot || conflict ? "#b91c1c" : "#0b848c" }}>
                          {rescheduleSlot}
                        </span>
                      </div>
                    )}

                    {(pastSlot || conflict || rescheduleNextOffer) && (
                      <div style={{ background: pastSlot ? "#fef2f2" : "#fff7ed", border: pastSlot ? "1px solid #fecaca" : "1px solid #fed7aa", color: pastSlot ? "#b91c1c" : "#9a3412", borderRadius: 8, padding: "0.45rem 0.65rem", fontSize: "0.76rem", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                        <span>
                          {pastSlot
                            ? `${rescheduleSlot} has already passed. ${nextOpen ? `Next upcoming: ${nextOpen}` : "Pick tomorrow's date."}`
                            : conflict
                            ? `${rescheduleSlot} conflicts with ${conflict}. Next available: ${nextOpen || "Pick another date"}`
                            : `Next available slot: ${rescheduleNextOffer}`}
                        </span>
                        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                          {(nextOpen || rescheduleNextOffer) && (
                            <button
                              type="button"
                              onClick={() => applyRescheduleSlotChoice(nextOpen || rescheduleNextOffer)}
                              style={{ border: "none", background: "#0a8d86", color: "#fff", borderRadius: 6, padding: "0.22rem 0.55rem", fontSize: "0.73rem", fontWeight: 700, cursor: "pointer" }}
                            >
                              Use {nextOpen || rescheduleNextOffer}
                            </button>
                          )}
                          {pastSlot && (
                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleDateIso(getTomorrowIso(now));
                                setRescheduleSlotMode("preset");
                                setRescheduleSlot(BOOKING_TIME_SLOTS[0]);
                                setRescheduleError("");
                              }}
                              style={{ border: "1px solid #0a8d86", background: "#fff", color: "#07635e", borderRadius: 6, padding: "0.2rem 0.5rem", fontSize: "0.73rem", fontWeight: 700, cursor: "pointer" }}
                            >
                              Tomorrow
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 5, color: "#0C2454" }}>
                Reason for Rescheduling *
              </label>
              <textarea
                rows={2}
                required
                placeholder="e.g. Work meeting conflict, travel delay..."
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
                style={{ width: "100%", padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8", fontSize: "0.85rem" }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.65rem" }}>
              <button type="button" className="vb-btn-outline-rect" onClick={() => setRescheduleTarget(null)}>
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  rescheduleBusy ||
                  !rescheduleSlot ||
                  isSlotInPast(rescheduleSlot, rescheduleDateIso) ||
                  Boolean(findConflictingBooking(rescheduleSlot, rescheduleBookedSlots))
                }
                className="vb-btn-primary-rect"
                style={{
                  opacity:
                    rescheduleSlot &&
                    !isSlotInPast(rescheduleSlot, rescheduleDateIso) &&
                    !findConflictingBooking(rescheduleSlot, rescheduleBookedSlots)
                      ? 1
                      : 0.55,
                }}
              >
                <Calendar size={14} /> {rescheduleBusy ? "Rescheduling..." : "Confirm Reschedule"}
              </button>
            </div>
          </form>
        </div>
      )}

      <PrescriptionPdfModal prescription={pdfRx} onClose={() => setPdfRx(null)} />
    </PortalLayout>
  );
}
