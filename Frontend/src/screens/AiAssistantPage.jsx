"use client";

// Technology: Next.js App Router, React, Framer Motion & Backend AI Doctor API
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "../utils/appNavigation";
import { motion } from "framer-motion";
import {
  Sparkles,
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
  Plus,
  ShieldAlert,
  X,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { DoctorAvatar } from "../components/DoctorAvatar";
import { DoctorReviewsModal } from "../components/DoctorReviewsModal";
import { PaginationControls } from "../components/PaginationControls";
import { BestDoctorMatcherSkeleton, ChatMessageSkeleton } from "../components/Skeleton";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

const DEFAULT_QUICK_PROMPTS = [
  "Skin rash and itching since yesterday",
  "Chest tightness and high blood pressure",
  "Persistent headache and fatigue",
  "Summarize my cholesterol & ECG report",
];

const INITIAL_THREAD = [
  {
    sender: "user",
    text: "I have a mild fever and cough. What should I do?",
    time: "9:15 AM",
  },
  {
    sender: "ai",
    intro: "Based on your symptoms, you may have a mild upper respiratory viral infection.",
    detailedSummary:
      "Most mild fevers accompanied by a dry or productive cough are caused by common seasonal viral infections that settle within 3 to 5 days with proper rest and hydration. Keep track of your body temperature morning and evening, sip warm fluids or oral rehydration solutions regularly, and eat light warm meals to support recovery.",
    bullets: ["Rest and stay well hydrated", "Monitor temperature twice daily", "Use paracetamol only as directed if fever causes discomfort"],
    precautions: [
      "Avoid taking unprescribed antibiotics or combining duplicate cold medicines.",
      "Wear a mask around vulnerable family members and wash hands frequently.",
      "Seek urgent care if fever exceeds 102°F or breathing becomes difficult.",
    ],
    triage: "Self-care / Tele-consult",
    recommendedSpecialty: "General Physician",
    closing: "If symptoms persist beyond 3 days or worsen, consult a General Physician.",
    time: "9:16 AM",
  },
];

// React UI component (AiAssistantPage) rendering part of AiAssistantPage.
export function AiAssistantPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [thread, setThread] = useState(INITIAL_THREAD);
  const [mainTab, setMainTab] = useState("chat");
  const [toolTab, setToolTab] = useState("symptom");
  const [docPage, setDocPage] = useState(1);
  const [input, setInput] = useState("");
  const [symptomInput, setSymptomInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(-1);

  // Technology: React State hydrated with Browser localStorage for Quick Prompts
  const [quickPrompts, setQuickPrompts] = useState(DEFAULT_QUICK_PROMPTS);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("vb_quick_prompts");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length) {
          setQuickPrompts(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);
  const [newQuickPrompt, setNewQuickPrompt] = useState("");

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

  const chatBoxRef = useRef(null);
  const bestDoctorsRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const el = chatBoxRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [thread.length, loading]);

  // Calls the AI doctor recommendation endpoint to rank doctors by qualification and reviews.
  async function findBestDoctors(issueText = issueQuery, spec = specialtyFilter, switchToTab = false) {
    setRecLoading(true);
    try {
      const res = await api.recommendDoctorsByAi({
        issue: issueText,
        specialty: spec,
      });
      setRecommendedDoctors(res.data?.doctors || []);
      setTargetSpecialty(res.data?.targetSpecialty || "");
      setDocPage(1);
      if (switchToTab) {
        setMainTab("doctors");
      }
    } catch {
      // ignore
    } finally {
      setRecLoading(false);
    }
  }

  useEffect(() => {
    findBestDoctors("general health checkup", "All Specialties", false);
  }, []);

  // Adds a custom symptom prompt chip and saves it to browser localStorage.
  function handleAddQuickPrompt(e) {
    e.preventDefault();
    const cleaned = newQuickPrompt.trim();
    if (!cleaned) return;
    const updated = quickPrompts.includes(cleaned)
      ? quickPrompts
      : [cleaned, ...quickPrompts];
    setQuickPrompts(updated);
    localStorage.setItem("vb_quick_prompts", JSON.stringify(updated));
    setNewQuickPrompt("");
  }

  // Sends a symptom query to the AI doctor API and highlights the response card.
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
      setThread((prev) => {
        const nextList = [
          ...prev,
          {
            sender: "ai",
            intro: reply.intro || "Here is your guidance:",
            detailedSummary: reply.detailedSummary || "",
            bullets: reply.bullets || [],
            precautions: reply.precautions || [],
            triage: reply.triage || "",
            recommendedSpecialty: reply.recommendedSpecialty || reply.routeTo || "",
            closing: reply.closing || "",
            source: reply.source || "",
            time: now,
          },
        ];
        setHighlightIndex(nextList.length - 1);
        return nextList;
      });

      // Silently update best-doctor list in the background without scrolling the page away
      if (mode !== "report" && text.trim()) {
        setIssueQuery(text.trim());
        findBestDoctors(text.trim(), "All Specialties", false);
      }
    } catch (err) {
      setThread((prev) => [
        ...prev,
        {
          sender: "ai",
          intro: err.message || "Unable to reach AI Doctor right now. Please try again.",
          bullets: [],
          precautions: [],
          closing: "",
          time: now,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  // Reads text content from an uploaded lab report file for AI summarization.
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

  // Sends uploaded or pasted lab report text to the AI summarizer endpoint.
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
    <PortalLayout mode="patient" fitViewport>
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
      </div>

      <div className="vb-tabs" style={{ marginBottom: "0.75rem" }}>
        <button
          type="button"
          className={`vb-tab${mainTab === "chat" ? " active" : ""}`}
          onClick={() => setMainTab("chat")}
        >
          <Bot size={15} /> AI Doctor Chat
        </button>
        <button
          type="button"
          className={`vb-tab${mainTab === "doctors" ? " active" : ""}`}
          onClick={() => setMainTab("doctors")}
        >
          <Award size={15} /> Best Doctor Matcher ({recommendedDoctors.length})
        </button>
      </div>

      {mainTab === "chat" ? (
      <div style={{ display: "grid", gridTemplateColumns: "0.86fr 1.34fr", gap: "1rem", flex: 1, minHeight: 0, overflow: "hidden" }}>
        {/* Left Tools Card (Tabbed for strict 100vh) */}
        <div className="vb-card" style={{ padding: "1rem 1.15rem", display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}>
          <div style={{ display: "flex", gap: "0.4rem", marginBottom: "0.85rem", flexWrap: "wrap" }}>
            {[
              { id: "symptom", label: "Symptom Checker", Icon: Stethoscope },
              { id: "report", label: "Report", Icon: FileText },
              { id: "prompts", label: "Quick Prompts", Icon: Lightbulb },
            ].map((t) => {
              const Icon = t.Icon;
              const active = toolTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setToolTab(t.id)}
                  style={{
                    flex: 1,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 4,
                    padding: "0.42rem 0.55rem",
                    borderRadius: 10,
                    border: active ? "1.5px solid #0b848c" : "1px solid #d9e7f3",
                    background: active ? "#e4f6f7" : "#f8fbfd",
                    color: active ? "#075b67" : "#3d5575",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  <Icon size={13} /> {t.label}
                </button>
              );
            })}
          </div>

          {toolTab === "symptom" && (
          <div
            style={{
              flex: 1,
              borderRadius: 14,
              padding: "1.05rem",
              background: "linear-gradient(180deg, #e7f6fa 0%, #f1f9fc 100%)",
              border: "1px solid #d5ecf2",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.75rem" }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: "50%",
                    background: "#d5eff5",
                    display: "grid",
                    placeItems: "center",
                    flexShrink: 0,
                  }}
                >
                  <Stethoscope size={22} color="#0b848c" />
                </div>
                <div>
                  <h3 style={{ fontSize: "1.04rem" }}>Symptom Checker &amp; Triage</h3>
                  <p style={{ fontSize: "0.8rem", color: "#364f70" }}>
                    Describe your issue for AI doctor suggestions
                  </p>
                </div>
              </div>
              <textarea
                rows={4}
                placeholder="e.g. skin rash with itching, or chest tightness, or fever for 2 days..."
                value={symptomInput}
                onChange={(e) => setSymptomInput(e.target.value)}
                style={{
                  width: "100%",
                  border: "1px solid #cce3ef",
                  borderRadius: 10,
                  padding: "0.6rem 0.75rem",
                  fontSize: "0.85rem",
                  background: "#ffffff",
                  resize: "none",
                }}
              />
            </div>
            <button
              type="button"
              className="vb-btn-primary-rect"
              style={{ width: "100%", marginTop: "0.75rem" }}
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
          )}

          {toolTab === "report" && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "0.5rem 0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", marginBottom: "0.85rem" }}>
              <div
                style={{
                  width: 46,
                  height: 46,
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
                <p style={{ fontSize: "0.82rem", color: "#4e6785", lineHeight: 1.45 }}>
                  Upload a `.txt`/`.csv` lab file or paste test metrics for a clear plain-language breakdown and specialist recommendation.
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
          )}

          {toolTab === "prompts" && (
          <div style={{ flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <form onSubmit={handleAddQuickPrompt} style={{ display: "flex", gap: "0.4rem", marginBottom: "0.75rem" }}>
              <input
                type="text"
                placeholder="Add custom symptom prompt..."
                value={newQuickPrompt}
                onChange={(e) => setNewQuickPrompt(e.target.value)}
                style={{
                  flex: 1,
                  border: "1px solid #d5e3ef",
                  borderRadius: 9,
                  padding: "0.42rem 0.65rem",
                  fontSize: "0.8rem",
                }}
              />
              <button type="submit" className="vb-btn-primary-rect" style={{ padding: "0.42rem 0.7rem", fontSize: "0.78rem" }}>
                <Plus size={14} /> Add
              </button>
            </form>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", flex: 1, minHeight: 0, overflowY: "auto", paddingRight: "0.2rem" }}>
              {quickPrompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendPrompt(q, q.toLowerCase().includes("report") ? "report" : "triage")}
                  style={{
                    background: "#eef4fb",
                    border: "1px solid #d9e7f5",
                    borderRadius: 10,
                    padding: "0.48rem 0.72rem",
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
          )}
        </div>

        {/* Right AI Chat Window (Paginated for non-scrolling 100vh) */}
        <div className="vb-card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "0.95rem 1.15rem", minHeight: 0, overflow: "hidden" }}>
          <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                paddingBottom: "0.65rem",
                borderBottom: "1px solid #e6f0f8",
                marginBottom: "0.75rem",
                flexShrink: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, #d7f3f6 0%, #eff8fc 100%)",
                    border: "1.5px solid #96dce2",
                    display: "grid",
                    placeItems: "center",
                    position: "relative",
                  }}
                >
                  <Bot size={20} color="#0b848c" />
                  <span
                    style={{
                      position: "absolute",
                      right: 1,
                      bottom: 1,
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      background: "#10b981",
                      border: "2px solid #fff",
                    }}
                  />
                </div>
                <div>
                  <h3 style={{ fontSize: "1.02rem" }}>VitaBridge AI Doctor</h3>
                  <div style={{ fontSize: "0.76rem", color: "#526a88" }}>
                    Detailed guidance &amp; preventive precautions
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  title="Clear conversation"
                  onClick={() => {
                    setThread(INITIAL_THREAD);
                    setHighlightIndex(-1);
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            <div
              ref={chatBoxRef}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
                flex: 1,
                minHeight: 0,
                overflowY: "auto",
                overflowX: "hidden",
                paddingRight: "0.35rem",
              }}
            >
              {thread.map((msg, idx) =>
                msg.sender === "user" ? (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.28 }}
                    style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "0.6rem" }}
                  >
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
                  </motion.div>
                ) : (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 14, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    style={{ display: "flex", alignItems: "flex-start", gap: "0.65rem" }}
                  >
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
                        background:
                          highlightIndex === idx
                            ? "linear-gradient(135deg, #eefbfc 0%, #f4f9fe 100%)"
                            : "#f3f7fc",
                        border:
                          highlightIndex === idx
                            ? "2px solid #0b848c"
                            : "1px solid #e3edf7",
                        boxShadow:
                          highlightIndex === idx
                            ? "0 10px 26px rgba(11, 132, 140, 0.14)"
                            : "none",
                        borderRadius: 16,
                        padding: "1rem 1.15rem",
                        maxWidth: "88%",
                        fontSize: "0.9rem",
                        color: "#0C2454",
                      }}
                    >
                      {(msg.triage || msg.recommendedSpecialty) && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.55rem" }}>
                          {msg.triage && (
                            <span style={{ background: "#dcfce7", color: "#166534", fontSize: "0.72rem", fontWeight: 700, padding: "0.15rem 0.55rem", borderRadius: 9999 }}>
                              Triage: {msg.triage}
                            </span>
                          )}
                          {msg.recommendedSpecialty && (
                            <span style={{ background: "#e0f2fe", color: "#0369a1", fontSize: "0.72rem", fontWeight: 700, padding: "0.15rem 0.55rem", borderRadius: 9999 }}>
                              Suggested Doctor: {msg.recommendedSpecialty}
                            </span>
                          )}
                        </div>
                      )}
                      <p style={{ fontWeight: 600, marginBottom: "0.45rem", lineHeight: 1.45 }}>{msg.intro}</p>
                      {msg.detailedSummary && (
                        <p style={{ color: "#274166", lineHeight: 1.58, marginBottom: "0.65rem", fontSize: "0.88rem" }}>
                          {msg.detailedSummary}
                        </p>
                      )}
                      {msg.bullets?.length > 0 && (
                        <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.38rem", marginBottom: "0.65rem" }}>
                          {msg.bullets.map((b) => (
                            <li key={b} style={{ display: "flex", alignItems: "flex-start", gap: "0.45rem" }}>
                              <CheckCircle2 size={15} color="#10b981" style={{ marginTop: 2, flexShrink: 0 }} />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {msg.precautions?.length > 0 && (
                        <div
                          style={{
                            background: "#fffbeb",
                            border: "1px solid #fde68a",
                            borderRadius: 10,
                            padding: "0.55rem 0.75rem",
                            marginBottom: "0.6rem",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "0.78rem", fontWeight: 700, color: "#92400e", marginBottom: 4 }}>
                            <ShieldAlert size={14} color="#d97706" /> Precautions &amp; Quick Steps to Avoid Complications
                          </div>
                          <ul style={{ paddingLeft: "1rem", margin: 0, fontSize: "0.81rem", color: "#78350f", display: "flex", flexDirection: "column", gap: 3 }}>
                            {msg.precautions.map((p) => (
                              <li key={p}>{p}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {msg.closing && <p style={{ color: "#274166", lineHeight: 1.45 }}>{msg.closing}</p>}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                        {msg.recommendedSpecialty ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSpecialtyFilter(msg.recommendedSpecialty);
                              setIssueQuery(msg.recommendedSpecialty);
                              findBestDoctors(msg.recommendedSpecialty, msg.recommendedSpecialty, true);
                            }}
                            style={{
                              border: "none",
                              background: "#e1f5f6",
                              color: "#075b67",
                              fontWeight: 700,
                              fontSize: "0.78rem",
                              padding: "0.28rem 0.7rem",
                              borderRadius: 9999,
                              cursor: "pointer",
                            }}
                          >
                            View Best {msg.recommendedSpecialty}s ↓
                          </button>
                        ) : <span />}
                        <span style={{ fontSize: "0.72rem", color: "#64748b" }}>{msg.time}</span>
                      </div>
                    </div>
                  </motion.div>
                )
              )}
              {loading && (
                <div style={{ display: "flex", alignItems: "flex-start", gap: "0.65rem" }}>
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
                      padding: "1rem 1.15rem",
                      maxWidth: "88%",
                    }}
                  >
                    <div style={{ fontSize: "0.78rem", color: "#0b848c", fontWeight: 700, marginBottom: "0.45rem" }}>
                      AI Doctor is analyzing your health concern...
                    </div>
                    <ChatMessageSkeleton />
                  </div>
                </div>
              )}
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
      ) : (() => {
        const DOCS_PER_PAGE = 3;
        const totalDocPages = Math.max(1, Math.ceil(recommendedDoctors.length / DOCS_PER_PAGE));
        const safeDocPage = Math.min(docPage, totalDocPages);
        const pagedDoctors = recommendedDoctors.slice(
          (safeDocPage - 1) * DOCS_PER_PAGE,
          safeDocPage * DOCS_PER_PAGE
        );
        return (
      /* Find Best Doctor for Treatment (Qualification + Patient Reviews) */
      <div ref={bestDoctorsRef} className="vb-card" style={{ padding: "1.1rem 1.3rem", flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.75rem", flexShrink: 0 }}>
          <div>
            <h2 style={{ fontSize: "1.18rem", fontWeight: 800, color: "#0C2454", display: "flex", alignItems: "center", gap: 8 }}>
              <Award size={20} color="#0b848c" />
              Find Best Doctor for Your Treatment
            </h2>
            <p style={{ fontSize: "0.82rem", color: "#526a88" }}>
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
            findBestDoctors(issueQuery, specialtyFilter, false);
          }}
          style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: "0.65rem", marginBottom: "0.9rem", flexShrink: 0 }}
        >
          <input
            type="text"
            placeholder="Describe your health issue (e.g. chest pain, skin rash, recurring fever)..."
            value={issueQuery}
            onChange={(e) => setIssueQuery(e.target.value)}
            style={{
              border: "1px solid #cbdbe8",
              borderRadius: 10,
              padding: "0.55rem 0.85rem",
              fontSize: "0.86rem",
            }}
          />
          <select
            value={specialtyFilter}
            onChange={(e) => {
              setSpecialtyFilter(e.target.value);
              findBestDoctors(issueQuery, e.target.value, false);
            }}
            style={{
              border: "1px solid #cbdbe8",
              borderRadius: 10,
              padding: "0.55rem 0.75rem",
              fontSize: "0.85rem",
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

        {recLoading && recommendedDoctors.length === 0 ? (
          <BestDoctorMatcherSkeleton count={2} />
        ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "0.85rem", flex: 1, minHeight: 0, overflow: "hidden" }}>
          {pagedDoctors.map((doc, index) => (
            <motion.div
              key={doc._id || doc.name}
              whileHover={{ y: -4 }}
              transition={{ type: "spring", stiffness: 280, damping: 22 }}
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
            </motion.div>
          ))}
        </div>
        )}
        <PaginationControls
          page={safeDocPage}
          totalPages={totalDocPages}
          totalItems={recommendedDoctors.length}
          pageSize={DOCS_PER_PAGE}
          itemLabel="doctors"
          onPageChange={setDocPage}
        />
      </div>
        );
      })()}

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
        onReviewSubmitted={() => findBestDoctors(issueQuery, specialtyFilter, false)}
      />
    </PortalLayout>
  );
}
