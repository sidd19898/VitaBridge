import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Send,
  FilePlus2,
  ClipboardList,
  Video,
  MessageSquare,
  Building2,
  MapPin,
  Clock,
  Hash,
  Calendar,
  Save,
  CheckCircle2,
  FileText,
  PhoneOff,
  Lock,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { DoctorAvatar } from "../components/DoctorAvatar";
import { LiveVideoCallStage } from "../components/LiveVideoCallStage";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { getActiveDoctorName } from "../utils/doctorUtils";
import { getConsultationDraft, updateConsultationDraft } from "../utils/consultationDraft";
import { buildTeleconsultRoomId, useTeleconsultRoom } from "../hooks/useTeleconsultRoom";

function getDoctorVisual(doctorName = "") {
  const lower = doctorName.toLowerCase();
  if (lower.includes("rajesh")) return { id: "rajesh", src: "/images/doctor-rajesh.jpg" };
  if (lower.includes("priya")) return { id: "priya", src: "/images/doctor-priya.jpg" };
  return { id: "meera", src: "/images/doctor-meera.jpg" };
}

export function DoctorTelemedicinePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentDoctorName = getActiveDoctorName(user);
  const doctorVisual = getDoctorVisual(currentDoctorName);

  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(location.state?.patient || null);
  const [activeAppt, setActiveAppt] = useState(null);
  const [bookedMode, setBookedMode] = useState(() => {
    const pref = String(location.state?.preferredMode || "").toLowerCase();
    if (pref.includes("physical")) return "physical";
    if (pref.includes("chat")) return "chat";
    return "video";
  });
  const [chatTab, setChatTab] = useState("chat");
  const [chatText, setChatText] = useState("");
  const [notes, setNotes] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [savedNoteMsg, setSavedNoteMsg] = useState("");
  const [viewingSavedNote, setViewingSavedNote] = useState(null);
  const [endBusy, setEndBusy] = useState(false);
  const [confirmEndModal, setConfirmEndModal] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    api
      .getRecords("", currentDoctorName)
      .then((res) => {
        const list = res.data || [];
        setPatients(list);
        if (list.length) {
          const initial =
            (location.state?.patient?.patientCode &&
              list.find((p) => p.patientCode === location.state.patient.patientCode)) ||
            list.find((p) => p.patientCode === "P00128") ||
            list[0];
          setSelectedPatient(initial);
        } else {
          setSelectedPatient(null);
        }
      })
      .catch(() => {});
  }, [currentDoctorName]);

  useEffect(() => {
    if (!selectedPatient?.patientCode) return;
    setViewingSavedNote(null);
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
        const modeLower = String(active?.mode || location.state?.preferredMode || "").toLowerCase();
        if (modeLower.includes("physical") || modeLower.includes("person") || modeLower.includes("clinic")) {
          setBookedMode("physical");
        } else if (modeLower.includes("chat")) {
          setBookedMode("chat");
        } else {
          setBookedMode("video");
        }
      })
      .catch(() => {
        setActiveAppt(null);
      });
  }, [selectedPatient?.patientCode, currentDoctorName, location.state?.appointmentId, location.state?.preferredMode]);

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
    initialMode: bookedMode === "chat" ? "chat" : "video",
  });

  useEffect(() => {
    if (bookedMode === "chat" || bookedMode === "video") {
      room.changeSessionMode?.(bookedMode);
    }
  }, [bookedMode]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [room.messages.length, room.typingUser]);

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
    setSavedNoteMsg(
      `${room.sessionEndedInfo.endedByName || "Participant"} ended the consultation — session marked Completed.`
    );
  }, [room.sessionEndedInfo]);

  const isSessionEnded = activeAppt?.status === "Completed" || Boolean(room.sessionEndedInfo);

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
      setSavedNoteMsg("Consultation ended and marked Completed. Chat & video closed; payment finalized.");
    } catch (err) {
      setSavedNoteMsg(err.message || "Could not end consultation right now.");
    } finally {
      setEndBusy(false);
    }
  }

  async function handleSaveNotes() {
    if (!activeAppt?._id || !notes.trim()) return;
    setSavingNote(true);
    setSavedNoteMsg("");
    try {
      const modeLabel =
        bookedMode === "physical"
          ? "Physical Consultant"
          : bookedMode === "chat"
          ? "Chat Session"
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
        consultationMode: bookedMode === "chat" ? "Text/Chat" : bookedMode === "physical" ? "Physical Visit" : "Video",
      });
      setSavedNoteMsg("Clinical note saved to this consultation.");
      setTimeout(() => setSavedNoteMsg(""), 3500);
    } catch (err) {
      setSavedNoteMsg(err.message || "Could not save note right now.");
    } finally {
      setSavingNote(false);
    }
  }

  async function handleSend(e) {
    e.preventDefault();
    if (!chatText.trim() || !roomId) return;
    const text = chatText;
    setChatText("");
    await room.sendMessage(text);
  }

  return (
    <PortalLayout mode="doctor">
      <div className="vb-page-header" style={{ alignItems: "center" }}>
        <div>
          <h1 className="vb-page-title">Live Telemedicine</h1>
          <p className="vb-page-subtitle">
            {currentDoctorName} · Live WebRTC Video &amp; Real-Time Patient Chat
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
          {patients.length > 0 && (
            <select
              value={activePatientCode}
              onChange={(e) => {
                const next = patients.find((p) => p.patientCode === e.target.value);
                if (next) setSelectedPatient(next);
              }}
              style={{
                border: "1px solid #cbdbe8",
                borderRadius: 10,
                padding: "0.45rem 0.75rem",
                fontSize: "0.86rem",
                color: "#0C2454",
                background: "#fff",
              }}
            >
              {patients.map((p) => (
                <option key={p.patientCode} value={p.patientCode}>
                  {p.name} ({p.patientCode})
                </option>
              ))}
            </select>
          )}
          <span className="vb-security-pill-compact" style={{ background: "#e5f6f4", color: "#07635e", borderColor: "#b5ebe5" }}>
            {bookedMode === "physical" ? (
              <Building2 size={14} />
            ) : bookedMode === "chat" ? (
              <MessageSquare size={14} />
            ) : (
              <Video size={14} />
            )}
            {bookedMode === "physical"
              ? "Booked: Physical Visit"
              : bookedMode === "chat"
              ? "Booked: Chat Session"
              : "Booked: Video Call"}
          </span>
          {bookedMode !== "physical" && (
            <span className="vb-security-pill-compact">
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: "50%",
                  background: room.peerOnline ? "#16a34a" : "#f59e0b",
                }}
              />
              {room.peerOnline ? "Patient Online" : "Waiting for Patient"}
            </span>
          )}
        </div>
      </div>

      {!selectedPatient ? (
        <div className="vb-card" style={{ padding: "2rem", textAlign: "center", color: "#526a88" }}>
          No accepted patients yet. Accept an incoming appointment request on Consultations first to start a live video or chat session.
        </div>
      ) : (
        <>
          {isSessionEnded && (
            <div
              className="vb-card"
              style={{
                padding: "0.85rem 1.15rem",
                marginBottom: "1rem",
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                color: "#166534",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.6rem",
                fontWeight: 700,
                fontSize: "0.86rem",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <CheckCircle2 size={16} /> Consultation Completed — Chat &amp; Video session is closed.
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: "0.78rem", color: "#334155" }}>
                <Lock size={13} /> Payment finalized (non-refundable)
              </span>
            </div>
          )}

          {bookedMode === "video" && (
            <div style={{ marginBottom: "1.15rem" }}>
              <LiveVideoCallStage
                room={room}
                remoteLabel={`${selectedPatient.name} (${selectedPatient.patientCode})`}
                localLabel={currentDoctorName}
                remoteFallbackImg="/images/patient-siddhant.jpg"
                localFallbackImg={doctorVisual.src}
                minHeight={360}
                canStartCall={!isSessionEnded}
                splitRatio="1fr 1fr"
              />
            </div>
          )}

          {/* Mode-Specific Panel (Physical Clinic Visit / Video Notes / Live Chat) */}
          <div className="vb-split-doc-tele">
            {bookedMode === "physical" ? (
              <div className="vb-card" style={{ padding: "1.2rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem", flexWrap: "wrap" }}>
                  <h3 style={{ margin: 0, fontSize: "1.05rem", color: "#0C2454", display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Building2 size={18} color="#0A7D77" /> In-Person Clinic Consultation
                  </h3>
                  <span style={{ fontSize: "0.75rem", fontWeight: 700, background: "#e0f2fe", color: "#0369a1", padding: "0.2rem 0.6rem", borderRadius: 9999 }}>
                    No Video / Chat Needed
                  </span>
                </div>

                {activeAppt && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                      gap: "0.65rem",
                      background: "#f8fbfd",
                      border: "1px solid #d9e7f3",
                      borderRadius: 12,
                      padding: "0.85rem",
                      marginBottom: "0.95rem",
                      fontSize: "0.83rem",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "0.72rem", color: "#526a88" }}>Appointment #</div>
                      <strong style={{ color: "#0C2454", display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Hash size={13} color="#0A7D77" /> Appt #{activeAppt.appointmentNumber || 1}
                      </strong>
                    </div>
                    <div>
                      <div style={{ fontSize: "0.72rem", color: "#526a88" }}>Queue Status</div>
                      <strong style={{ color: activeAppt.isWaitlisted ? "#b45309" : "#15803d" }}>
                        {activeAppt.isWaitlisted ? `Waitlist #${activeAppt.queuePosition}` : "Queue #1 (Confirmed)"}
                      </strong>
                    </div>
                    <div>
                      <div style={{ fontSize: "0.72rem", color: "#526a88" }}>Schedule &amp; Reach Time</div>
                      <strong style={{ color: "#0C2454", display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Calendar size={13} color="#0A7D77" /> {activeAppt.dateLabel || activeAppt.dateIso} • {activeAppt.timeSlot}
                      </strong>
                      {activeAppt.estimatedReachTime && (
                        <div style={{ fontSize: "0.74rem", color: "#0b848c", display: "inline-flex", alignItems: "center", gap: 3, marginTop: 2 }}>
                          <Clock size={12} /> Reach: {activeAppt.estimatedReachTime}
                        </div>
                      )}
                    </div>
                    <div>
                      <div style={{ fontSize: "0.72rem", color: "#526a88" }}>Clinic Address</div>
                      <strong style={{ color: "#0C2454", display: "inline-flex", alignItems: "flex-start", gap: 4 }}>
                        <MapPin size={13} color="#0A7D77" style={{ marginTop: 2 }} />
                        <span>{activeAppt.clinicAddress || user?.clinicAddress || "VitaBridge Partner Clinic"}</span>
                      </strong>
                    </div>
                  </div>
                )}

                <h4 style={{ fontSize: "0.94rem", marginBottom: "0.45rem", color: "#0C2454" }}>
                  Visit Clinical Notes
                </h4>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNotes(val);
                    updateConsultationDraft(selectedPatient.patientCode, {
                      clinicalNotes: val,
                      consultationMode: "Physical Visit",
                    });
                  }}
                  style={{
                    width: "100%",
                    border: "1px solid #d5e3ef",
                    borderRadius: 10,
                    padding: "0.75rem",
                    fontSize: "0.88rem",
                  }}
                />
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "0.6rem", flexWrap: "wrap", gap: "0.5rem" }}>
                  <button
                    type="button"
                    className="vb-btn-primary-rect"
                    style={{ padding: "0.45rem 0.9rem", fontSize: "0.82rem" }}
                    disabled={savingNote || !activeAppt?._id}
                    onClick={handleSaveNotes}
                  >
                    <Save size={14} /> {savingNote ? "Saving..." : "Save Note"}
                  </button>
                  {savedNoteMsg && (
                    <span style={{ fontSize: "0.79rem", color: "#15803d", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <CheckCircle2 size={14} /> {savedNoteMsg}
                    </span>
                  )}
                </div>
              </div>
            ) : bookedMode === "video" ? (
              <div className="vb-card" style={{ padding: "1.15rem" }}>
                <h3 style={{ fontSize: "1.02rem", marginBottom: "0.55rem" }}>Consultation Clinical Notes</h3>
                <textarea
                  rows={5}
                  value={notes}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNotes(val);
                    updateConsultationDraft(selectedPatient.patientCode, {
                      clinicalNotes: val,
                      consultationMode: room.callMode === "audio" ? "Audio" : "Video",
                    });
                  }}
                  style={{
                    width: "100%",
                    border: "1px solid #d5e3ef",
                    borderRadius: 10,
                    padding: "0.75rem",
                    fontSize: "0.88rem",
                  }}
                />
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "0.6rem", flexWrap: "wrap", gap: "0.5rem" }}>
                  <button
                    type="button"
                    className="vb-btn-primary-rect"
                    style={{ padding: "0.45rem 0.9rem", fontSize: "0.82rem" }}
                    disabled={savingNote || !activeAppt?._id}
                    onClick={handleSaveNotes}
                  >
                    <Save size={14} /> {savingNote ? "Saving Notes..." : "Save Notes"}
                  </button>
                  {savedNoteMsg && (
                    <span style={{ fontSize: "0.79rem", color: "#15803d", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <CheckCircle2 size={14} /> {savedNoteMsg}
                    </span>
                  )}
                </div>

                {activeAppt?.consultationNotes?.length > 0 && (
                  <div style={{ marginTop: "0.85rem", borderTop: "1px solid #e6eff6", paddingTop: "0.75rem" }}>
                    <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#0C2454", marginBottom: "0.4rem" }}>
                      Saved Session Notes ({activeAppt.consultationNotes.length}) — click to inspect
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                      {activeAppt.consultationNotes.map((n, idx) => (
                        <button
                          key={n._id || idx}
                          type="button"
                          onClick={() => setViewingSavedNote(n)}
                          style={{
                            textAlign: "left",
                            border: "1px solid",
                            borderColor: viewingSavedNote === n ? "#0A7D77" : "#dbe7f2",
                            background: viewingSavedNote === n ? "#f0fdfa" : "#f8fbfd",
                            borderRadius: 9,
                            padding: "0.5rem 0.7rem",
                            cursor: "pointer",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.74rem", color: "#0b848c", fontWeight: 700 }}>
                            <span>{n.authorName || n.authorRole} ({n.mode || "Video Call"})</span>
                            <span>{n.savedAt ? new Date(n.savedAt).toLocaleString() : ""}</span>
                          </div>
                          <div style={{ fontSize: "0.82rem", color: "#1e293b", marginTop: 2 }}>
                            {n.text}
                          </div>
                        </button>
                      ))}
                    </div>
                    {viewingSavedNote && (
                      <div style={{ marginTop: "0.6rem", background: "#eef8f7", border: "1px solid #b5ebe5", borderRadius: 10, padding: "0.65rem 0.8rem", fontSize: "0.83rem", color: "#0C2454" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                          <strong style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <FileText size={14} color="#0A7D77" /> Saved Note ({viewingSavedNote.mode || "Video Call"})
                          </strong>
                          <button type="button" onClick={() => setNotes(viewingSavedNote.text || "")} style={{ border: "none", background: "transparent", color: "#0A7D77", fontWeight: 700, cursor: "pointer", fontSize: "0.76rem" }}>
                            Load into Editor
                          </button>
                        </div>
                        <div>{viewingSavedNote.text}</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="vb-card" style={{ padding: "1.15rem", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div>
                  <div className="vb-tabs">
                    <button
                      type="button"
                      className={`vb-tab${chatTab === "chat" ? " active" : ""}`}
                      onClick={() => setChatTab("chat")}
                    >
                      Live Chat
                    </button>
                    <button
                      type="button"
                      className={`vb-tab${chatTab === "notes" ? " active" : ""}`}
                      onClick={() => setChatTab("notes")}
                    >
                      Notes
                    </button>
                  </div>

                  {chatTab === "chat" ? (
                    <div
                      className="vb-ehr-scroll"
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.7rem",
                        minHeight: 280,
                        maxHeight: 360,
                        marginBottom: "0.9rem",
                      }}
                    >
                      {room.messages.length === 0 ? (
                        <div style={{ color: "#64748b", fontSize: "0.86rem", padding: "1rem 0.25rem" }}>
                          No messages yet in this chat session. Say hello to start consulting with {selectedPatient.name}.
                        </div>
                      ) : (
                        room.messages.map((m, idx) => {
                          const isMine = m.senderRole === "doctor";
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
                              {!isMine && <DoctorAvatar id="siddhant" size={30} rounded="50%" />}
                              <div
                                style={{
                                  background: isMine ? "#dff6f7" : "#f1f6fb",
                                  padding: "0.55rem 0.85rem",
                                  borderRadius: 12,
                                  maxWidth: "72%",
                                  fontSize: "0.88rem",
                                }}
                              >
                                {!isMine && (
                                  <div style={{ fontWeight: 700, fontSize: "0.75rem", color: "#0C2454", marginBottom: 2 }}>
                                    {m.senderName || selectedPatient.name}
                                  </div>
                                )}
                                <div>{m.text}</div>
                              </div>
                              {isMine && <DoctorAvatar id={doctorVisual.id} size={30} rounded="50%" />}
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
                  ) : (
                    <div>
                      <textarea
                        rows={7}
                        value={notes}
                        onChange={(e) => {
                          const val = e.target.value;
                          setNotes(val);
                          updateConsultationDraft(selectedPatient.patientCode, {
                            clinicalNotes: val,
                            consultationMode: "Text/Chat",
                          });
                        }}
                        style={{
                          width: "100%",
                          border: "1px solid #d5e3ef",
                          borderRadius: 10,
                          padding: "0.75rem",
                          marginBottom: "0.55rem",
                          fontSize: "0.88rem",
                        }}
                      />
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.6rem", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="vb-btn-primary-rect"
                          style={{ padding: "0.42rem 0.85rem", fontSize: "0.82rem" }}
                          disabled={savingNote || !activeAppt?._id}
                          onClick={handleSaveNotes}
                        >
                          <Save size={14} /> {savingNote ? "Saving..." : "Save Notes"}
                        </button>
                        {savedNoteMsg && (
                          <span style={{ fontSize: "0.78rem", color: "#15803d", fontWeight: 600 }}>
                            {savedNoteMsg}
                          </span>
                        )}
                      </div>
                      {activeAppt?.consultationNotes?.length > 0 && (
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                          {activeAppt.consultationNotes.map((n, idx) => (
                            <button
                              key={n._id || idx}
                              type="button"
                              onClick={() => setViewingSavedNote(n)}
                              style={{
                                textAlign: "left",
                                border: "1px solid #dbe7f2",
                                background: "#f8fbfd",
                                borderRadius: 8,
                                padding: "0.45rem 0.65rem",
                                cursor: "pointer",
                                fontSize: "0.8rem",
                              }}
                            >
                              <strong style={{ color: "#0b848c" }}>{n.authorName || n.authorRole}: </strong>
                              <span>{n.text}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {chatTab === "chat" && (
                  <form onSubmit={handleSend} style={{ display: "flex", gap: "0.6rem" }}>
                    <input
                      type="text"
                      disabled={isSessionEnded}
                      placeholder={
                        isSessionEnded
                          ? "Consultation completed — chat session closed"
                          : `Message ${selectedPatient.name}...`
                      }
                      value={chatText}
                      onChange={(e) => {
                        setChatText(e.target.value);
                        room.notifyTyping();
                      }}
                      style={{
                        flex: 1,
                        border: "1px solid #d5e3ef",
                        borderRadius: 10,
                        padding: "0.6rem 0.85rem",
                        fontSize: "0.9rem",
                      }}
                    />
                    <button
                      type="submit"
                      disabled={isSessionEnded}
                      className="vb-btn-primary-rect"
                      style={{ padding: "0.6rem 1rem", opacity: isSessionEnded ? 0.5 : 1 }}
                    >
                      <Send size={16} />
                    </button>
                  </form>
                )}
              </div>
            )}

            <div className="vb-card" style={{ padding: "1.25rem", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "0.85rem" }}>
              <div>
                <h3 style={{ fontSize: "1.05rem", marginBottom: "0.35rem" }}>Session Actions</h3>
                <p style={{ fontSize: "0.84rem", color: "#526a88" }}>
                  Notes sync directly to E-Prescriptions for {selectedPatient.name}.
                </p>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                {activeAppt && !isSessionEnded && ["Confirmed", "Pending"].includes(activeAppt.status) && (
                  <button
                    type="button"
                    disabled={endBusy}
                    onClick={() => setConfirmEndModal(true)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 7,
                      padding: "0.6rem 0.9rem",
                      borderRadius: 10,
                      border: "1px solid #fecaca",
                      background: "#fef2f2",
                      color: "#b91c1c",
                      fontWeight: 700,
                      fontSize: "0.86rem",
                      cursor: "pointer",
                    }}
                  >
                    <PhoneOff size={15} /> {endBusy ? "Ending Session..." : "Meeting Over · End Consultation"}
                  </button>
                )}
                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  style={{ justifyContent: "center" }}
                  onClick={() => navigate("/doctor/consultations")}
                >
                  <ClipboardList size={16} /> Open Consultations &amp; EHR
                </button>
                <button
                  type="button"
                  className="vb-btn-primary-rect"
                  style={{ justifyContent: "center" }}
                  onClick={() =>
                    navigate("/doctor/e-prescriptions", {
                      state: {
                        patient: selectedPatient,
                        diagnosis: getConsultationDraft(selectedPatient.patientCode).diagnosis,
                        clinicalNotes: notes,
                        consultationMode:
                          bookedMode === "physical"
                            ? "Physical Visit"
                            : bookedMode === "chat"
                            ? "Text/Chat"
                            : room.callMode === "audio"
                            ? "Audio"
                            : "Video",
                      },
                    })
                  }
                >
                  <FilePlus2 size={16} /> Generate e-Prescription
                </button>
              </div>
            </div>
          </div>
        </>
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
    </PortalLayout>
  );
}
