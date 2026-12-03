import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Maximize2,
  Send,
  FilePlus2,
  ClipboardList,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { DoctorAvatar } from "../components/DoctorAvatar";
import { api } from "../services/api";

export function DoctorConsultationsPage() {
  const navigate = useNavigate();
  const [record, setRecord] = useState(null);
  const [ehrTab, setEhrTab] = useState("history");
  const [chatTab, setChatTab] = useState("chat");
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [chatText, setChatText] = useState("");
  const [notes, setNotes] = useState("Patient reports recurring headaches over 7 days. Checking blood pressure and recent lab panel.");
  const [messages, setMessages] = useState([
    { sender: "patient", text: "I have been feeling recurring headaches for the past week.", time: "10:24 AM" },
    { sender: "doctor", text: "Understood. Let me check your reports.", time: "10:25 AM" },
  ]);

  useEffect(() => {
    api.getRecordByCode("P00128").then((res) => setRecord(res.data)).catch(() => {});
  }, []);

  function handleSend(e) {
    e.preventDefault();
    if (!chatText.trim()) return;
    setMessages((prev) => [
      ...prev,
      { sender: "doctor", text: chatText.trim(), time: "10:27 AM" },
    ]);
    setChatText("");
  }

  return (
    <PortalLayout mode="doctor">
      <div className="vb-page-header" style={{ alignItems: "center" }}>
        <div>
          <h1 className="vb-page-title">Dr. Meera Sharma</h1>
          <p className="vb-page-subtitle">Consultation in Progress</p>
        </div>
        <span className="vb-security-pill-compact">
          <span style={{ width: 9, height: 9, borderRadius: "50%", background: "#16a34a" }} />
          Online
        </span>
      </div>

      {/* Top Row: Split Video + Patient EHR */}
      <div style={{ display: "grid", gridTemplateColumns: "1.45fr 1fr", gap: "1.15rem", marginBottom: "1.15rem" }}>
        {/* Video Call Panel */}
        <div
          className="vb-card"
          style={{
            overflow: "hidden",
            position: "relative",
            background: "#131c26",
            minHeight: 280,
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
          }}
        >
          <img
            src="/images/patient-siddhant.jpg"
            alt="Patient"
            style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center" }}
          />
          {camOff ? (
            <div style={{ display: "grid", placeItems: "center", color: "#94a3b8", background: "#1e293b" }}>
              Camera Paused
            </div>
          ) : (
            <img
              src="/images/doctor-meera.jpg"
              alt="Dr. Meera Sharma"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "top center",
                borderLeft: "2px solid #1f2937",
              }}
            />
          )}

          {/* Bottom Controls */}
          <div
            style={{
              position: "absolute",
              bottom: 14,
              left: "50%",
              transform: "translateX(-50%)",
              display: "flex",
              gap: "0.75rem",
              background: "rgba(15, 23, 34, 0.72)",
              padding: "0.45rem 0.85rem",
              borderRadius: 9999,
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
                background: muted ? "#dc2626" : "#334155",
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
              onClick={() => setCamOff((c) => !c)}
              style={{
                width: 38,
                height: 38,
                borderRadius: "50%",
                border: "none",
                background: camOff ? "#dc2626" : "#334155",
                color: "#fff",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
              }}
            >
              {camOff ? <VideoOff size={17} /> : <Video size={17} />}
            </button>
            <button
              type="button"
              style={{
                width: 38,
                height: 38,
                borderRadius: "50%",
                border: "none",
                background: "#dc2626",
                color: "#fff",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
              }}
            >
              <PhoneOff size={17} />
            </button>
            <button
              type="button"
              style={{
                width: 38,
                height: 38,
                borderRadius: "50%",
                border: "none",
                background: "#334155",
                color: "#fff",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
              }}
            >
              <Maximize2 size={17} />
            </button>
          </div>
        </div>

        {/* Patient EHR Card */}
        <div className="vb-card" style={{ padding: "1.15rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.85rem" }}>
            <ClipboardList size={19} color="#0b848c" />
            <h3 style={{ fontSize: "1.06rem" }}>Patient EHR</h3>
          </div>

          <div className="vb-tabs">
            {[
              { id: "history", label: "Medical History" },
              { id: "prescriptions", label: "Prescriptions" },
              { id: "labs", label: "Lab Reports" },
              { id: "allergies", label: "Allergies" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                className={`vb-tab${ehrTab === t.id ? " active" : ""}`}
                style={{ padding: "0.45rem 0.65rem", fontSize: "0.8rem" }}
                onClick={() => setEhrTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.65rem", fontSize: "0.88rem" }}>
            {ehrTab === "history" &&
              (record?.medicalHistory || [
                { title: "General Checkup", date: "Mar 10, 2025" },
                { title: "Viral Fever", date: "Jan 22, 2025" },
                { title: "Annual Health Check", date: "Nov 14, 2024" },
              ]).map((h, i) => (
                <li key={i} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#0b848c" }} />
                  <strong>{h.title}</strong>
                  <span style={{ color: "#526a88" }}>– {h.date}</span>
                </li>
              ))}
            {ehrTab === "prescriptions" &&
              (record?.prescriptions || []).slice(0, 4).map((p, i) => (
                <li key={i}>
                  <strong>{p.medicine}</strong> · {p.frequency}
                </li>
              ))}
            {ehrTab === "labs" &&
              (record?.labReports || []).map((l, i) => (
                <li key={i}>
                  <strong>{l.title}</strong> · {l.status}
                </li>
              ))}
            {ehrTab === "allergies" &&
              (record?.allergies || []).map((a, i) => (
                <li key={i} style={{ color: "#b45309" }}>
                  <strong>{a.name}</strong> ({a.severity})
                </li>
              ))}
          </ul>
        </div>
      </div>

      {/* Bottom Row: Consultation Chat + Generate e-Prescription */}
      <div style={{ display: "grid", gridTemplateColumns: "1.45fr 1fr", gap: "1.15rem" }}>
        <div className="vb-card" style={{ padding: "1.15rem", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <div className="vb-tabs">
              <button
                type="button"
                className={`vb-tab${chatTab === "chat" ? " active" : ""}`}
                onClick={() => setChatTab("chat")}
              >
                Chat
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
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "0.9rem" }}>
                {messages.map((m, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      justifyContent: m.sender === "doctor" ? "flex-end" : "flex-start",
                      alignItems: "flex-end",
                      gap: "0.5rem",
                    }}
                  >
                    {m.sender === "patient" && <DoctorAvatar id="siddhant" size={30} rounded="50%" />}
                    <div
                      style={{
                        background: m.sender === "doctor" ? "#dff6f7" : "#f1f6fb",
                        padding: "0.6rem 0.9rem",
                        borderRadius: 12,
                        maxWidth: "72%",
                        fontSize: "0.88rem",
                      }}
                    >
                      {m.text}
                    </div>
                    {m.sender === "doctor" && <DoctorAvatar id="meera" size={30} rounded="50%" />}
                    <span style={{ fontSize: "0.72rem", color: "#64748b" }}>{m.time}</span>
                  </div>
                ))}
              </div>
            ) : (
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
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
                placeholder="Type a message..."
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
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

        {/* Generate e-Prescription CTA Card */}
        <div
          className="vb-card"
          style={{
            padding: "1.4rem",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            background: "linear-gradient(180deg, #ffffff 0%, #f1f9fc 100%)",
          }}
        >
          <div
            style={{
              width: 62,
              height: 62,
              borderRadius: 16,
              background: "#e1f4f6",
              display: "grid",
              placeItems: "center",
              marginBottom: "0.85rem",
            }}
          >
            <FilePlus2 size={30} color="#0b848c" />
          </div>
          <h3 style={{ fontSize: "1.15rem", marginBottom: "0.35rem" }}>Generate e-Prescription</h3>
          <p style={{ fontSize: "0.86rem", color: "#526a88", marginBottom: "1.15rem", maxWidth: 230 }}>
            Add prescription details and generate e-prescription.
          </p>
          <button
            type="button"
            className="vb-btn-primary-rect"
            style={{ width: "100%", padding: "0.75rem" }}
            onClick={() => navigate("/doctor/e-prescriptions")}
          >
            Generate e-Prescription
          </button>
        </div>
      </div>
    </PortalLayout>
  );
}
