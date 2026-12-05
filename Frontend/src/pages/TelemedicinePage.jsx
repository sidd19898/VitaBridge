import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Video,
  MessageSquare,
  ShieldCheck,
  Calendar,
  Clock,
  Star,
  CheckCircle2,
  Send,
  Paperclip,
  Info,
  History,
  Building2,
  MapPin,
  Hash,
  XCircle,
  Sparkles,
  Save,
  FileText,
  X,
  PhoneOff,
  Lock,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { DoctorAvatar } from "../components/DoctorAvatar";
import { LiveVideoCallStage } from "../components/LiveVideoCallStage";
import {
  BookingCalendar,
  formatAppointmentDateLabel,
  toLocalIsoDate,
} from "../components/BookingCalendar";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { buildTeleconsultRoomId, useTeleconsultRoom } from "../hooks/useTeleconsultRoom";

function getDoctorFallbackImg(avatarId = "meera", doctorName = "") {
  const lower = (avatarId || doctorName).toLowerCase();
  if (lower.includes("rajesh")) return { id: "rajesh", src: "/images/doctor-rajesh.jpg" };
  if (lower.includes("priya")) return { id: "priya", src: "/images/doctor-priya.jpg" };
  return { id: "meera", src: "/images/doctor-meera.jpg" };
}

