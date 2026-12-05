import { useEffect, useRef, useState } from "react";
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
  Award,
  Star,
  Calendar,
  MessageSquare,
  X,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { DoctorAvatar } from "../components/DoctorAvatar";
import { DoctorReviewsModal } from "../components/DoctorReviewsModal";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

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
    triage: "Self-care / Tele-consult",
    recommendedSpecialty: "General Physician",
    closing: "If symptoms persist for more than 3 days or worsen, please consult a doctor.",
    time: "9:16 AM",
  },
];

export function AiAssistantPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [thread, setThread] = useState(INITIAL_THREAD);
  const [input, setInput] = useState("");
  const [symptomInput, setSymptomInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Report uploader modal state
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportText, setReportText] = useState("");
  const [reportFileName, setReportFileName] = useState("");

  // Best Doctor Recommendation state (by Qualification & Review)
  const [issueQuery, setIssueQuery] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState("All Specialties");
  const [recommendedDoctors, setRecommendedDoctors] = useState([]);
  const [targetSpecialty, setTargetSpecialty] = useState("");
  const [recLoading, setRecLoading] = useState(false);
  const [reviewDoc, setReviewDoc] = useState(null);

  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [thread.length, loading]);

  async function findBestDoctors(issueText = issueQuery, spec = specialtyFilter) {
    setRecLoading(true);
    try {
      const res = await api.recommendDoctorsByAi({
        issue: issueText,
        specialty: spec,
      });
      setRecommendedDoctors(res.data?.doctors || []);
      setTargetSpecialty(res.data?.targetSpecialty || "");
    } catch {
      // ignore
    } finally {
      setRecLoading(false);
    }
  }

  useEffect(() => {
    findBestDoctors("general health checkup", "All Specialties");
  }, []);

  async function sendPrompt(text, mode = "chat", extraReportText = "") {
    if (!text.trim() && !extraReportText.trim()) return;
    const now = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

    setThread((prev) => [
      ...prev,
      {
        sender: "user",
        text: extraReportText
          ? `${text.trim()}${reportFileName ? ` (${reportFileName})` : ""}`
          : text.trim(),
        time: now,
      },
    ]);
    if (mode !== "report") {
      setInput("");
    }
    setLoading(true);

    try {
      const res = await api.aiChat({
        message: text,
        mode,
        reportText: extraReportText,
      });
      const reply = res.reply || {};
      setThread((prev) => [
        ...prev,
        {
          sender: "ai",
          intro: reply.intro || "Here is your guidance:",
          bullets: reply.bullets || [],
          triage: reply.triage || "",
          recommendedSpecialty: reply.recommendedSpecialty || reply.routeTo || "",
          closing: reply.closing || "",
          source: reply.source || "",
          time: now,
        },
      ]);

      // Automatically refresh best doctor recommendations matching the patient's described issue
      if (mode !== "report" && text.trim()) {
        setIssueQuery(text.trim());
        findBestDoctors(text.trim(), "All Specialties");
      }
    } catch (err) {
      setThread((prev) => [
        ...prev,
        {
          sender: "ai",
          intro: err.message || "Unable to reach AI Doctor right now. Please try again.",
          bullets: [],
          closing: "",
          time: now,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function handleReportFileUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setReportFileName(file.name);
    const content = await file.text().catch(() => "");
    if (content) {
      setReportText(content.slice(0, 3000));
    } else {
      setReportText(`Uploaded file: ${file.name} (${Math.round(file.size / 1024)} KB)`);
    }
  }

  async function handleAnalyzeReport(e) {
    e.preventDefault();
    if (!reportText.trim()) return;
    const textToSend = reportText;
    setReportModalOpen(false);
    await sendPrompt("Please summarize and explain my uploaded medical/lab report.", "report", textToSend);
    setReportText("");
    setReportFileName("");
  }

  return (
    <PortalLayout mode="patient">
      <div className="vb-page-header">
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <Sparkles size={32} color="#0b848c" />
          <div>
            <h1 className="vb-page-title">AI Doctor Assistant</h1>
            <p className="vb-page-subtitle">
              Free AI medical triage, report summarization, and best-doctor matching by qualification &amp; reviews.
            </p>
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

      <div style={{ display: "grid", gridTemplateColumns: "0.85fr 1.35fr", gap: "1.25rem", marginBottom: "1.35rem" }}>
        {/* Left Tools Column */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div
            className="vb-card"
            style={{
              padding: "1.2rem",
              background: "linear-gradient(180deg, #e7f6fa 0%, #f1f9fc 100%)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.65rem" }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: "50%",
                  background: "#d5eff5",
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                <Stethoscope size={24} color="#0b848c" />
              </div>
              <div>
                <h3 style={{ fontSize: "1.08rem" }}>Symptom Checker &amp; Triage</h3>
                <p style={{ fontSize: "0.8rem", color: "#364f70" }}>
                  Describe your issue for AI doctor suggestions
                </p>
              </div>
            </div>
            <textarea
              rows={2}
              placeholder="e.g. skin rash with itching, or chest tightness, or fever for 2 days..."
              value={symptomInput}
              onChange={(e) => setSymptomInput(e.target.value)}
              style={{
                width: "100%",
                border: "1px solid #cce3ef",
                borderRadius: 10,
                padding: "0.55rem 0.75rem",
                fontSize: "0.84rem",
                background: "#ffffff",
                marginBottom: "0.65rem",
                resize: "vertical",
              }}
            />
            <button
              type="button"
              className="vb-btn-primary-rect"
              style={{ width: "100%" }}
              onClick={() => {
                const promptText =
                  symptomInput.trim() || "Check my symptoms: mild fever, cough, and fatigue";
                setSymptomInput("");
                sendPrompt(promptText, "triage");
              }}
            >
              Ask AI Doctor <ArrowRight size={16} />
            </button>
          </div>

          <div className="vb-card" style={{ padding: "1.15rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", marginBottom: "0.85rem" }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: "50%",
                  background: "#e1f4f6",
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                <FileText size={22} color="#0b848c" />
              </div>
              <div>
                <h4 style={{ fontSize: "1.03rem", marginBottom: 2 }}>Smart Report Summarizer</h4>
                <p style={{ fontSize: "0.82rem", color: "#4e6785", lineHeight: 1.4 }}>
                  Upload or paste your lab report for a plain-language AI breakdown.
                </p>
              </div>
            </div>
            <button
              type="button"
              className="vb-btn-outline-rect"
              style={{ width: "100%", justifyContent: "center", color: "#0b848c", borderColor: "#75c6cc" }}
              onClick={() => setReportModalOpen(true)}
            >
              <Upload size={16} /> Upload / Paste Lab Report
            </button>
          </div>

          <div className="vb-card" style={{ padding: "1.1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, marginBottom: "0.7rem" }}>
              <Lightbulb size={18} color="#0b848c" />
              <span>Quick Symptom Prompts</span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
              {[
                "Skin rash and itching since yesterday",
                "Chest tightness and high blood pressure",
                "Persistent headache and fatigue",
                "Summarize my cholesterol & ECG report",
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendPrompt(q, q.toLowerCase().includes("report") ? "report" : "triage")}
                  style={{
                    background: "#eef4fb",
                    border: "1px solid #d9e7f5",
                    borderRadius: 10,
                    padding: "0.42rem 0.72rem",
                    fontSize: "0.8rem",
                    color: "#0C2454",
                    cursor: "pointer",
                    textAlign: "left",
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
                paddingBottom: "0.85rem",
                borderBottom: "1px solid #e6f0f8",
                marginBottom: "1rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #d7f3f6 0%, #eff8fc 100%)",
                    border: "1.5px solid #96dce2",
                    display: "grid",
                    placeItems: "center",
                    position: "relative",
                  }}
                >
                  <Bot size={24} color="#0b848c" />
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
                  <h3 style={{ fontSize: "1.06rem" }}>VitaBridge AI Doctor</h3>
                  <div style={{ fontSize: "0.8rem", color: "#526a88" }}>
                    Free AI medical assistant · Instant symptom triage &amp; specialist routing
                  </div>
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

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem", maxHeight: 370, overflowY: "auto", paddingRight: 4 }}>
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
                          fontSize: "0.9rem",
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
                        maxWidth: "85%",
                        fontSize: "0.9rem",
                        color: "#0C2454",
                      }}
                    >
                      {(msg.triage || msg.recommendedSpecialty) && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.5rem" }}>
                          {msg.triage && (
                            <span style={{ background: "#dcfce7", color: "#166534", fontSize: "0.72rem", fontWeight: 700, padding: "0.15rem 0.55rem", borderRadius: 9999 }}>
                              Triage: {msg.triage}
                            </span>
                          )}
                          {msg.recommendedSpecialty && (
                            <span style={{ background: "#e0f2fe", color: "#0369a1", fontSize: "0.72rem", fontWeight: 700, padding: "0.15rem 0.55rem", borderRadius: 9999 }}>
                              Suggested: {msg.recommendedSpecialty}
                            </span>
                          )}
                        </div>
                      )}
                      <p style={{ marginBottom: "0.55rem", lineHeight: 1.45 }}>{msg.intro}</p>
                      {msg.bullets?.length > 0 && (
                        <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.38rem", marginBottom: "0.6rem" }}>
                          {msg.bullets.map((b) => (
                            <li key={b} style={{ display: "flex", alignItems: "flex-start", gap: "0.45rem" }}>
                              <CheckCircle2 size={15} color="#10b981" style={{ marginTop: 2, flexShrink: 0 }} />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {msg.closing && <p style={{ color: "#274166", lineHeight: 1.45 }}>{msg.closing}</p>}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6 }}>
                        {msg.recommendedSpecialty ? (
                          <button
                            type="button"
                            onClick={() => findBestDoctors(msg.recommendedSpecialty, msg.recommendedSpecialty)}
                            style={{
                              border: "none",
                              background: "transparent",
                              color: "#0b848c",
                              fontWeight: 700,
                              fontSize: "0.78rem",
                              cursor: "pointer",
                            }}
                          >
                            View Best {msg.recommendedSpecialty}s ↓
                          </button>
                        ) : <span />}
                        <span style={{ fontSize: "0.72rem", color: "#64748b" }}>{msg.time}</span>
                      </div>
                    </div>
                  </div>
                )
              )}
              {loading && (
                <div style={{ fontSize: "0.85rem", color: "#0b848c", fontWeight: 600 }}>
                  AI Doctor is analyzing your health concern...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          </div>

          <div style={{ paddingTop: "0.85rem" }}>
            <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap", justifyContent: "flex-end", marginBottom: "0.7rem" }}>
              <button
                type="button"
                className="vb-btn-outline-rect"
                style={{ borderRadius: 9999, fontSize: "0.8rem" }}
                onClick={() => navigate("/patient/find-doctors")}
              >
                Book a Doctor
              </button>
              <button
                type="button"
                className="vb-btn-outline-rect"
                style={{ borderRadius: 9999, fontSize: "0.8rem" }}
                onClick={() => setReportModalOpen(true)}
              >
                Upload Lab Report
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendPrompt(input, "triage");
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
              <button
                type="button"
                title="Attach lab report"
                onClick={() => setReportModalOpen(true)}
                style={{ border: "none", background: "transparent", cursor: "pointer", display: "grid", placeItems: "center" }}
              >
                <Paperclip size={18} color="#4e6785" />
              </button>
              <input
                type="text"
                placeholder="Describe your symptoms or ask the AI Doctor..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                style={{ border: "none", outline: "none", flex: 1, background: "transparent", fontSize: "0.92rem" }}
              />
              <button type="submit" disabled={loading} className="vb-btn-primary-rect" style={{ padding: "0.6rem 0.9rem" }}>
                <Send size={16} />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Find Best Doctor for Treatment (Qualification + Patient Reviews) */}
      <div className="vb-card" style={{ padding: "1.3rem 1.45rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
          <div>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: "#0C2454", display: "flex", alignItems: "center", gap: 8 }}>
              <Award size={21} color="#0b848c" />
              Find Best Doctor for Your Treatment
            </h2>
            <p style={{ fontSize: "0.85rem", color: "#526a88" }}>
              AI ranks verified doctors based on medical qualifications, experience, specialty match, and patient reviews.
            </p>
          </div>
          {targetSpecialty && (
            <span style={{ background: "#e1f5f6", color: "#075b67", padding: "0.28rem 0.78rem", borderRadius: 9999, fontWeight: 700, fontSize: "0.8rem" }}>
              Recommended Specialty: {targetSpecialty}
            </span>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            findBestDoctors(issueQuery, specialtyFilter);
          }}
          style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: "0.65rem", marginBottom: "1.15rem" }}
        >
          <input
            type="text"
            placeholder="Describe your health issue (e.g. chest pain, skin rash, recurring fever)..."
            value={issueQuery}
            onChange={(e) => setIssueQuery(e.target.value)}
            style={{
              border: "1px solid #cbdbe8",
              borderRadius: 10,
              padding: "0.6rem 0.85rem",
              fontSize: "0.88rem",
            }}
          />
          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            style={{
              border: "1px solid #cbdbe8",
              borderRadius: 10,
              padding: "0.6rem 0.75rem",
              fontSize: "0.86rem",
              background: "#fff",
            }}
          >
            <option>All Specialties</option>
            <option>General Physician</option>
            <option>Cardiologist</option>
            <option>Dermatologist</option>
          </select>
          <button type="submit" disabled={recLoading} className="vb-btn-primary-rect">
            <Sparkles size={15} /> {recLoading ? "Matching..." : "Find Best Doctor"}
          </button>
        </form>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem" }}>
          {recommendedDoctors.map((doc, index) => (
            <div
              key={doc._id || doc.name}
              style={{
                border: index === 0 ? "1.5px solid #0b848c" : "1px solid #dcebf5",
                background: index === 0 ? "#f4fbfc" : "#ffffff",
                borderRadius: 16,
                padding: "1rem 1.1rem",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "0.75rem",
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.6rem", marginBottom: "0.55rem" }}>
                  <div style={{ display: "flex", gap: "0.7rem", alignItems: "center" }}>
                    <DoctorAvatar id={doc.avatarId} name={doc.name} size={52} rounded="12px" />
                    <div>
                      <h4 style={{ fontSize: "1rem", color: "#0C2454" }}>{doc.name}</h4>
                      <div style={{ fontSize: "0.82rem", color: "#526a88" }}>{doc.specialty}</div>
                      <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "0.8rem", marginTop: 2 }}>
                        <Star size={13} fill="#f59e0b" color="#f59e0b" />
                        <strong>{Number(doc.rating || 4.8).toFixed(1)}</strong>
                        <span style={{ color: "#64748b" }}>({doc.reviewsLabel})</span>
                      </div>
                    </div>
                  </div>
                  <span style={{ background: "#075b67", color: "#fff", fontSize: "0.74rem", fontWeight: 800, padding: "0.22rem 0.58rem", borderRadius: 9999 }}>
                    {doc.matchScore}% Match
                  </span>
                </div>

                <div style={{ fontSize: "0.79rem", color: "#274166", marginBottom: "0.5rem" }}>
                  <strong>Qualifications:</strong> {doc.qualifications || "MBBS, MD"} · {doc.experienceYears || "8 Years"}
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginBottom: "0.55rem" }}>
                  {(doc.matchReasons || []).map((reason) => (
                    <span key={reason} style={{ background: "#eef6fc", color: "#075b67", fontSize: "0.72rem", fontWeight: 600, padding: "0.14rem 0.5rem", borderRadius: 9999 }}>
                      {reason}
                    </span>
                  ))}
                </div>

                <div style={{ fontSize: "0.76rem", color: "#526a88", marginBottom: "0.45rem" }}>
                  Fees: Physical ₹{doc.fees?.physical || 700} · Video ₹{doc.fees?.video || 500} · Chat ₹{doc.fees?.chat || 300}
                </div>

                {doc.recentReviews?.[0] && (
                  <div style={{ background: "#f8fcff", border: "1px solid #e1edf5", borderRadius: 9, padding: "0.45rem 0.6rem", fontSize: "0.76rem", color: "#364f70" }}>
                    “{doc.recentReviews[0].comment}” — <strong>{doc.recentReviews[0].patientName}</strong>
                  </div>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  style={{ justifyContent: "center", fontSize: "0.78rem" }}
                  onClick={() => setReviewDoc(doc)}
                >
                  <MessageSquare size={13} color="#0b848c" /> Reviews
                </button>
                <button
                  type="button"
                  className="vb-btn-primary-rect"
                  style={{ justifyContent: "center", fontSize: "0.78rem" }}
                  onClick={() =>
                    navigate("/patient/find-doctors", {
                      state: { preselectDoctorName: doc.name, openBooking: true },
                    })
                  }
                >
                  <Calendar size={13} /> Book Now
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Report Upload / Paste Modal */}
      {reportModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(12,36,84,0.45)",
            display: "grid",
            placeItems: "center",
            padding: "1rem",
            zIndex: 105,
          }}
          onClick={() => setReportModalOpen(false)}
        >
          <form
            className="vb-card"
            style={{ width: "min(520px, 94vw)", padding: "1.4rem" }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAnalyzeReport}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <h3>Upload or Paste Lab Report</h3>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                style={{ border: "none", background: "#f1f5f9", borderRadius: 8, width: 30, height: 30, display: "grid", placeItems: "center", cursor: "pointer" }}
              >
                <X size={15} />
              </button>
            </div>
            <p style={{ fontSize: "0.84rem", color: "#526a88", marginBottom: "0.85rem" }}>
              Upload a `.txt`/`.csv` report file or paste lab values below to get an AI Doctor summary.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv,.json,.md,.log"
              style={{ display: "none" }}
              onChange={handleReportFileUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="vb-btn-outline-rect"
              style={{ marginBottom: "0.75rem", width: "100%", justifyContent: "center" }}
            >
              <Upload size={15} /> {reportFileName ? `Selected: ${reportFileName}` : "Choose Report File"}
            </button>

            <textarea
              rows={5}
              placeholder="Paste lab test values here (e.g. Hemoglobin 13.5 g/dL, Total Cholesterol 212 mg/dL, Fasting Glucose 98 mg/dL)..."
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              required
              style={{
                width: "100%",
                border: "1px solid #cbdbe8",
                borderRadius: 10,
                padding: "0.65rem 0.8rem",
                fontSize: "0.86rem",
                marginBottom: "0.9rem",
              }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.65rem" }}>
              <button type="button" className="vb-btn-outline-rect" onClick={() => setReportModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="vb-btn-primary-rect">
                <Sparkles size={15} /> Analyze Report
              </button>
            </div>
          </form>
        </div>
      )}

      <DoctorReviewsModal
        doctor={reviewDoc}
        user={user}
        onClose={() => setReviewDoc(null)}
        onReviewSubmitted={() => findBestDoctors(issueQuery, specialtyFilter)}
      />
    </PortalLayout>
  );
}
