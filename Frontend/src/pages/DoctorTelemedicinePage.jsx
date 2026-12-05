import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Send, FilePlus2, ClipboardList, Video, MessageSquare } from "lucide-react";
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
  const [bookedMode, setBookedMode] = useState("video");
  const [chatTab, setChatTab] = useState("chat");
  const [chatText, setChatText] = useState("");
  const [notes, setNotes] = useState("");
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
    const draft = getConsultationDraft(selectedPatient.patientCode);
    setNotes(
      draft.clinicalNotes ||
        "Checking symptoms, vitals, and clinical history during teleconsultation."
    );
    api
      .getAppointments({
        doctorName: currentDoctorName,
        patientCode: selectedPatient.patientCode,
      })
      .then((res) => {
        const list = res.data || [];
        const active = list.find((a) => a.status === "Confirmed") || list[0];
        if (active?.mode) {
          setBookedMode(active.mode.toLowerCase().includes("chat") ? "chat" : "video");
        } else {
          setBookedMode("video");
        }
      })
      .catch(() => {});
  }, [selectedPatient?.patientCode, currentDoctorName]);

  const activePatientCode = selectedPatient?.patientCode || "";
  const roomId = activePatientCode
    ? buildTeleconsultRoomId(activePatientCode, currentDoctorName)
    : "";

  const room = useTeleconsultRoom({
    roomId,
    patientCode: activePatientCode,
    doctorName: currentDoctorName,
    userName: currentDoctorName,
    role: "doctor",
    initialMode: bookedMode,
  });

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [room.messages.length, room.typingUser]);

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
            {room.sessionMode === "chat" ? <MessageSquare size={14} /> : <Video size={14} />}
            {room.sessionMode === "chat" ? "Chat Session" : "Video Call Session"}
          </span>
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
        </div>
      </div>

      {!selectedPatient ? (
        <div className="vb-card" style={{ padding: "2rem", textAlign: "center", color: "#526a88" }}>
          No accepted patients yet. Accept an incoming appointment request on Consultations first to start a live video or chat session.
        </div>
      ) : (
        <>
          {room.sessionMode === "video" && (
            <div style={{ marginBottom: "1.15rem" }}>
              <LiveVideoCallStage
                room={room}
                remoteLabel={`${selectedPatient.name} (${selectedPatient.patientCode})`}
                localLabel={currentDoctorName}
                remoteFallbackImg="/images/patient-siddhant.jpg"
                localFallbackImg={doctorVisual.src}
                minHeight={360}
                splitRatio="1fr 1fr"
              />
            </div>
          )}

          {/* Mode-Specific Panel (Notes-only in Video Mode; Live Chat + Notes in Chat Mode) */}
          <div className="vb-split-doc-tele">
            {room.sessionMode === "video" ? (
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
                    <textarea
                      rows={8}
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
                        marginBottom: "0.75rem",
                        fontSize: "0.88rem",
                      }}
                    />
                  )}
                </div>

                {chatTab === "chat" && (
                  <form onSubmit={handleSend} style={{ display: "flex", gap: "0.6rem" }}>
                    <input
                      type="text"
                      placeholder={`Message ${selectedPatient.name}...`}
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
                    <button type="submit" className="vb-btn-primary-rect" style={{ padding: "0.6rem 1rem" }}>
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
                          room.sessionMode === "chat"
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
    </PortalLayout>
  );
}
