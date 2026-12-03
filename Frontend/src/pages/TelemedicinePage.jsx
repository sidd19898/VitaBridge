import { useEffect, useState } from "react";
import {
  Video,
  ShieldCheck,
  Calendar,
  Clock,
  Star,
  CheckCircle2,
  Mic,
  MicOff,
  VideoOff,
  MessageSquare,
  Maximize2,
  Settings,
  PhoneOff,
  Send,
  Paperclip,
  Info,
  History,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { DoctorAvatar } from "../components/DoctorAvatar";
import { api } from "../services/api";

export function TelemedicinePage() {
  const [appointments, setAppointments] = useState([]);
  const [activeTab, setActiveTab] = useState("chat");
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [chatText, setChatText] = useState("");
  const [notesText, setNotesText] = useState(
    "• Monitor temperature twice daily\n• Upload latest CBC report before follow-up"
  );
  const [messages, setMessages] = useState([
    { sender: "doctor", text: "Please share your latest lab report.", time: "4:00 PM" },
    { sender: "patient", text: "Sure, uploading now.", time: "4:01 PM" },
  ]);

  useEffect(() => {
    api.getAppointments().then((res) => setAppointments(res.data || [])).catch(() => {});
  }, []);

  const upcoming = appointments.find((a) => a.status === "Confirmed") || {
    doctorName: "Dr. Meera Sharma",
    doctorSpecialty: "General Physician",
    doctorRating: 4.8,
    doctorReviews: "1.2k reviews",
    avatarId: "meera",
    dateLabel: "Today, Mar 10, 2025",
    timeSlot: "4:00 PM – 4:30 PM",
    mode: "Video Consultation",
    status: "Confirmed",
  };

  const pastList = appointments.filter((a) => a.status === "Completed");

  function handleSendChat(e) {
    e.preventDefault();
    if (!chatText.trim()) return;
    setMessages((prev) => [
      ...prev,
      { sender: "patient", text: chatText.trim(), time: "4:05 PM" },
    ]);
    setChatText("");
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
            <p className="vb-page-subtitle">Consult with doctors remotely via video, audio or chat.</p>
          </div>
        </div>
        <div className="vb-security-pill">
          <ShieldCheck size={17} color="#0b848c" />
          <div>
            <strong>Secure &amp; Encrypted</strong>
            <div style={{ fontSize: "0.75rem" }}>Your consultation is private.</div>
          </div>
        </div>
      </div>

      {/* Main Two-Column Consultation Layout */}
      <div style={{ display: "grid", gridTemplateColumns: "0.92fr 1.25fr", gap: "1.25rem", marginBottom: "1rem" }}>
        {/* Left: Upcoming + History */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <div className="vb-card" style={{ padding: "1.2rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", marginBottom: "1rem" }}>
              <Calendar size={19} color="#0b848c" />
              <h3 style={{ fontSize: "1.08rem" }}>Upcoming Consultation</h3>
            </div>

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
                      background: "#dcfce7",
                      color: "#15803d",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      padding: "0.24rem 0.65rem",
                      borderRadius: 9999,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <CheckCircle2 size={12} /> {upcoming.status}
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
                    <Video size={14} color="#0b848c" /> {upcoming.mode}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <button type="button" className="vb-btn-outline-rect" style={{ justifyContent: "center" }}>
                <Calendar size={15} /> Reschedule
              </button>
              <button type="button" className="vb-btn-primary-rect" style={{ justifyContent: "center" }}>
                <Video size={15} /> Join Call
              </button>
            </div>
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
              {(pastList.length
                ? pastList
                : [
                    { _id: "1", doctorName: "Dr. Rajesh Kumar", doctorSpecialty: "Cardiologist", dateLabel: "Mar 2, 2025", timeSlot: "10:30 AM", avatarId: "rajesh" },
                    { _id: "2", doctorName: "Dr. Priya Nair", doctorSpecialty: "Dermatologist", dateLabel: "Feb 15, 2025", timeSlot: "2:00 PM", avatarId: "priya" },
                  ]
              ).map((item) => (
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
              ))}
            </div>
          </div>
        </div>

        {/* Right: Live Consultation & Chat */}
        <div className="vb-card" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
          {/* Video Call Frame */}
          <div style={{ background: "#141d26", color: "#ffffff", position: "relative" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "0.65rem 1rem",
                background: "rgba(15, 23, 34, 0.9)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.84rem", fontWeight: 600 }}>
                <span style={{ width: 9, height: 9, borderRadius: "50%", background: "#ef4444" }} />
                <span>Live Consultation • 12:34</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <button type="button" style={{ background: "#24313f", border: "none", color: "#fff", borderRadius: 8, padding: "0.35rem 0.5rem", cursor: "pointer" }}>
                  <Maximize2 size={14} />
                </button>
                <button type="button" style={{ background: "#24313f", border: "none", color: "#fff", borderRadius: 8, padding: "0.35rem 0.5rem", cursor: "pointer" }}>
                  <Settings size={14} />
                </button>
                <button
                  type="button"
                  style={{
                    background: "#dc2626",
                    border: "none",
                    color: "#fff",
                    borderRadius: 8,
                    padding: "0.35rem 0.75rem",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    cursor: "pointer",
                  }}
                >
                  <PhoneOff size={14} /> End Call
                </button>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1.65fr 1fr", height: 245, position: "relative" }}>
              <div style={{ position: "relative", overflow: "hidden" }}>
                <img
                  src="/images/doctor-meera.jpg"
                  alt="Dr. Meera Sharma"
                  style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center" }}
                />
                <span
                  style={{
                    position: "absolute",
                    left: 12,
                    bottom: 12,
                    background: "rgba(15, 23, 34, 0.72)",
                    padding: "0.25rem 0.65rem",
                    borderRadius: 8,
                    fontSize: "0.8rem",
                    fontWeight: 600,
                  }}
                >
                  Dr. Meera Sharma
                </span>
              </div>

              <div style={{ position: "relative", overflow: "hidden", borderLeft: "2px solid #1f2937" }}>
                {cameraOff ? (
                  <div style={{ height: "100%", display: "grid", placeItems: "center", background: "#1e293b", color: "#94a3b8" }}>
                    Camera Off
                  </div>
                ) : (
                  <img
                    src="/images/patient-siddhant.jpg"
                    alt="You"
                    style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center" }}
                  />
                )}
                <span
                  style={{
                    position: "absolute",
                    left: 10,
                    bottom: 12,
                    background: "rgba(15, 23, 34, 0.72)",
                    padding: "0.2rem 0.55rem",
                    borderRadius: 8,
                    fontSize: "0.78rem",
                  }}
                >
                  {muted ? "🔇 " : ""}You
                </span>
              </div>

              {/* Video Control Bar */}
              <div
                style={{
                  position: "absolute",
                  bottom: 12,
                  left: "50%",
                  transform: "translateX(-50%)",
                  display: "flex",
                  gap: "0.6rem",
                }}
              >
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: "50%",
                    border: "none",
                    background: muted ? "#dc2626" : "rgba(30, 41, 59, 0.88)",
                    color: "#fff",
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer",
                  }}
                >
                  {muted ? <MicOff size={17} /> : <Mic size={17} />}
                </button>
                <button
                  type="button"
                  onClick={() => setCameraOff((c) => !c)}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: "50%",
                    border: "none",
                    background: cameraOff ? "#dc2626" : "rgba(30, 41, 59, 0.88)",
                    color: "#fff",
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer",
                  }}
                >
                  {cameraOff ? <VideoOff size={17} /> : <Video size={17} />}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("chat")}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: "50%",
                    border: "none",
                    background: "rgba(30, 41, 59, 0.88)",
                    color: "#fff",
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer",
                  }}
                >
                  <MessageSquare size={17} />
                </button>
              </div>
            </div>
          </div>

          {/* Chat & Clinical Notes Area */}
          <div style={{ padding: "1rem 1.2rem", flex: 1, display: "flex", flexDirection: "column" }}>
            <div className="vb-tabs" style={{ marginBottom: "0.75rem" }}>
              <button
                type="button"
                className={`vb-tab${activeTab === "chat" ? " active" : ""}`}
                onClick={() => setActiveTab("chat")}
              >
                Chat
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
                <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", flex: 1, minHeight: 145, marginBottom: "0.85rem" }}>
                  {messages.map((m, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: "flex",
                        justifyContent: m.sender === "patient" ? "flex-end" : "flex-start",
                        alignItems: "flex-end",
                        gap: "0.5rem",
                      }}
                    >
                      {m.sender === "doctor" && <DoctorAvatar id="meera" size={30} rounded="50%" />}
                      <div
                        style={{
                          background: m.sender === "patient" ? "#dff6f7" : "#f1f6fb",
                          padding: "0.6rem 0.9rem",
                          borderRadius: 12,
                          maxWidth: "75%",
                          fontSize: "0.88rem",
                        }}
                      >
                        {m.sender === "doctor" && (
                          <div style={{ fontWeight: 700, fontSize: "0.78rem", color: "#0C2454", marginBottom: 2 }}>
                            Dr. Meera Sharma
                          </div>
                        )}
                        <div>{m.text}</div>
                      </div>
                      <span style={{ fontSize: "0.72rem", color: "#64748b" }}>{m.time}</span>
                    </div>
                  ))}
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
                    placeholder="Type a message..."
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    style={{ border: "none", outline: "none", flex: 1, background: "transparent", fontSize: "0.9rem" }}
                  />
                  <button type="submit" className="vb-btn-primary-rect" style={{ padding: "0.55rem 0.85rem" }}>
                    <Send size={15} />
                  </button>
                </form>
              </>
            ) : (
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
            )}
          </div>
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