export function TelemedicinePage() {
  const { user } = useAuth();
  const location = useLocation();
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [manualDoctorName, setManualDoctorName] = useState("");
  const [activeTab, setActiveTab] = useState("chat");
  const [chatText, setChatText] = useState("");
  const [notesText, setNotesText] = useState(
    "• Monitor temperature twice daily\n• Share consultation notes with your doctor"
  );
  const [savingNote, setSavingNote] = useState(false);
  const [noteToast, setNoteToast] = useState("");
  const [selectedSavedNote, setSelectedSavedNote] = useState(null);

  const [cancelBusy, setCancelBusy] = useState(false);
  const [endBusy, setEndBusy] = useState(false);
  const [confirmEndTarget, setConfirmEndTarget] = useState(null);
  const [actionFeedback, setActionFeedback] = useState("");

  // Reschedule modal state (no re-payment required)
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDateIso, setRescheduleDateIso] = useState(() => toLocalIsoDate(new Date()));
  const [rescheduleSlot, setRescheduleSlot] = useState("11:00 AM – 11:30 AM");
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [rescheduleBusy, setRescheduleBusy] = useState(false);
  const [rescheduleError, setRescheduleError] = useState("");

  const chatEndRef = useRef(null);

  function loadAppointments() {
    api
      .getAppointments({ patientCode: user?.patientCode || "" })
      .then((res) => {
        const all = res.data || [];
        const currentName = (user?.name || "").toLowerCase().trim();
        const mine = currentName
          ? all.filter((a) => (a.patientName || "").toLowerCase().trim() === currentName)
          : all;
        setAppointments(mine);
      })
      .catch(() => {});
  }

  useEffect(() => {
    loadAppointments();
    api
      .getDoctors()
      .then((res) => setDoctors(res.data || []))
      .catch(() => {});
  }, [user?.name, user?.patientCode]);

  async function handleCancelUpcoming(appt) {
    if (!appt?._id) return;
    setCancelBusy(true);
    try {
      const res = await api.cancelAppointment(appt._id, {
        patientCode: user?.patientCode || "P00128",
      });
      loadAppointments();
      const refundAmt = res.refundAmount ?? appt.paymentAmount ?? 500;
      if (res.promotedAppointment) {
        setActionFeedback(
          `Cancelled Appt #${appt.appointmentNumber || 1}. Full refund of ₹${refundAmt} processed. Slot automatically assigned to ${res.promotedAppointment.patientName} (next in queue).`
        );
      } else {
        setActionFeedback(
          `Cancelled appointment with ${appt.doctorName}. Full refund of ₹${refundAmt} processed.`
        );
      }
      setTimeout(() => setActionFeedback(""), 7500);
    } finally {
      setCancelBusy(false);
    }
  }

  function openRescheduleModal(appt) {
    setRescheduleTarget(appt);
    setRescheduleDateIso(
      appt.dateIso && appt.dateIso >= toLocalIsoDate(new Date())
        ? appt.dateIso
        : toLocalIsoDate(new Date())
    );
    setRescheduleSlot(appt.timeSlot || "11:00 AM – 11:30 AM");
    setRescheduleReason("");
    setRescheduleError("");
  }

  async function handleConfirmReschedule(e) {
    e.preventDefault();
    if (!rescheduleTarget) return;
    if (!rescheduleReason.trim()) {
      setRescheduleError("Please enter a reason for rescheduling.");
      return;
    }
    setRescheduleBusy(true);
    setRescheduleError("");
    try {
      const nextLabel = formatAppointmentDateLabel(rescheduleDateIso);
      const res = await api.rescheduleAppointment(rescheduleTarget._id, {
        patientCode: user?.patientCode || "P00128",
        dateIso: rescheduleDateIso,
        dateLabel: nextLabel,
        timeSlot: rescheduleSlot,
        reason: rescheduleReason.trim(),
      });
      loadAppointments();
      setRescheduleTarget(null);
      setActionFeedback(
        `Appointment rescheduled to ${nextLabel} · ${rescheduleSlot} (No extra payment needed). ${res.data?.doctorName || "Your doctor"} has been notified.`
      );
      setTimeout(() => setActionFeedback(""), 7500);
    } catch (err) {
      setRescheduleError(err.message || "Could not reschedule appointment.");
    } finally {
      setRescheduleBusy(false);
    }
  }

  const upcoming =
    appointments.find((a) => a.status === "Confirmed") ||
    appointments.find((a) => a.status === "Pending") ||
    null;

  const rejectedLatest = appointments.find((a) => a.status === "Rejected") || null;
  const cancelledLatest = appointments.find((a) => a.status === "Cancelled") || null;
  const pastList = appointments.filter((a) => a.status === "Completed");

  const defaultDoctorName = upcoming?.doctorName || pastList[0]?.doctorName || "Dr. Meera Sharma";
  const activeDoctorName = manualDoctorName || defaultDoctorName;
  const doctorOptions = [
    ...new Set([
      defaultDoctorName,
      ...appointments.map((a) => a.doctorName),
      ...doctors.map((d) => d.name),
    ].filter(Boolean)),
  ];
  const selectedDoctorAppt =
    appointments.find(
      (a) => a.doctorName === activeDoctorName && a.status === "Confirmed"
    ) ||
    appointments.find((a) => a.doctorName === activeDoctorName && a.status === "Pending") ||
    appointments.find((a) => a.doctorName === activeDoctorName) ||
    upcoming;

  const doctorVisual = getDoctorFallbackImg(selectedDoctorAppt?.avatarId, activeDoctorName);
  const patientCode = user?.patientCode || "P00128";
  const roomId = buildTeleconsultRoomId(patientCode, activeDoctorName);

  const apptModeStr = (selectedDoctorAppt?.mode || location.state?.preferredMode || "").toLowerCase();
  const isPhysicalSession =
    apptModeStr.includes("physical") || apptModeStr.includes("person");
  const isChatSession = !isPhysicalSession && apptModeStr.includes("chat");
  const lockedSessionMode = isChatSession ? "chat" : "video";

  const room = useTeleconsultRoom({
    roomId,
    patientCode,
    doctorName: activeDoctorName,
    userName: user?.name || "Siddhant Angane",
    role: "patient",
    initialMode: lockedSessionMode,
  });

  useEffect(() => {
    if (room.sessionMode !== lockedSessionMode) {
      room.changeSessionMode(lockedSessionMode);
    }
    if (lockedSessionMode === "chat") {
      setActiveTab("chat");
    }
  }, [lockedSessionMode]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [room.messages.length, room.typingUser]);

  useEffect(() => {
    if (!room.sessionEndedInfo) return;
    loadAppointments();
    if (room.sessionEndedInfo.endedBy === "doctor") {
      setActionFeedback(
        `${room.sessionEndedInfo.endedByName || "Your doctor"} ended the consultation. The appointment is Completed and payment is finalized (non-refundable).`
      );
    }
  }, [room.sessionEndedInfo]);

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
      setActionFeedback(
        `Consultation with ${appt.doctorName} ended and marked Completed. Chat & video session closed; payment finalized (non-refundable).`
      );
      setTimeout(() => setActionFeedback(""), 8000);
    } catch (err) {
      setActionFeedback(err.message || "Could not end consultation right now.");
    } finally {
      setEndBusy(false);
    }
  }

  async function handleSendChat(e) {
    e.preventDefault();
    if (!chatText.trim()) return;
    const text = chatText;
    setChatText("");
    await room.sendMessage(text);
  }

  async function handleSaveNotes() {
    if (!notesText.trim()) return;
    const targetAppt = selectedDoctorAppt || upcoming;
    if (!targetAppt?._id) {
      setNoteToast("Book an appointment first to save notes against it.");
      setTimeout(() => setNoteToast(""), 4000);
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
        setAppointments((prev) =>
          prev.map((a) => (a._id === res.data._id ? res.data : a))
        );
        const latestSaved = res.data.consultationNotes?.[0];
        if (latestSaved) setSelectedSavedNote({ ...latestSaved, appt: res.data });
      }
      setNoteToast("Consultation note saved with session details!");
      setTimeout(() => setNoteToast(""), 4500);
    } finally {
      setSavingNote(false);
    }
  }

  const savedNotesForSession = selectedDoctorAppt?.consultationNotes || [];
  const isSelectedSessionCompleted =
    selectedDoctorAppt?.status === "Completed" || Boolean(room.sessionEndedInfo);

  return (
    <PortalLayout mode="patient">
      <div className="vb-page-header">
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: "#dff4f6",
              display: "grid",
              placeItems: "center",
            }}
          >
            {isPhysicalSession ? (
              <Building2 size={24} color="#0b848c" />
            ) : isChatSession ? (
              <MessageSquare size={24} color="#0b848c" />
            ) : (
              <Video size={24} color="#0b848c" />
            )}
          </div>
          <div>
            <h1 className="vb-page-title">Telemedicine &amp; Consultations</h1>
            <p className="vb-page-subtitle">
              {isPhysicalSession
                ? "Physical clinic visit details, queue tracking, and free rescheduling."
                : isChatSession
                ? "Live clinical chat session, saved notes, and appointment management."
                : "Live WebRTC video call consultation, saved notes, and appointment management."}
            </p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
          {doctorOptions.length > 0 && (
            <select
              value={activeDoctorName}
              onChange={(e) => setManualDoctorName(e.target.value)}
              style={{
                border: "1px solid #cbdbe8",
                borderRadius: 10,
                padding: "0.45rem 0.75rem",
                fontSize: "0.86rem",
                color: "#0C2454",
                background: "#fff",
              }}
            >
              {doctorOptions.map((docName) => (
                <option key={docName} value={docName}>
                  {docName}
                </option>
              ))}
            </select>
          )}
          <div className="vb-security-pill">
            <ShieldCheck size={17} color="#0b848c" />
            <div>
              <strong>{room.socketConnected ? "Live Server Connected" : "Connecting..."}</strong>
              <div style={{ fontSize: "0.75rem" }}>
                {room.peerOnline ? `${activeDoctorName} is online` : `Waiting for ${activeDoctorName}`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Two-Column Consultation Layout */}
      <div className="vb-split-tele">
        {/* Left: Upcoming + History */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <div className="vb-card" style={{ padding: "1.2rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", marginBottom: "1rem" }}>
              <Calendar size={19} color="#0b848c" />
              <h3 style={{ fontSize: "1.08rem" }}>Upcoming Consultation</h3>
            </div>

            {actionFeedback && (
              <div
                style={{
                  background: "#ecfdf5",
                  border: "1px solid #86efac",
                  color: "#166534",
                  padding: "0.6rem 0.85rem",
                  borderRadius: 10,
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  marginBottom: "0.85rem",
                }}
              >
                {actionFeedback}
              </div>
            )}

            {!upcoming ? (
              <div style={{ textAlign: "center", padding: "1.1rem 0.5rem", color: "#526a88" }}>
                <p style={{ fontSize: "0.88rem", marginBottom: "0.85rem" }}>
                  No upcoming consultations scheduled yet.
                </p>
                <Link to="/patient/find-doctors" className="vb-btn-primary-rect">
                  Find Doctors &amp; Book
                </Link>
              </div>
            ) : (
              <>
                <div style={{ display: "flex", gap: "0.9rem", alignItems: "flex-start", marginBottom: "1rem" }}>
                  <DoctorAvatar id={upcoming.avatarId} name={upcoming.doctorName} size={76} rounded="16px" />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem" }}>
                      <div>
                        <h4 style={{ fontSize: "1.08rem" }}>{upcoming.doctorName}</h4>
                        <div style={{ fontSize: "0.85rem", color: "#526a88" }}>{upcoming.doctorSpecialty}</div>
                      </div>
                      <span
                        style={{
                          background: upcoming.status === "Pending" ? "#fef3c7" : "#dcfce7",
                          color: upcoming.status === "Pending" ? "#b45309" : "#15803d",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          padding: "0.24rem 0.65rem",
                          borderRadius: 9999,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        {upcoming.status === "Pending" ? <Clock size={12} /> : <CheckCircle2 size={12} />}
                        {upcoming.status === "Pending" ? "Pending Approval" : upcoming.status}
                      </span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "0.84rem", margin: "0.35rem 0 0.5rem" }}>
                      <Star size={14} fill="#f59e0b" color="#f59e0b" />
                      <strong>{upcoming.doctorRating}</strong>
                      <span style={{ color: "#526a88" }}>({upcoming.doctorReviews})</span>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "0.28rem", fontSize: "0.84rem", color: "#274166" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Calendar size={14} color="#0b848c" /> {upcoming.dateLabel}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Clock size={14} color="#0b848c" /> {upcoming.timeSlot}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        {(upcoming.mode || "").toLowerCase().includes("physical") ? (
                          <Building2 size={14} color="#0b848c" />
                        ) : (
                          <Video size={14} color="#0b848c" />
                        )}{" "}
                        {upcoming.mode}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Hash size={14} color="#0b848c" />
                        <span>
                          <strong>Appt #{upcoming.appointmentNumber || 1}</strong> ·{" "}
                          {upcoming.isWaitlisted || (upcoming.queuePosition || 1) > 1
                            ? `Queue #${upcoming.queuePosition}`
                            : "Queue #1 (Slot Assigned)"}
                        </span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <MapPin size={14} color="#0b848c" />
                        <span>{upcoming.clinicAddress || upcoming.clinicName || "Apollo Clinic, Andheri, Mumbai"}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#075b67", fontWeight: 600 }}>
                        <Clock size={14} color="#0b848c" />
                        <span>Reach clinic by: {upcoming.estimatedReachTime || "15 min prior"}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <CheckCircle2 size={14} color="#10b981" />
                        <span>
                          <strong>Payment:</strong>{" "}
                          {upcoming.paymentStatus === "Accepted"
                            ? `Payment Accepted (₹${upcoming.paymentAmount || 500})`
                            : `Paid ₹${upcoming.paymentAmount || 500}`}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {upcoming.promotedFromWaitlist && !upcoming.isWaitlisted && (
                  <div
                    style={{
                      background: "#dcfce7",
                      color: "#166534",
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      padding: "0.45rem 0.7rem",
                      borderRadius: 8,
                      marginBottom: "0.65rem",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Sparkles size={14} /> Promoted from Queue — This slot is now yours!
                  </div>
                )}

                {upcoming.rescheduledReason && (
                  <div
                    style={{
                      background: "#eef8fc",
                      border: "1px solid #cce7ee",
                      color: "#075b67",
                      fontSize: "0.78rem",
                      padding: "0.45rem 0.7rem",
                      borderRadius: 8,
                      marginBottom: "0.65rem",
                    }}
                  >
                    <strong>Rescheduled:</strong> {upcoming.rescheduledReason}
                  </div>
                )}

                {upcoming.status === "Pending" && (
                  <p style={{ fontSize: "0.8rem", color: "#b45309", marginBottom: "0.65rem" }}>
                    Waiting for {upcoming.doctorName} to accept your request before consultation and EHR access begins.
                  </p>
                )}

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(115px, 1fr))", gap: "0.55rem" }}>
                  <button
                    type="button"
                    className="vb-btn-outline-rect"
                    style={{ justifyContent: "center", fontSize: "0.78rem" }}
                    onClick={() => openRescheduleModal(upcoming)}
                  >
                    <Calendar size={14} /> Reschedule
                  </button>
                  <button
                    type="button"
                    disabled={cancelBusy}
                    onClick={() => handleCancelUpcoming(upcoming)}
                    className="vb-btn-outline-rect"
                    style={{ justifyContent: "center", color: "#dc2626", borderColor: "#fecaca", fontSize: "0.78rem" }}
                  >
                    <XCircle size={14} /> {cancelBusy ? "Cancelling..." : "Cancel & Refund"}
                  </button>
                  {(upcoming.mode || "").toLowerCase().includes("physical") ||
                  (upcoming.mode || "").toLowerCase().includes("person") ? (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 5,
                        background: "#e0f2fe",
                        color: "#0369a1",
                        borderRadius: 10,
                        fontWeight: 700,
                        fontSize: "0.78rem",
                        padding: "0.45rem 0.5rem",
                      }}
                    >
                      <Building2 size={14} /> In-Clinic Visit
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="vb-btn-primary-rect"
                      style={{ justifyContent: "center", opacity: upcoming.status === "Pending" ? 0.55 : 1, fontSize: "0.78rem" }}
                      disabled={upcoming.status === "Pending"}
                      onClick={() => {
                        if (!(upcoming.mode || "").toLowerCase().includes("chat")) {
                          room.startCall("video");
                        } else {
                          setActiveTab("chat");
                        }
                      }}
                    >
                      {(upcoming.mode || "").toLowerCase().includes("chat") ? (
                        <>
                          <MessageSquare size={14} /> Open Chat
                        </>
                      ) : (
                        <>
                          <Video size={14} /> Join Call
                        </>
                      )}
                    </button>
                  )}
                  {upcoming.status === "Confirmed" && (
                    <button
                      type="button"
                      disabled={endBusy}
                      onClick={() => setConfirmEndTarget(upcoming)}
                      style={{
                        gridColumn: "1 / -1",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        padding: "0.52rem 0.85rem",
                        borderRadius: 10,
                        border: "1px solid #fecaca",
                        background: "#fef2f2",
                        color: "#b91c1c",
                        fontWeight: 700,
                        fontSize: "0.81rem",
                        cursor: "pointer",
                      }}
                    >
                      <PhoneOff size={14} /> Meeting Over? End Consultation &amp; Close Session
                    </button>
                  )}
                </div>
              </>
            )}
            {!upcoming && rejectedLatest && (
              <p style={{ fontSize: "0.82rem", color: "#b91c1c", marginTop: "0.65rem", textAlign: "center" }}>
                Your request with {rejectedLatest.doctorName} was declined. Full refund of ₹
                {rejectedLatest.refundAmount || rejectedLatest.paymentAmount || 500} issued.
              </p>
            )}
            {!upcoming && !rejectedLatest && cancelledLatest && (
              <p style={{ fontSize: "0.82rem", color: "#9a3412", marginTop: "0.65rem", textAlign: "center" }}>
                Your appointment with {cancelledLatest.doctorName} was cancelled. Full refund of ₹
                {cancelledLatest.refundAmount || cancelledLatest.paymentAmount || 500} processed.
              </p>
            )}
          </div>

          {/* Consultation History */}
          <div className="vb-card" style={{ padding: "1.2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <History size={18} color="#0b848c" />
                <h3 style={{ fontSize: "1.05rem" }}>Consultation History</h3>
              </div>
              <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#0b848c" }}>
                {pastList.length} Completed
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {pastList.length === 0 ? (
                <div style={{ fontSize: "0.86rem", color: "#526a88", padding: "0.5rem 0" }}>
                  No past consultations yet.
                </div>
              ) : (
                pastList.map((item) => (
                  <div
                    key={item._id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "0.65rem 0.75rem",
                      borderRadius: 12,
                      background: "#f8fcff",
                      border: "1px solid #e6f0f8",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <DoctorAvatar id={item.avatarId} name={item.doctorName} size={46} rounded="10px" />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.94rem", color: "#0C2454" }}>
                          {item.doctorName}
                        </div>
                        <div style={{ fontSize: "0.8rem", color: "#526a88" }}>{item.doctorSpecialty}</div>
                        <div style={{ fontSize: "0.76rem", color: "#64748b" }}>
                          {item.dateLabel} • {item.timeSlot}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                      <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#0b848c", background: "#e1f5f6", padding: "0.2rem 0.6rem", borderRadius: 9999 }}>
                        {item.mode}
                      </span>
                      <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#15803d", display: "inline-flex", alignItems: "center", gap: 3 }}>
                        <Lock size={11} /> Completed · Non-Refundable (₹{item.paymentAmount || 500})
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Strict Mode-Specific Consultation Panel (Physical OR Video OR Chat Only) */}
        <div className="vb-card" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.75rem",
              padding: "0.75rem 1.1rem",
              background: "#f4fafd",
              borderBottom: "1px solid #e1edf5",
              flexWrap: "wrap",
            }}
          >
            <div style={{ fontSize: "0.86rem", fontWeight: 700, color: "#0C2454" }}>
              Booked Consultation Mode
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "0.35rem 0.85rem",
                  borderRadius: 9999,
                  background: isPhysicalSession ? "#e0f2fe" : "#0a8d86",
                  color: isPhysicalSession ? "#0369a1" : "#ffffff",
                  fontSize: "0.8rem",
                  fontWeight: 700,
                }}
              >
                {isPhysicalSession ? (
                  <>
                    <Building2 size={14} /> Physical Consultation (In-Clinic)
                  </>
                ) : isChatSession ? (
                  <>
                    <MessageSquare size={14} /> Chat Session Only
                  </>
                ) : (
                  <>
                    <Video size={14} /> Video Call Session Only
                  </>
                )}
              </span>
              {selectedDoctorAppt?.status === "Confirmed" && !isSelectedSessionCompleted && (
                <button
                  type="button"
                  disabled={endBusy}
                  onClick={() => setConfirmEndTarget(selectedDoctorAppt)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    padding: "0.35rem 0.78rem",
                    borderRadius: 9999,
                    border: "1px solid #fecaca",
                    background: "#fef2f2",
                    color: "#b91c1c",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <PhoneOff size={13} /> End Session
                </button>
              )}
            </div>
          </div>

          {isSelectedSessionCompleted && (
            <div
              style={{
                background: "#f0fdf4",
                borderBottom: "1px solid #bbf7d0",
                color: "#166534",
                padding: "0.65rem 1.1rem",
                fontSize: "0.82rem",
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.5rem",
                flexWrap: "wrap",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <CheckCircle2 size={15} /> Consultation Completed — Chat &amp; Video session is closed.
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: "0.76rem", color: "#475569" }}>
                <Lock size={12} /> Payment finalized (₹{selectedDoctorAppt?.paymentAmount || 500} · Non-refundable)
              </span>
            </div>
          )}

          {isPhysicalSession ? (
            <div style={{ padding: "1.35rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div
                style={{
                  background: "#eef8fc",
                  border: "1px solid #cbe7f2",
                  borderRadius: 14,
                  padding: "1.1rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", marginBottom: "0.85rem" }}>
                  <DoctorAvatar id={doctorVisual.id} name={activeDoctorName} size={60} rounded="14px" />
                  <div>
                    <h3 style={{ fontSize: "1.1rem", color: "#0C2454" }}>{activeDoctorName}</h3>
                    <div style={{ fontSize: "0.84rem", color: "#4a6482" }}>
                      Physical In-Clinic Visit · Appt #{selectedDoctorAppt?.appointmentNumber || 1}
                    </div>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem", fontSize: "0.84rem", color: "#0C2454" }}>
                  <div><strong>Date:</strong> {selectedDoctorAppt?.dateLabel}</div>
                  <div><strong>Slot:</strong> {selectedDoctorAppt?.timeSlot}</div>
                  <div><strong>Queue Position:</strong> #{selectedDoctorAppt?.queuePosition || 1}</div>
                  <div><strong>Reach Clinic By:</strong> {selectedDoctorAppt?.estimatedReachTime || "15 min prior"}</div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <strong>Clinic Address:</strong> {selectedDoctorAppt?.clinicAddress || selectedDoctorAppt?.clinicName}
                  </div>
                </div>
              </div>

              <div>
                <div style={{ fontSize: "0.86rem", fontWeight: 700, color: "#0C2454", marginBottom: "0.45rem" }}>
                  Personal Visit Notes
                </div>
                <textarea
                  rows={4}
                  value={notesText}
                  onChange={(e) => setNotesText(e.target.value)}
                  style={{
                    width: "100%",
                    border: "1px solid #d5e3ef",
                    borderRadius: 10,
                    padding: "0.65rem 0.75rem",
                    fontSize: "0.86rem",
                    lineHeight: 1.45,
                  }}
                />
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.55rem" }}>
                  <span style={{ fontSize: "0.78rem", color: "#15803d", fontWeight: 600 }}>{noteToast}</span>
                  <button type="button" disabled={savingNote} onClick={handleSaveNotes} className="vb-btn-primary-rect" style={{ fontSize: "0.8rem" }}>
                    <Save size={14} /> {savingNote ? "Saving..." : "Save Notes"}
                  </button>
                </div>
              </div>
            </div>
          ) : !isChatSession ? (
            <>
              <LiveVideoCallStage
                room={room}
                remoteLabel={activeDoctorName}
                localLabel={user?.name ? `${user.name.split(" ")[0]} (You)` : "You"}
                remoteFallbackImg={doctorVisual.src}
                localFallbackImg={user?.profilePhoto?.url || "/images/patient-siddhant.jpg"}
                minHeight={310}
                canStartCall={
                  !isSelectedSessionCompleted &&
                  !(selectedDoctorAppt?.status === "Pending" && activeDoctorName === upcoming?.doctorName)
                }
                splitRatio="1fr 1fr"
              />
              <div style={{ padding: "0.95rem 1.2rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.45rem" }}>
                  <span style={{ fontSize: "0.84rem", fontWeight: 700, color: "#0C2454" }}>
                    Video Consultation Notes
                  </span>
                  <button
                    type="button"
                    disabled={savingNote}
                    onClick={handleSaveNotes}
                    className="vb-btn-primary-rect"
                    style={{ fontSize: "0.76rem", padding: "0.35rem 0.75rem" }}
                  >
                    <Save size={13} /> {savingNote ? "Saving..." : "Save Notes"}
                  </button>
                </div>
                {noteToast && (
                  <div style={{ fontSize: "0.78rem", color: "#15803d", fontWeight: 600, marginBottom: 6 }}>
                    {noteToast}
                  </div>
                )}
                <textarea
                  rows={3}
                  value={notesText}
                  onChange={(e) => setNotesText(e.target.value)}
                  style={{
                    width: "100%",
                    border: "1px solid #d5e3ef",
                    borderRadius: 10,
                    padding: "0.65rem 0.75rem",
                    fontSize: "0.86rem",
                    lineHeight: 1.45,
                  }}
                />
              </div>
            </>
          ) : (
            /* Chat & Clinical Notes Area (Chat Session Mode Only) */
            <div style={{ padding: "1rem 1.2rem", flex: 1, display: "flex", flexDirection: "column" }}>
              <div className="vb-tabs" style={{ marginBottom: "0.75rem" }}>
                <button
                  type="button"
                  className={`vb-tab${activeTab === "chat" ? " active" : ""}`}
                  onClick={() => setActiveTab("chat")}
                >
                  Live Chat
                </button>
                <button
                  type="button"
                  className={`vb-tab${activeTab === "notes" ? " active" : ""}`}
                  onClick={() => setActiveTab("notes")}
                >
                  Consultation Notes
                </button>
              </div>

              {activeTab === "chat" ? (
                <>
                  <div
                    className="vb-ehr-scroll"
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.65rem",
                      flex: 1,
                      minHeight: 280,
                      maxHeight: 350,
                      marginBottom: "0.85rem",
                    }}
                  >
                    {room.messages.length === 0 ? (
                      <div style={{ color: "#64748b", fontSize: "0.86rem", padding: "0.75rem 0.25rem" }}>
                        No messages yet. Start chatting live with {activeDoctorName}.
                      </div>
                    ) : (
                      room.messages.map((m, idx) => {
                        const isMine = m.senderRole === "patient";
                        return (
                          <div
                            key={m._id || idx}
                            style={{
                              display: "flex",
                              justifyContent: isMine ? "flex-end" : "flex-start",
                              alignItems: "flex-end",
                              gap: "0.5rem",
                            }}
                          >
                            {!isMine && <DoctorAvatar id={doctorVisual.id} size={30} rounded="50%" />}
                            <div
                              style={{
                                background: isMine ? "#dff6f7" : "#f1f6fb",
                                padding: "0.6rem 0.9rem",
                                borderRadius: 12,
                                maxWidth: "75%",
                                fontSize: "0.88rem",
                              }}
                            >
                              {!isMine && (
                                <div style={{ fontWeight: 700, fontSize: "0.76rem", color: "#0C2454", marginBottom: 2 }}>
                                  {m.senderName || activeDoctorName}
                                </div>
                              )}
                              <div>{m.text}</div>
                            </div>
                            <span style={{ fontSize: "0.72rem", color: "#64748b" }}>{m.timeLabel || ""}</span>
                          </div>
                        );
                      })
                    )}
                    {room.typingUser && (
                      <div style={{ fontSize: "0.78rem", color: "#0a8d86", fontStyle: "italic" }}>
                        {room.typingUser} is typing...
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  <form
                    onSubmit={handleSendChat}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.55rem",
                      border: "1px solid #d5e3ef",
                      borderRadius: 12,
                      padding: "0.35rem 0.45rem 0.35rem 0.85rem",
                      background: "#f8fcff",
                    }}
                  >
                    <Paperclip size={18} color="#4e6785" />
                    <input
                      type="text"
                      disabled={isSelectedSessionCompleted}
                      placeholder={
                        isSelectedSessionCompleted
                          ? "Consultation completed — chat session ended"
                          : `Message ${activeDoctorName}...`
                      }
                      value={chatText}
                      onChange={(e) => {
                        setChatText(e.target.value);
                        room.notifyTyping();
                      }}
                      style={{ border: "none", outline: "none", flex: 1, background: "transparent", fontSize: "0.9rem" }}
                    />
                    <button
                      type="submit"
                      disabled={isSelectedSessionCompleted}
                      className="vb-btn-primary-rect"
                      style={{ padding: "0.55rem 0.85rem", opacity: isSelectedSessionCompleted ? 0.5 : 1 }}
                    >
                      <Send size={15} />
                    </button>
                  </form>
                </>
              ) : (
                <div>
                  <textarea
                    rows={6}
                    value={notesText}
                    onChange={(e) => setNotesText(e.target.value)}
                    style={{
                      width: "100%",
                      border: "1px solid #d5e3ef",
                      borderRadius: 12,
                      padding: "0.75rem",
                      fontSize: "0.9rem",
                      lineHeight: 1.5,
                    }}
                  />
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.6rem" }}>
                    <span style={{ fontSize: "0.78rem", color: "#15803d", fontWeight: 600 }}>{noteToast}</span>
                    <button type="button" disabled={savingNote} onClick={handleSaveNotes} className="vb-btn-primary-rect" style={{ fontSize: "0.8rem" }}>
                      <Save size={14} /> {savingNote ? "Saving..." : "Save Notes"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Saved Consultation Notes Section (Clickable on Same Page) */}
          {savedNotesForSession.length > 0 && (
            <div style={{ borderTop: "1px solid #e1edf5", padding: "0.9rem 1.2rem", background: "#f9fcff" }}>
              <div style={{ fontSize: "0.83rem", fontWeight: 700, color: "#0C2454", marginBottom: "0.55rem", display: "flex", alignItems: "center", gap: 6 }}>
                <FileText size={15} color="#0b848c" />
                Saved Notes ({selectedDoctorAppt?.mode} · {selectedDoctorAppt?.dateLabel})
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", marginBottom: selectedSavedNote ? "0.65rem" : 0 }}>
                {savedNotesForSession.map((n, idx) => {
                  const active = selectedSavedNote?._id ? selectedSavedNote._id === n._id : idx === 0 && selectedSavedNote?.text === n.text;
                  return (
                    <button
                      key={n._id || idx}
                      type="button"
                      onClick={() => setSelectedSavedNote({ ...n, appt: selectedDoctorAppt })}
                      style={{
                        border: active ? "1.5px solid #0b848c" : "1px solid #cbdbe8",
                        background: active ? "#e1f5f6" : "#ffffff",
                        color: "#0C2454",
                        borderRadius: 9,
                        padding: "0.35rem 0.65rem",
                        fontSize: "0.77rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {n.authorRole === "doctor" ? "Doctor" : "Your"} Note · {new Date(n.savedAt || Date.now()).toLocaleDateString()}
                    </button>
                  );
                })}
              </div>
              {selectedSavedNote && (
                <div
                  style={{
                    background: "#ffffff",
                    border: "1px solid #d5e6f2",
                    borderRadius: 10,
                    padding: "0.7rem 0.85rem",
                    fontSize: "0.83rem",
                    color: "#274166",
                  }}
                >
                  <div style={{ fontWeight: 700, color: "#075b67", fontSize: "0.77rem", marginBottom: 4 }}>
                    {selectedSavedNote.appt?.doctorName} · {selectedSavedNote.mode || selectedSavedNote.appt?.mode} ·{" "}
                    {selectedSavedNote.appt?.dateLabel} ({selectedSavedNote.appt?.timeSlot})
                  </div>
                  <div style={{ whiteSpace: "pre-line", lineHeight: 1.5 }}>{selectedSavedNote.text}</div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Clinical Workflow Banner */}
      <div
        style={{
          background: "#e6f4f7",
          border: "1px solid #cce7ee",
          borderRadius: 12,
          padding: "0.75rem 1rem",
          display: "flex",
          alignItems: "center",
          gap: "0.65rem",
          marginTop: "1.1rem",
          color: "#1e3a6e",
          fontSize: "0.88rem",
        }}
      >
        <Info size={18} color="#0b848c" />
        <span>
          Your session view automatically matches your booked consultation type. Rescheduling is free and notifies your doctor immediately.
        </span>
      </div>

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
            zIndex: 115,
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
              If your meeting with <strong>{confirmEndTarget.doctorName}</strong> is over, ending the consultation will:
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

      {/* Reschedule Modal (No Additional Payment) */}
      {rescheduleTarget && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(12,36,84,0.45)",
            display: "grid",
            placeItems: "center",
            padding: "1rem",
            zIndex: 110,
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
              {rescheduleTarget.doctorName} · {rescheduleTarget.mode}. Your existing payment (₹
              {rescheduleTarget.paymentAmount || 500}) remains valid — no extra payment required.
            </p>

            {rescheduleError && (
              <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", padding: "0.5rem 0.75rem", borderRadius: 8, fontSize: "0.82rem", marginBottom: "0.75rem" }}>
                {rescheduleError}
              </div>
            )}

            <div style={{ marginBottom: "0.85rem" }}>
              <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 5, color: "#0C2454" }}>
                Select New Date (Past dates disabled)
              </label>
              <BookingCalendar selectedIso={rescheduleDateIso} onSelect={setRescheduleDateIso} />
            </div>

            <div style={{ marginBottom: "0.85rem" }}>
              <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 5, color: "#0C2454" }}>
                Select New Time Slot
              </label>
              <select
                value={rescheduleSlot}
                onChange={(e) => setRescheduleSlot(e.target.value)}
                style={{ width: "100%", padding: "0.6rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
              >
                <option>11:00 AM – 11:30 AM</option>
                <option>4:00 PM – 4:30 PM</option>
                <option>6:30 PM – 7:00 PM</option>
              </select>
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 700, marginBottom: 5, color: "#0C2454" }}>
                Reason for Rescheduling *
              </label>
              <textarea
                rows={2}
                required
                placeholder="e.g. Work meeting conflict, travel delay, or symptom timing update..."
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
                style={{ width: "100%", padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8", fontSize: "0.85rem" }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.65rem" }}>
              <button type="button" className="vb-btn-outline-rect" onClick={() => setRescheduleTarget(null)}>
                Cancel
              </button>
              <button type="submit" disabled={rescheduleBusy} className="vb-btn-primary-rect">
                <Calendar size={14} /> {rescheduleBusy ? "Rescheduling..." : "Confirm Reschedule"}
              </button>
            </div>
          </form>
        </div>
      )}
    </PortalLayout>
  );
}
