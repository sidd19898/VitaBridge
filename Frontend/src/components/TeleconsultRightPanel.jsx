import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  FileText,
  MessageSquare,
  Paperclip,
  Pill,
  Plus,
  Save,
  Send,
  Smile,
  Trash2,
} from "lucide-react";
import { DoctorAvatar } from "./DoctorAvatar";
import { findBlockedScheduleXDrug } from "../utils/scheduleX";

const DEFAULT_GENERAL_ADVICE =
  "Maintain adequate hydration, take proper rest, and eat light home-cooked meals.";
const DEFAULT_RED_FLAG_WARNING =
  "Seek immediate in-person care if experiencing difficulty breathing, persistent high fever, chest pain, severe dizziness, or worsening symptoms.";
const DEFAULT_FOLLOW_UP_PLAN = "Review after 3 days";

function createQuickMedRow() {
  return {
    medicineName: "",
    strength: "",
    dosageFrequency: "1-0-1",
    duration: "3 Days",
    route: "Oral",
    instructions: "After food",
  };
}

/**
 * Shared right-side tabbed consultation panel (Chat when Chat mode | Clinical Notes | Prescription)
 * Supports viewing previous e-Prescriptions as PDF and inline e-Prescription creation for Doctors.
 */
export function TeleconsultRightPanel({
  role = "patient",
  activeTab = "chat",
  onTabChange,
  showChatTab = true,
  room,
  selfAvatarId = "siddhant",
  peerAvatarId = "meera",
  peerName = "Participant",
  isSessionEnded = false,
  chatText = "",
  onChatTextChange,
  onSendChat,
  savedNotes = [],
  draftNoteText = "",
  onDraftNoteChange,
  onSaveNote,
  savingNote = false,
  noteToast = "",
  prescriptions = [],
  onShowPdf,
  onCreatePrescription,
}) {
  const [chatPage, setChatPage] = useState(1);
  const [notesPage, setNotesPage] = useState(1);
  const [rxPage, setRxPage] = useState(1);
  const fileInputRef = useRef(null);

  // Doctor inline New e-Prescription state (full MoHFW clinical fields)
  const [rxStep, setRxStep] = useState("clinical"); // "clinical" | "medicines"
  const [rxDiagnosis, setRxDiagnosis] = useState("");
  const [rxChiefComplaints, setRxChiefComplaints] = useState("");
  const [rxClinicalFindings, setRxClinicalFindings] = useState("");
  const [rxInvestigations, setRxInvestigations] = useState("");
  const [rxMeds, setRxMeds] = useState([createQuickMedRow()]);
  const [rxMedIdx, setRxMedIdx] = useState(0);
  const [rxAdvice, setRxAdvice] = useState(DEFAULT_GENERAL_ADVICE);
  const [rxFollowUp, setRxFollowUp] = useState(DEFAULT_FOLLOW_UP_PLAN);
  const [rxRedFlags, setRxRedFlags] = useState(DEFAULT_RED_FLAG_WARNING);
  const [rxCreating, setRxCreating] = useState(false);
  const [rxError, setRxError] = useState("");
  const [rxSuccess, setRxSuccess] = useState("");

  const CHAT_PAGE_SIZE = 4;
  const totalChatPages = Math.max(1, Math.ceil(room.messages.length / CHAT_PAGE_SIZE));
  const safeChatPage = Math.min(chatPage, totalChatPages);
  const pagedMessages = room.messages.slice(
    (safeChatPage - 1) * CHAT_PAGE_SIZE,
    safeChatPage * CHAT_PAGE_SIZE
  );

  useEffect(() => {
    setChatPage(Math.max(1, Math.ceil(room.messages.length / CHAT_PAGE_SIZE)));
  }, [room.messages.length]);

  const NOTES_PAGE_SIZE = 3;
  const totalNotesPages = Math.max(1, Math.ceil(savedNotes.length / NOTES_PAGE_SIZE));
  const safeNotesPage = Math.min(notesPage, totalNotesPages);
  const pagedNotes = savedNotes.slice(
    (safeNotesPage - 1) * NOTES_PAGE_SIZE,
    safeNotesPage * NOTES_PAGE_SIZE
  );

  const canCreateInline = role === "doctor" && Boolean(onCreatePrescription);
  const RX_PAGE_SIZE = 6;
  const totalRxPages = Math.max(1, Math.ceil(prescriptions.length / RX_PAGE_SIZE));
  const safeRxPage = Math.min(rxPage, totalRxPages);
  const pagedRx = prescriptions.slice(
    (safeRxPage - 1) * RX_PAGE_SIZE,
    safeRxPage * RX_PAGE_SIZE
  );

  function handleFileSelected(e) {
    const file = e.target.files?.[0];
    if (!file || isSessionEnded) return;
    room.sendMessage(`[Attachment] ${file.name}`);
    e.target.value = "";
  }

  function updateQuickMed(idx, field, val) {
    setRxError("");
    const nextVal = field === "medicineName" ? val.toUpperCase() : val;
    setRxMeds((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: nextVal } : m)));
  }

  function addQuickMed() {
    setRxMeds((prev) => {
      const next = [...prev, createQuickMedRow()];
      setRxMedIdx(next.length - 1);
      return next;
    });
  }

  function removeQuickMed(idx) {
    if (rxMeds.length <= 1) {
      setRxMeds([createQuickMedRow()]);
      setRxMedIdx(0);
      return;
    }
    setRxMeds((prev) => prev.filter((_, i) => i !== idx));
    setRxMedIdx((curr) => Math.max(0, Math.min(curr, rxMeds.length - 2)));
  }

  async function handleSubmitQuickRx(targetStatus = "Issued") {
    if (!onCreatePrescription) return;
    setRxError("");
    setRxSuccess("");

    const validMeds = rxMeds.filter((m) => m.medicineName.trim());
    for (const m of validMeds) {
      const blocked = findBlockedScheduleXDrug(m.medicineName);
      if (blocked) {
        setRxStep("medicines");
        setRxError(`Blocked Schedule X / NDPS drug: ${blocked.toUpperCase()}`);
        return;
      }
    }

    if (targetStatus === "Issued") {
      if (!rxDiagnosis.trim()) {
        setRxStep("clinical");
        setRxError("Main Diagnosis is required to issue.");
        return;
      }
      if (validMeds.length === 0) {
        setRxStep("medicines");
        setRxError("Add at least one medicine.");
        return;
      }
    }

    setRxCreating(true);
    try {
      await onCreatePrescription({
        status: targetStatus,
        diagnosis: rxDiagnosis.trim(),
        chiefComplaints: rxChiefComplaints.trim(),
        clinicalFindings: rxClinicalFindings.trim(),
        recommendedInvestigations: rxInvestigations.trim(),
        medicines: validMeds,
        generalAdvice: rxAdvice.trim(),
        followUpPlan: rxFollowUp.trim(),
        redFlagWarnings: rxRedFlags.trim(),
      });
      setRxDiagnosis("");
      setRxChiefComplaints("");
      setRxClinicalFindings("");
      setRxInvestigations("");
      setRxMeds([createQuickMedRow()]);
      setRxMedIdx(0);
      setRxAdvice(DEFAULT_GENERAL_ADVICE);
      setRxFollowUp(DEFAULT_FOLLOW_UP_PLAN);
      setRxRedFlags(DEFAULT_RED_FLAG_WARNING);
      setRxStep("clinical");
      setRxPage(1);
      setRxSuccess(
        targetStatus === "Draft"
          ? "Draft prescription saved."
          : "E-Prescription issued & synced with EHR."
      );
      setTimeout(() => setRxSuccess(""), 4500);
    } catch (err) {
      setRxError(err.message || "Could not save prescription.");
    } finally {
      setRxCreating(false);
    }
  }

  const tabs = [
    ...(showChatTab ? [{ id: "chat", label: "Chat", icon: MessageSquare }] : []),
    { id: "notes", label: "Clinical Notes", icon: ClipboardList },
    { id: "prescription", label: "Prescription", icon: Pill },
    ...(canCreateInline ? [{ id: "create_rx", label: showChatTab ? "Create Rx" : "Create Prescription", icon: FilePlus2 }] : []),
  ];

  const effectiveTab = !showChatTab && activeTab === "chat" ? "prescription" : activeTab;
  const safeMedIdx = Math.min(rxMedIdx, Math.max(0, rxMeds.length - 1));
  const currentMed = rxMeds[safeMedIdx] || createQuickMedRow();
  const hasBlockedQuickDrug = rxMeds.some((m) => findBlockedScheduleXDrug(m.medicineName));

  return (
    <div
      className="vb-card"
      style={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Top Tab Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 0.85rem",
          borderBottom: "1px solid #e4eff7",
          flexShrink: 0,
          gap: "0.25rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: tabs.length >= 4 ? "0.15rem" : "0.25rem", flex: 1 }}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = effectiveTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setRxError("");
                  onTabChange?.(tab.id);
                }}
                style={{
                  border: "none",
                  borderBottom: active ? "2.5px solid #2563eb" : "2.5px solid transparent",
                  background: "transparent",
                  padding: tabs.length >= 4 ? "0.62rem 0.42rem" : "0.65rem 0.55rem",
                  fontSize: tabs.length >= 4 ? "0.77rem" : "0.81rem",
                  fontWeight: 700,
                  color: active ? "#2563eb" : "#334155",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                <Icon size={14} /> {tab.label}
              </button>
            );
          })}
        </div>

        {effectiveTab === "chat" && showChatTab && totalChatPages > 1 && (
          <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "0.72rem", color: "#526a88" }}>
            <button
              type="button"
              disabled={safeChatPage <= 1}
              onClick={() => setChatPage((p) => Math.max(1, p - 1))}
              style={{ border: "1px solid #d5e3ef", background: "#fff", borderRadius: 6, padding: "0.14rem 0.4rem", cursor: safeChatPage <= 1 ? "not-allowed" : "pointer" }}
            >
              ‹
            </button>
            <span>{safeChatPage}/{totalChatPages}</span>
            <button
              type="button"
              disabled={safeChatPage >= totalChatPages}
              onClick={() => setChatPage((p) => Math.min(totalChatPages, p + 1))}
              style={{ border: "1px solid #d5e3ef", background: "#fff", borderRadius: 6, padding: "0.14rem 0.4rem", cursor: safeChatPage >= totalChatPages ? "not-allowed" : "pointer" }}
            >
              ›
            </button>
          </div>
        )}
      </div>

      {/* Tab Body */}
      {effectiveTab === "chat" && showChatTab ? (
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", padding: "0.75rem 0.9rem" }}>
          <div
            style={{
              flex: 1,
              minHeight: 0,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              gap: "0.6rem",
              marginBottom: "0.65rem",
            }}
          >
            {room.messages.length === 0 ? (
              <div style={{ margin: "auto 0", textAlign: "center", color: "#64748b", fontSize: "0.84rem", padding: "0 0.5rem" }}>
                No messages yet. Start your consultation chat with <strong>{peerName}</strong> below.
              </div>
            ) : (
              pagedMessages.map((m, idx) => {
                const isMine = m.senderRole === role;
                return (
                  <div
                    key={m._id || idx}
                    style={{
                      display: "flex",
                      justifyContent: isMine ? "flex-end" : "flex-start",
                      alignItems: "flex-end",
                      gap: "0.48rem",
                    }}
                  >
                    {!isMine && <DoctorAvatar id={peerAvatarId} name={peerName} size={30} rounded="50%" />}
                    <div
                      style={{
                        background: isMine ? "#dbeafe" : "#f1f5f9",
                        color: "#0f172a",
                        padding: "0.5rem 0.8rem",
                        borderRadius: isMine ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                        maxWidth: "78%",
                        fontSize: "0.84rem",
                        lineHeight: 1.38,
                      }}
                    >
                      {!isMine && (
                        <div style={{ fontWeight: 700, fontSize: "0.72rem", color: "#1e3a8a", marginBottom: 2 }}>
                          {m.senderName || peerName}
                        </div>
                      )}
                      <div>{m.text}</div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "flex-end",
                          gap: 3,
                          fontSize: "0.67rem",
                          color: "#64748b",
                          marginTop: 2,
                        }}
                      >
                        <span>{m.timeLabel || ""}</span>
                        {isMine && <CheckCheck size={12} color="#2563eb" />}
                      </div>
                    </div>
                    {isMine && <DoctorAvatar id={selfAvatarId} size={30} rounded="50%" />}
                  </div>
                );
              })
            )}
            {room.typingUser && (
              <div style={{ fontSize: "0.76rem", color: "#0a8d86", fontStyle: "italic" }}>
                {room.typingUser} is typing...
              </div>
            )}
          </div>

          <form
            onSubmit={onSendChat}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.45rem",
              flexShrink: 0,
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              style={{ display: "none" }}
              onChange={handleFileSelected}
            />
            <div
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                gap: "0.45rem",
                border: "1px solid #d5e3ef",
                borderRadius: 12,
                padding: "0.45rem 0.65rem",
                background: "#f8fafc",
              }}
            >
              <button
                type="button"
                disabled={isSessionEnded}
                onClick={() => fileInputRef.current?.click()}
                title="Share attachment filename"
                style={{ border: "none", background: "transparent", color: "#64748b", cursor: "pointer", padding: 0, display: "grid", placeItems: "center" }}
              >
                <Paperclip size={16} />
              </button>
              <input
                type="text"
                disabled={isSessionEnded}
                placeholder={isSessionEnded ? "Session closed" : "Type a message..."}
                value={chatText}
                onChange={(e) => {
                  onChatTextChange?.(e.target.value);
                  room.notifyTyping();
                }}
                style={{ border: "none", outline: "none", flex: 1, background: "transparent", fontSize: "0.86rem", color: "#0f172a" }}
              />
              <button
                type="button"
                disabled={isSessionEnded}
                onClick={() => onChatTextChange?.(`${chatText} 👍`.trim())}
                title="Insert quick acknowledgement"
                style={{ border: "none", background: "transparent", color: "#64748b", cursor: "pointer", padding: 0, display: "grid", placeItems: "center" }}
              >
                <Smile size={16} />
              </button>
            </div>
            <button
              type="submit"
              disabled={isSessionEnded}
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                border: "none",
                background: "#2563eb",
                color: "#ffffff",
                display: "grid",
                placeItems: "center",
                cursor: isSessionEnded ? "not-allowed" : "pointer",
                opacity: isSessionEnded ? 0.5 : 1,
                flexShrink: 0,
              }}
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      ) : effectiveTab === "notes" ? (
        <div style={{ flex: 1, minHeight: 0, padding: "0.85rem 0.95rem", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "0.6rem", overflow: "hidden" }}>
          <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: "0.55rem", overflow: "hidden" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0C2454" }}>Clinical Notes</span>
                <span style={{ fontSize: "0.7rem", color: "#64748b" }}>{draftNoteText.length} / 2000</span>
              </div>
              <textarea
                rows={4}
                maxLength={2000}
                value={draftNoteText}
                placeholder="Add clinical notes during consultation..."
                onChange={(e) => onDraftNoteChange?.(e.target.value)}
                style={{
                  width: "100%",
                  border: "1px solid #d5e3ef",
                  borderRadius: 10,
                  padding: "0.55rem 0.7rem",
                  fontSize: "0.82rem",
                  resize: "none",
                  lineHeight: 1.4,
                }}
              />
              {onSaveNote && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ fontSize: "0.72rem", color: "#15803d", fontWeight: 600 }}>{noteToast}</span>
                  <button
                    type="button"
                    disabled={savingNote}
                    onClick={onSaveNote}
                    className="vb-btn-primary-rect"
                    style={{ fontSize: "0.76rem", padding: "0.36rem 0.8rem" }}
                  >
                    <Save size={13} /> {savingNote ? "Saving..." : "Save Note"}
                  </button>
                </div>
              )}
            </div>

            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0C2454", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #e6eff7", paddingTop: "0.45rem" }}>
              <span>Saved Session Notes ({savedNotes.length})</span>
              {totalNotesPages > 1 && (
                <div style={{ display: "flex", gap: 4 }}>
                  <button type="button" disabled={safeNotesPage <= 1} onClick={() => setNotesPage((p) => p - 1)} style={{ border: "1px solid #d5e3ef", background: "#fff", borderRadius: 6, padding: "0.1rem 0.4rem", cursor: "pointer" }}>‹</button>
                  <span>{safeNotesPage}/{totalNotesPages}</span>
                  <button type="button" disabled={safeNotesPage >= totalNotesPages} onClick={() => setNotesPage((p) => p + 1)} style={{ border: "1px solid #d5e3ef", background: "#fff", borderRadius: 6, padding: "0.1rem 0.4rem", cursor: "pointer" }}>›</button>
                </div>
              )}
            </div>

            {pagedNotes.length === 0 ? (
              <div style={{ fontSize: "0.81rem", color: "#64748b" }}>
                No notes saved yet for this appointment.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                {pagedNotes.map((n, i) => (
                  <div
                    key={n._id || i}
                    style={{
                      border: "1px solid #e2edf7",
                      background: "#fafdff",
                      borderRadius: 10,
                      padding: "0.52rem 0.72rem",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: "#0b848c", fontWeight: 700, marginBottom: 2 }}>
                      <span>{n.authorName || n.authorRole}</span>
                      <span>{n.savedAt ? new Date(n.savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</span>
                    </div>
                    <div style={{ fontSize: "0.8rem", color: "#1e293b", lineHeight: 1.35 }}>
                      {n.text}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : effectiveTab === "prescription" ? (
        /* Dedicated Full-Height Previous E-Prescriptions Tab */
        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: "0.85rem 0.95rem",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "0.55rem",
            overflow: "hidden",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "0.48rem", flex: 1, minHeight: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.84rem", fontWeight: 700, color: "#0C2454" }}>
                Previous E-Prescriptions ({prescriptions.length})
              </span>
              {totalRxPages > 1 && (
                <div style={{ display: "flex", gap: 4, fontSize: "0.74rem", alignItems: "center", color: "#526a88" }}>
                  <button type="button" disabled={safeRxPage <= 1} onClick={() => setRxPage((p) => p - 1)} style={{ border: "1px solid #d5e3ef", background: "#fff", borderRadius: 6, padding: "0.1rem 0.4rem", cursor: "pointer" }}>‹</button>
                  <span>{safeRxPage}/{totalRxPages}</span>
                  <button type="button" disabled={safeRxPage >= totalRxPages} onClick={() => setRxPage((p) => p + 1)} style={{ border: "1px solid #d5e3ef", background: "#fff", borderRadius: 6, padding: "0.1rem 0.4rem", cursor: "pointer" }}>›</button>
                </div>
              )}
            </div>

            {pagedRx.length === 0 ? (
              <div style={{ fontSize: "0.82rem", color: "#64748b", padding: "0.8rem 0.65rem", background: "#f8fafc", borderRadius: 10, border: "1px dashed #d5e3ef", textAlign: "center" }}>
                No previous prescriptions found for this patient.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                {pagedRx.map((rx) => (
                  <div
                    key={rx._id}
                    style={{
                      border: rx.status === "Draft" ? "1px solid #fde68a" : "1px solid #e2edf7",
                      background: rx.status === "Draft" ? "#fffdf5" : "#fafdff",
                      borderRadius: 10,
                      padding: "0.52rem 0.72rem",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.45rem",
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <span style={{ fontWeight: 700, fontSize: "0.83rem", color: "#0C2454", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {rx.diagnosis || "Consultation Prescription"}
                        </span>
                        {rx.status === "Draft" && (
                          <span style={{ fontSize: "0.65rem", fontWeight: 700, background: "#fef3c7", color: "#b45309", padding: "0.08rem 0.35rem", borderRadius: 9999 }}>
                            Draft
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: "0.73rem", color: "#526a88" }}>
                        {rx.issuedDate} • {(rx.medicines || []).length} med(s)
                      </div>
                    </div>
                    <button
                      type="button"
                      className="vb-btn-outline-rect"
                      style={{ fontSize: "0.74rem", padding: "0.26rem 0.58rem", flexShrink: 0 }}
                      onClick={() => onShowPdf?.(rx)}
                    >
                      <FileText size={12} /> View PDF
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Dedicated Full-Height Create Prescription Tab (Doctor) */
        <div
          style={{
            flex: 1,
            minHeight: 0,
            padding: "0.85rem 0.95rem",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "0.55rem",
            overflow: "hidden",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "0.48rem", flex: 1, minHeight: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
              <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#0C2454", display: "inline-flex", alignItems: "center", gap: 5 }}>
                <FilePlus2 size={15} color="#0a8d86" /> New e-Prescription
              </span>
              <div style={{ display: "inline-flex", background: "#f1f6fb", border: "1px solid #dbe7f2", borderRadius: 8, padding: 2, gap: 2 }}>
                <button
                  type="button"
                  onClick={() => setRxStep("clinical")}
                  style={{
                    border: "none",
                    borderRadius: 6,
                    padding: "0.2rem 0.5rem",
                    fontSize: "0.71rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    background: rxStep === "clinical" ? "#ffffff" : "transparent",
                    color: rxStep === "clinical" ? "#0a8d86" : "#526a88",
                    boxShadow: rxStep === "clinical" ? "0 1px 2px rgba(12,36,84,0.08)" : "none",
                  }}
                >
                  1. Clinical
                </button>
                <button
                  type="button"
                  onClick={() => setRxStep("medicines")}
                  style={{
                    border: "none",
                    borderRadius: 6,
                    padding: "0.2rem 0.5rem",
                    fontSize: "0.71rem",
                    fontWeight: 700,
                    cursor: "pointer",
                    background: rxStep === "medicines" ? "#ffffff" : "transparent",
                    color: rxStep === "medicines" ? "#0a8d86" : "#526a88",
                    boxShadow: rxStep === "medicines" ? "0 1px 2px rgba(12,36,84,0.08)" : "none",
                  }}
                >
                  2. Meds &amp; Advice ({rxMeds.filter((m) => m.medicineName.trim()).length})
                </button>
              </div>
            </div>

            {rxError && (
              <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", padding: "0.38rem 0.6rem", borderRadius: 8, fontSize: "0.74rem", fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}>
                <AlertTriangle size={14} /> {rxError}
              </div>
            )}
            {rxSuccess && (
              <div style={{ background: "#dcfce7", border: "1px solid #86efac", color: "#166534", padding: "0.38rem 0.6rem", borderRadius: 8, fontSize: "0.74rem", fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <CheckCircle2 size={14} /> {rxSuccess}
                </span>
                <button
                  type="button"
                  onClick={() => onTabChange?.("prescription")}
                  style={{ border: "none", background: "transparent", color: "#15803d", fontWeight: 800, fontSize: "0.72rem", textDecoration: "underline", cursor: "pointer", padding: 0 }}
                >
                  View List
                </button>
              </div>
            )}

            {rxStep === "clinical" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.48rem", flex: 1, minHeight: 0 }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.73rem", fontWeight: 700, color: "#0C2454", marginBottom: 3 }}>
                    Main Diagnosis *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Viral Fever, Mild Hypertension"
                    value={rxDiagnosis}
                    onChange={(e) => {
                      setRxError("");
                      setRxDiagnosis(e.target.value);
                    }}
                    style={{ width: "100%", minWidth: 0, boxSizing: "border-box", border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.42rem 0.6rem", fontSize: "0.8rem" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.73rem", fontWeight: 700, color: "#0C2454", marginBottom: 3 }}>
                    Symptoms &amp; History (Chief Complaints)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Fever since 3 days, mild sore throat, headache..."
                    value={rxChiefComplaints}
                    onChange={(e) => setRxChiefComplaints(e.target.value)}
                    style={{ width: "100%", minWidth: 0, boxSizing: "border-box", border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.4rem 0.6rem", fontSize: "0.78rem", resize: "none" }}
                  />
                </div>

                <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                    <label style={{ fontSize: "0.73rem", fontWeight: 700, color: "#0C2454" }}>
                      Examination Notes (Clinical Findings)
                    </label>
                    {draftNoteText?.trim() && rxClinicalFindings.trim() !== draftNoteText.trim() && (
                      <button
                        type="button"
                        onClick={() => setRxClinicalFindings(draftNoteText.trim())}
                        style={{ border: "1px solid #bae6e8", background: "#ecfdfb", color: "#0b726b", borderRadius: 6, padding: "0.1rem 0.42rem", fontSize: "0.68rem", fontWeight: 700, cursor: "pointer" }}
                      >
                        Copy Clinical Notes
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={2}
                    placeholder="e.g. Vitals stable, temp 99.8°F, mild pharyngeal congestion..."
                    value={rxClinicalFindings}
                    onChange={(e) => setRxClinicalFindings(e.target.value)}
                    style={{ width: "100%", flex: 1, minHeight: 48, minWidth: 0, boxSizing: "border-box", border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.4rem 0.6rem", fontSize: "0.78rem", resize: "none" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.73rem", fontWeight: 700, color: "#0C2454", marginBottom: 3 }}>
                    Lab Tests / Scans (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CBC, CRP, Dengue NS1 (leave blank if None)"
                    value={rxInvestigations}
                    onChange={(e) => setRxInvestigations(e.target.value)}
                    style={{ width: "100%", minWidth: 0, boxSizing: "border-box", border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.4rem 0.6rem", fontSize: "0.78rem" }}
                  />
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", flex: 1, minHeight: 0 }}>
                <div style={{ background: "#f8fbfd", border: "1px solid #e1edf6", borderRadius: 10, padding: "0.5rem", display: "flex", flexDirection: "column", gap: "0.38rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "0.73rem", fontWeight: 700, color: "#0C2454" }}>
                      Medicine {safeMedIdx + 1} of {rxMeds.length}
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      {rxMeds.length > 1 && (
                        <>
                          <button type="button" disabled={safeMedIdx === 0} onClick={() => setRxMedIdx((i) => Math.max(0, i - 1))} style={{ border: "1px solid #d5e3ef", background: "#fff", borderRadius: 6, padding: "0.1rem 0.4rem", fontSize: "0.7rem", cursor: "pointer" }}>Prev</button>
                          <button type="button" disabled={safeMedIdx >= rxMeds.length - 1} onClick={() => setRxMedIdx((i) => Math.min(rxMeds.length - 1, i + 1))} style={{ border: "1px solid #d5e3ef", background: "#fff", borderRadius: 6, padding: "0.1rem 0.4rem", fontSize: "0.7rem", cursor: "pointer" }}>Next</button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={addQuickMed}
                        style={{
                          border: "1px solid #bae6e8",
                          background: "#ecfdfb",
                          color: "#0b726b",
                          borderRadius: 6,
                          padding: "0.14rem 0.45rem",
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 3,
                          cursor: "pointer",
                        }}
                      >
                        <Plus size={11} /> Add Med
                      </button>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.35fr) minmax(0, 0.85fr) auto", gap: "0.38rem", alignItems: "center" }}>
                    <input
                      type="text"
                      placeholder="MEDICINE NAME *"
                      value={currentMed.medicineName}
                      onChange={(e) => updateQuickMed(safeMedIdx, "medicineName", e.target.value)}
                      style={{ width: "100%", minWidth: 0, boxSizing: "border-box", border: "1px solid #cbdbe8", borderRadius: 7, padding: "0.36rem 0.5rem", fontSize: "0.78rem", textTransform: "uppercase" }}
                    />
                    <input
                      type="text"
                      placeholder="Strength (650 MG)"
                      value={currentMed.strength}
                      onChange={(e) => updateQuickMed(safeMedIdx, "strength", e.target.value)}
                      style={{ width: "100%", minWidth: 0, boxSizing: "border-box", border: "1px solid #cbdbe8", borderRadius: 7, padding: "0.36rem 0.5rem", fontSize: "0.78rem" }}
                    />
                    <button
                      type="button"
                      title="Clear/Remove medicine"
                      onClick={() => removeQuickMed(safeMedIdx)}
                      style={{ width: 28, height: 28, borderRadius: 7, border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", display: "grid", placeItems: "center", cursor: "pointer" }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 0.85fr) minmax(0, 0.85fr)", gap: "0.38rem" }}>
                    <input
                      type="text"
                      placeholder="Dosage (1-0-1)"
                      value={currentMed.dosageFrequency}
                      onChange={(e) => updateQuickMed(safeMedIdx, "dosageFrequency", e.target.value)}
                      style={{ width: "100%", minWidth: 0, boxSizing: "border-box", border: "1px solid #cbdbe8", borderRadius: 7, padding: "0.35rem 0.48rem", fontSize: "0.76rem" }}
                    />
                    <input
                      type="text"
                      placeholder="Duration (3 Days)"
                      value={currentMed.duration}
                      onChange={(e) => updateQuickMed(safeMedIdx, "duration", e.target.value)}
                      style={{ width: "100%", minWidth: 0, boxSizing: "border-box", border: "1px solid #cbdbe8", borderRadius: 7, padding: "0.35rem 0.48rem", fontSize: "0.76rem" }}
                    />
                    <select
                      value={currentMed.route}
                      onChange={(e) => updateQuickMed(safeMedIdx, "route", e.target.value)}
                      style={{ width: "100%", minWidth: 0, boxSizing: "border-box", border: "1px solid #cbdbe8", borderRadius: 7, padding: "0.33rem 0.4rem", fontSize: "0.76rem", background: "#fff" }}
                    >
                      <option value="Oral">Oral</option>
                      <option value="Topical">Topical</option>
                      <option value="Drops">Drops</option>
                      <option value="Inhaler">Inhaler</option>
                      <option value="Sublingual">Sublingual</option>
                      <option value="IV / IM">IV / IM</option>
                    </select>
                  </div>

                  <input
                    type="text"
                    placeholder="Special Instructions (e.g. After food if temp > 100°F)"
                    value={currentMed.instructions}
                    onChange={(e) => updateQuickMed(safeMedIdx, "instructions", e.target.value)}
                    style={{ width: "100%", minWidth: 0, boxSizing: "border-box", border: "1px solid #cbdbe8", borderRadius: 7, padding: "0.34rem 0.48rem", fontSize: "0.76rem" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 700, color: "#0C2454", marginBottom: 2 }}>
                    General Advice &amp; Lifestyle
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Hydration, dietary advice, and rest instructions..."
                    value={rxAdvice}
                    onChange={(e) => setRxAdvice(e.target.value)}
                    style={{ width: "100%", minWidth: 0, boxSizing: "border-box", border: "1px solid #cbdbe8", borderRadius: 8, padding: "0.36rem 0.55rem", fontSize: "0.76rem", resize: "none" }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 0.9fr) minmax(0, 1.1fr)", gap: "0.42rem" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "0.71rem", fontWeight: 700, color: "#0C2454", marginBottom: 2 }}>
                      Follow-Up Plan
                    </label>
                    <input
                      type="text"
                      placeholder="Review after 3 days"
                      value={rxFollowUp}
                      onChange={(e) => setRxFollowUp(e.target.value)}
                      style={{ width: "100%", minWidth: 0, boxSizing: "border-box", border: "1px solid #cbdbe8", borderRadius: 7, padding: "0.34rem 0.48rem", fontSize: "0.75rem" }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.71rem", fontWeight: 700, color: "#0C2454", marginBottom: 2 }}>
                      Emergency Warning Signs
                    </label>
                    <input
                      type="text"
                      placeholder="Red flag symptoms..."
                      value={rxRedFlags}
                      onChange={(e) => setRxRedFlags(e.target.value)}
                      style={{ width: "100%", minWidth: 0, boxSizing: "border-box", border: "1px solid #cbdbe8", borderRadius: 7, padding: "0.34rem 0.48rem", fontSize: "0.75rem" }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: "0.48rem", flexShrink: 0 }}>
            <button
              type="button"
              disabled={rxCreating || hasBlockedQuickDrug}
              className="vb-btn-outline-rect"
              style={{ flex: 0.72, justifyContent: "center", fontSize: "0.77rem", padding: "0.46rem 0.5rem" }}
              onClick={() => handleSubmitQuickRx("Draft")}
            >
              <Save size={14} /> Save Draft
            </button>
            {rxStep === "clinical" ? (
              <button
                type="button"
                className="vb-btn-primary-rect"
                style={{ flex: 1.28, justifyContent: "center", fontSize: "0.79rem", padding: "0.46rem 0.65rem" }}
                onClick={() => setRxStep("medicines")}
              >
                Next: Meds &amp; Advice →
              </button>
            ) : (
              <button
                type="button"
                disabled={rxCreating || hasBlockedQuickDrug}
                className="vb-btn-primary-rect"
                style={{ flex: 1.28, justifyContent: "center", fontSize: "0.79rem", padding: "0.46rem 0.65rem" }}
                onClick={() => handleSubmitQuickRx("Issued")}
              >
                <FilePlus2 size={15} /> {rxCreating ? "Issuing..." : "Issue e-Prescription"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
