import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  Lock,
  Stethoscope,
  FileText,
  Upload,
  Lightbulb,
  Bot,
  Trash2,
  CheckCircle2,
  Paperclip,
  Send,
  ArrowRight,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { DoctorAvatar } from "../components/DoctorAvatar";
import { api } from "../services/api";

const INITIAL_THREAD = [
  {
    sender: "user",
    text: "I have a mild fever and cough. What should I do?",
    time: "9:15 AM",
  },
  {
    sender: "ai",
    intro: "Based on your symptoms, you may have a common viral infection. Here's what you can do:",
    bullets: ["Rest and stay hydrated", "Take paracetamol if needed", "Monitor your temperature"],
    closing: "If symptoms persist for more than 3 days or worsen, please consult a doctor.",
    time: "9:16 AM",
  },
];

export function AiAssistantPage() {
  const navigate = useNavigate();
  const [thread, setThread] = useState(INITIAL_THREAD);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function sendPrompt(text, mode = "chat") {
    if (!text.trim()) return;
    const now = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

    setThread((prev) => [...prev, { sender: "user", text: text.trim(), time: now }]);
    setInput("");
    setLoading(true);

    try {
      const res = await api.aiChat({ message: text, mode });
      setThread((prev) => [
        ...prev,
        {
          sender: "ai",
          intro: res.reply.intro,
          bullets: res.reply.bullets,
          closing: res.reply.closing,
          time: now,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <PortalLayout mode="patient">
      <div className="vb-page-header">
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <Sparkles size={32} color="#0b848c" />
          <div>
            <h1 className="vb-page-title">AI Assistant</h1>
            <p className="vb-page-subtitle">Get intelligent healthcare support, anytime.</p>
          </div>
        </div>
        <div className="vb-security-pill">
          <Lock size={17} color="#0b848c" />
          <div>
            <div>Your data is secure with</div>
            <strong>end-to-end encryption.</strong>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "0.82fr 1.35fr", gap: "1.25rem" }}>
        {/* Left Tools Column */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div
            className="vb-card"
            style={{
              padding: "1.25rem",
              background: "linear-gradient(180deg, #e7f6fa 0%, #f1f9fc 100%)",
            }}
          >
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: "50%",
                background: "#d5eff5",
                display: "grid",
                placeItems: "center",
                marginBottom: "0.75rem",
              }}
            >
              <Stethoscope size={30} color="#0b848c" />
            </div>
            <h3 style={{ fontSize: "1.15rem", marginBottom: "0.4rem" }}>Symptom Checker &amp; Triage</h3>
            <p style={{ fontSize: "0.88rem", color: "#364f70", lineHeight: 1.5, marginBottom: "1rem" }}>
              Check your symptoms and get guidance on whether you need self-care, a tele-consult, or an urgent visit.
            </p>
            <button
              type="button"
              className="vb-btn-primary-rect"
              style={{ width: "100%" }}
              onClick={() => sendPrompt("Check my symptoms: mild fever, cough, and fatigue", "triage")}
            >
              Start Symptom Check <ArrowRight size={16} />
            </button>
          </div>

          <div className="vb-card" style={{ padding: "1.2rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.9rem", marginBottom: "0.9rem" }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: "50%",
                  background: "#e1f4f6",
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                <FileText size={24} color="#0b848c" />
              </div>
              <div>
                <h4 style={{ fontSize: "1.05rem", marginBottom: 2 }}>Smart Report Summarizer</h4>
                <p style={{ fontSize: "0.83rem", color: "#4e6785", lineHeight: 1.4 }}>
                  Upload your lab report and get a simple, easy-to-understand summary.
                </p>
              </div>
            </div>
            <button
              type="button"
              className="vb-btn-outline-rect"
              style={{ width: "100%", justifyContent: "center", color: "#0b848c", borderColor: "#75c6cc" }}
              onClick={() => sendPrompt("Summarize my recent Blood Test & ECG lab report", "report")}
            >
              <Upload size={16} /> Upload Report
            </button>
          </div>

          <div className="vb-card" style={{ padding: "1.1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, marginBottom: "0.75rem" }}>
              <Lightbulb size={18} color="#0b848c" />
              <span>Quick Suggestions</span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              {[
                "What are the symptoms of fever?",
                "Do I need to see a doctor?",
                "Summarize my lab report",
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendPrompt(q)}
                  style={{
                    background: "#eef4fb",
                    border: "1px solid #d9e7f5",
                    borderRadius: 10,
                    padding: "0.45rem 0.75rem",
                    fontSize: "0.82rem",
                    color: "#0C2454",
                    cursor: "pointer",
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right AI Chat Window */}
        <div className="vb-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "1.1rem 1.25rem" }}>
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                paddingBottom: "0.9rem",
                borderBottom: "1px solid #e6f0f8",
                marginBottom: "1rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #d7f3f6 0%, #eff8fc 100%)",
                    border: "1.5px solid #96dce2",
                    display: "grid",
                    placeItems: "center",
                    position: "relative",
                  }}
                >
                  <Bot size={25} color="#0b848c" />
                  <span
                    style={{
                      position: "absolute",
                      right: 1,
                      bottom: 1,
                      width: 11,
                      height: 11,
                      borderRadius: "50%",
                      background: "#10b981",
                      border: "2px solid #fff",
                    }}
                  />
                </div>
                <div>
                  <h3 style={{ fontSize: "1.08rem" }}>VitaBridge AI Assistant</h3>
                  <div style={{ fontSize: "0.82rem", color: "#526a88" }}>Your personal healthcare companion</div>
                </div>
              </div>
              <button
                type="button"
                className="vb-btn-outline-rect"
                title="Clear conversation"
                onClick={() => setThread(INITIAL_THREAD)}
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem", maxHeight: 360, overflowY: "auto", paddingRight: 4 }}>
              {thread.map((msg, idx) =>
                msg.sender === "user" ? (
                  <div key={idx} style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "0.6rem" }}>
                    <div style={{ textAlign: "right" }}>
                      <div
                        style={{
                          background: "#e1f4f6",
                          color: "#0C2454",
                          padding: "0.65rem 1rem",
                          borderRadius: 14,
                          fontSize: "0.92rem",
                        }}
                      >
                        {msg.text}
                      </div>
                      <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: 3 }}>{msg.time}</div>
                    </div>
                    <DoctorAvatar id="siddhant" size={34} rounded="50%" />
                  </div>
                ) : (
                  <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: "0.65rem" }}>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: "50%",
                        background: "#e1f4f6",
                        display: "grid",
                        placeItems: "center",
                        flexShrink: 0,
                      }}
                    >
                      <Bot size={18} color="#0b848c" />
                    </div>
                    <div
                      style={{
                        background: "#f3f7fc",
                        border: "1px solid #e3edf7",
                        borderRadius: 16,
                        padding: "0.95rem 1.1rem",
                        maxWidth: "82%",
                        fontSize: "0.92rem",
                        color: "#0C2454",
                      }}
                    >
                      <p style={{ marginBottom: "0.6rem", lineHeight: 1.45 }}>{msg.intro}</p>
                      <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.4rem", marginBottom: "0.65rem" }}>
                        {msg.bullets.map((b) => (
                          <li key={b} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            <CheckCircle2 size={16} color="#10b981" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                      <p style={{ color: "#274166", lineHeight: 1.45 }}>{msg.closing}</p>
                      <div style={{ fontSize: "0.72rem", color: "#64748b", textAlign: "right", marginTop: 4 }}>
                        {msg.time}
                      </div>
                    </div>
                  </div>
                )
              )}
              {loading && (
                <div style={{ fontSize: "0.85rem", color: "#0b848c", fontWeight: 600 }}>
                  VitaBridge AI is analyzing...
                </div>
              )}
            </div>
          </div>

          <div style={{ paddingTop: "0.85rem" }}>
            <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap", justifyContent: "flex-end", marginBottom: "0.75rem" }}>
              <button
                type="button"
                className="vb-btn-outline-rect"
                style={{ borderRadius: 9999 }}
                onClick={() => navigate("/patient/find-doctors")}
              >
                Book a Doctor
              </button>
              <button
                type="button"
                className="vb-btn-outline-rect"
                style={{ borderRadius: 9999 }}
                onClick={() => sendPrompt("Summarize my lab report", "report")}
              >
                Summarize Lab Report
              </button>
              <button
                type="button"
                className="vb-btn-outline-rect"
                style={{ borderRadius: 9999 }}
                onClick={() => sendPrompt("Check symptoms again: persistent cough", "triage")}
              >
                Check Symptoms Again
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendPrompt(input);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.6rem",
                border: "1px solid #d5e3ef",
                borderRadius: 12,
                padding: "0.4rem 0.45rem 0.4rem 0.9rem",
                background: "#f8fcff",
              }}
            >
              <Paperclip size={18} color="#4e6785" />
              <input
                type="text"
                placeholder="Type your message..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                style={{ border: "none", outline: "none", flex: 1, background: "transparent", fontSize: "0.92rem" }}
              />
              <button type="submit" className="vb-btn-primary-rect" style={{ padding: "0.6rem 0.9rem" }}>
                <Send size={16} />
              </button>
            </form>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
