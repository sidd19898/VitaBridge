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
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { DoctorAvatar } from "../components/DoctorAvatar";
import { LiveVideoCallStage } from "../components/LiveVideoCallStage";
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
  const [patientChosenMode, setPatientChosenMode] = useState(location.state?.preferredMode || "");
  const [activeTab, setActiveTab] = useState("chat");
  const [chatText, setChatText] = useState("");
  const [notesText, setNotesText] = useState(
    "• Monitor temperature twice daily\n• Share consultation notes with your doctor"
  );
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelFeedback, setCancelFeedback] = useState("");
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
        setCancelFeedback(
          `Cancelled Appt #${appt.appointmentNumber || 1}. Full refund of ₹${refundAmt} processed. Slot automatically assigned to ${res.promotedAppointment.patientName} (next in queue).`
        );
      } else {
        setCancelFeedback(
          `Cancelled appointment with ${appt.doctorName}. Full refund of ₹${refundAmt} processed.`
        );
      }
      setTimeout(() => setCancelFeedback(""), 7500);
    } finally {
      setCancelBusy(false);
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
    appointments.find((a) => a.doctorName === activeDoctorName) ||
    upcoming;
  const doctorVisual = getDoctorFallbackImg(selectedDoctorAppt?.avatarId, activeDoctorName);
  const patientCode = user?.patientCode || "P00128";
  const roomId = buildTeleconsultRoomId(patientCode, activeDoctorName);
  const bookedApptMode = (selectedDoctorAppt?.mode || "").toLowerCase().includes("chat")
    ? "chat"
    : "video";
  const effectiveInitialMode = patientChosenMode || bookedApptMode;

  const room = useTeleconsultRoom({
    roomId,
    patientCode,
    doctorName: activeDoctorName,
    userName: user?.name || "Siddhant Angane",
    role: "patient",
    initialMode: effectiveInitialMode,
  });

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [room.messages.length, room.typingUser]);

  async function handleSendChat(e) {
    e.preventDefault();
    if (!chatText.trim()) return;
    const text = chatText;
    setChatText("");
    await room.sendMessage(text);
  }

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
            <Video size={24} color="#0b848c" />
          </div>
          <div>
            <h1 className="vb-page-title">Telemedicine</h1>
            <p className="vb-page-subtitle">
              Consult with your doctor in real time via WebRTC video, audio, or live chat.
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

            {cancelFeedback && (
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
                {cancelFeedback}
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
                        {(upcoming.mode || "").toLowerCase().includes("physical") ||
                        (upcoming.mode || "").toLowerCase().includes("person") ? (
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
                            : upcoming.paymentStatus === "Refunded"
                            ? `Refunded (₹${upcoming.refundAmount || 500})`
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

                {upcoming.status === "Pending" && (
                  <p style={{ fontSize: "0.8rem", color: "#b45309", marginBottom: "0.65rem" }}>
                    Waiting for {upcoming.doctorName} to accept your request before consultation and EHR access begins.
                  </p>
                )}

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.55rem" }}>
                  <Link to="/patient/find-doctors" className="vb-btn-outline-rect" style={{ justifyContent: "center", fontSize: "0.78rem" }}>
                    <Calendar size={14} /> Reschedule
                  </Link>
                  <button
                    type="button"
                    disabled={cancelBusy}
                    onClick={() => handleCancelUpcoming(upcoming)}
                    className="vb-btn-outline-rect"
                    style={{ justifyContent: "center", color: "#dc2626", borderColor: "#fecaca", fontSize: "0.78rem" }}
                  >
                    <XCircle size={14} /> {cancelBusy ? "Cancelling..." : "Cancel"}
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
                        const isChatAppt = (upcoming.mode || "").toLowerCase().includes("chat");
                        const nextMode = isChatAppt ? "chat" : "video";
                        setPatientChosenMode(nextMode);
                        room.changeSessionMode(nextMode);
                        if (!isChatAppt) {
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
              <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#0b848c" }}>View All →</span>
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
                    <button type="button" className="vb-btn-outline-rect" style={{ fontSize: "0.78rem" }}>
                      View Details
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Patient-Selected Session (Either Video Call OR Chat Session) */}
        <div className="vb-card" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
          {/* Patient Session Type Switcher */}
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
            <div style={{ fontSize: "0.84rem", fontWeight: 700, color: "#0C2454" }}>
              Consultation Mode
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              {[
                { id: "video", label: "Video Call Session", icon: Video },
                { id: "chat", label: "Chat Session", icon: MessageSquare },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = room.sessionMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setPatientChosenMode(opt.id);
                      room.changeSessionMode(opt.id);
                      if (opt.id === "chat") setActiveTab("chat");
                    }}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "0.4rem 0.85rem",
                      borderRadius: 9999,
                      border: active ? "1.5px solid #0a8d86" : "1px solid #cbdbe8",
                      background: active ? "#0a8d86" : "#ffffff",
                      color: active ? "#ffffff" : "#334155",
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <Icon size={14} /> {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {room.sessionMode === "video" ? (
            <>
              <LiveVideoCallStage
                room={room}
                remoteLabel={activeDoctorName}
                localLabel={user?.name ? `${user.name.split(" ")[0]} (You)` : "You"}
                remoteFallbackImg={doctorVisual.src}
                localFallbackImg={user?.profilePhoto?.url || "/images/patient-siddhant.jpg"}
                minHeight={300}
                canStartCall={!(selectedDoctorAppt?.status === "Pending" && activeDoctorName === upcoming?.doctorName)}
                splitRatio="1.6fr 1fr"
              />
              <div style={{ padding: "0.95rem 1.2rem" }}>
                <div style={{ fontSize: "0.84rem", fontWeight: 700, color: "#0C2454", marginBottom: "0.45rem" }}>
                  Personal Consultation Notes
                </div>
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
                  Clinical Notes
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
                      maxHeight: 360,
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
                      placeholder={`Message ${activeDoctorName}...`}
                      value={chatText}
                      onChange={(e) => {
                        setChatText(e.target.value);
                        room.notifyTyping();
                      }}
                      style={{ border: "none", outline: "none", flex: 1, background: "transparent", fontSize: "0.9rem" }}
                    />
                    <button type="submit" className="vb-btn-primary-rect" style={{ padding: "0.55rem 0.85rem" }}>
                      <Send size={15} />
                    </button>
                  </form>
                </>
              ) : (
                <textarea
                  rows={8}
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
          fontSize: "0.88rem",
          color: "#1e3a6e",
        }}
      >
        <Info size={18} color="#0b848c" />
        <span>
          <strong>In-Chat Clinical Workflow:</strong> Doctors can access your EHR and generate e-prescriptions during the consultation.
        </span>
      </div>
    </PortalLayout>
  );
}
