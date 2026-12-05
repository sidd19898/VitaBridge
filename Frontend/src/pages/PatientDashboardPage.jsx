import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Video,
  Phone,
  MessageSquare,
  Sparkles,
  FileText,
  CheckCircle2,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { PatientAppointmentsQueueCard } from "../components/PatientAppointmentsQueueCard";
import { UnifiedEhrTimeline } from "../components/UnifiedEhrTimeline";
import { PrescriptionPdfModal } from "../components/PrescriptionPdfModal";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { buildPdfPayloadFromEhr } from "../utils/prescriptionPdfHelper";

export function PatientDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const patientCode = user?.patientCode || "P00128";
  const [record, setRecord] = useState(null);
  const [fullPrescriptions, setFullPrescriptions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [pdfRx, setPdfRx] = useState(null);
  const [symptoms, setSymptoms] = useState("");
  const [triage, setTriage] = useState({
    level: "Self-care",
    routeTo: "General Physician",
    summary:
      "Describe your symptoms on the left to receive an AI-generated 50–100 word clinical overview, recommended specialist type, and practical precautions to maintain.",
    precautions: [
      "Stay hydrated with water or clear fluids and rest adequately.",
      "Track temperature and symptom changes over 24–48 hours.",
      "Avoid self-medicating with leftover antibiotics.",
    ],
  });
  const [aiError, setAiError] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    api.getRecordByCode(patientCode).then((res) => setRecord(res.data)).catch(() => {});
    api.getPrescriptions("", "", patientCode).then((res) => setFullPrescriptions(res.data || [])).catch(() => {});
    api.getDoctors().then((res) => setDoctors(res.data || [])).catch(() => {});
  }, [patientCode]);

  async function handleCheckSymptoms() {
    if (!symptoms.trim()) {
      setAiError("Please describe your symptoms first.");
      return;
    }
    setAiError("");
    setChecking(true);
    try {
      const res = await api.aiChat({ message: symptoms.trim(), mode: "triage" });
      const reply = res.reply || {};
      setTriage({
        level: reply.triage || "Tele-consult",
        routeTo: reply.recommendedSpecialty || reply.routeTo || "General Physician",
        summary: reply.detailedSummary || reply.closing || reply.intro || "",
        precautions: reply.precautions || reply.bullets || [],
      });
    } catch (err) {
      setAiError(err.message || "Could not analyze symptoms right now.");
    } finally {
      setChecking(false);
    }
  }

  const firstName = (user?.name || "Siddhant").split(" ")[0];

  return (
    <PortalLayout mode="patient">
      {/* Header Row */}
      <div className="vb-page-header" style={{ alignItems: "center" }}>
        <div>
          <h1 className="vb-page-title">Hello, {firstName}!</h1>
          <p className="vb-page-subtitle">Your health, our priority.</p>
        </div>
      </div>

      {/* Patient Appointments & Queue Status */}
      <PatientAppointmentsQueueCard
        patientCode={patientCode}
        patientName={user?.name || ""}
      />

      {/* Top Two-Column Grid: EHR + Telemedicine */}
      <div className="vb-dash-top-grid">
        {/* EHR Card */}
        <div className="vb-card" style={{ padding: "1.2rem" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "0.85rem",
              }}
            >
              <h3 style={{ fontSize: "1.08rem" }}>Electronic Health Records (EHR)</h3>
              <span className="vb-security-pill-compact" style={{ padding: "0.28rem 0.65rem", fontSize: "0.75rem" }}>
                <CheckCircle2 size={13} /> Secure
              </span>
            </div>

            <UnifiedEhrTimeline
              record={record}
              editable={false}
              maxHeight={260}
              onShowPdf={(ehrRx) =>
                setPdfRx(
                  buildPdfPayloadFromEhr({
                    ehrRx,
                    record,
                    fullPrescriptions,
                    doctors,
                  })
                )
              }
            />
          </div>

        {/* Telemedicine Quick Card */}
        <div className="vb-card" style={{ padding: "1.2rem", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.9rem" }}>
              <Video size={20} color="#0b848c" />
              <h3 style={{ fontSize: "1.08rem" }}>Telemedicine</h3>
            </div>
            <p style={{ fontSize: "0.86rem", color: "#4e6785", marginBottom: "1rem", lineHeight: 1.5 }}>
              Connect instantly with your doctor through secure video, audio, or live clinical chat.
            </p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem" }}>
            {[
              { label: "Video", icon: Video, active: true },
              { label: "Audio", icon: Phone, active: false },
              { label: "Chat", icon: MessageSquare, active: false },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.label}
                  type="button"
                  onClick={() =>
                    navigate("/patient/telemedicine", {
                      state: { preferredMode: m.label === "Chat" ? "chat" : "video" },
                    })
                  }
                  style={{
                    border: m.active ? "1.5px solid #99dfe3" : "1px solid #e1edf5",
                    background: m.active ? "#dff6f7" : "#f4f8fc",
                    borderRadius: 14,
                    padding: "1.15rem 0.5rem",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "0.45rem",
                    fontWeight: 600,
                    color: "#0C2454",
                    cursor: "pointer",
                  }}
                >
                  <Icon size={22} color={m.active ? "#0b848c" : "#1e3a6e"} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* AI Assistant Section */}
      <div className="vb-card" style={{ padding: "1.2rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.9rem" }}>
          <Sparkles size={20} color="#0b848c" />
          <h3 style={{ fontSize: "1.08rem" }}>AI Assistant</h3>
        </div>

        <div className="vb-ai-triage-grid">
          <div>
            <div style={{ fontWeight: 700, fontSize: "0.9rem", marginBottom: "0.35rem" }}>Symptom Checker</div>
            <div style={{ fontSize: "0.8rem", color: "#556d8c", marginBottom: "0.45rem" }}>
              Describe your symptoms...
            </div>
            <textarea
              rows={2}
              placeholder="e.g. fever and cough"
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              style={{
                width: "100%",
                border: "1px solid #d4e3ef",
                borderRadius: 10,
                padding: "0.55rem 0.75rem",
                fontSize: "0.86rem",
                marginBottom: "0.55rem",
                resize: "none",
              }}
            />
            {aiError && (
              <div style={{ color: "#b91c1c", fontSize: "0.78rem", marginBottom: "0.45rem", fontWeight: 600 }}>
                {aiError}
              </div>
            )}
            <button
              type="button"
              className="vb-btn-primary-rect"
              style={{ width: "100%" }}
              onClick={handleCheckSymptoms}
              disabled={checking}
            >
              {checking ? "Analyzing with AI Doctor..." : "Check Symptoms"}
            </button>
          </div>

          <div className="vb-ai-triage-mid">
            <div>
              <div style={{ fontWeight: 700, fontSize: "0.9rem", marginBottom: "0.65rem" }}>
                Triage &amp; Doctor Suggestion:
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", fontSize: "0.86rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ width: 9, height: 9, borderRadius: "50%", background: "#10b981" }} />
                  <strong style={{ color: triage.level.includes("Self") ? "#0b848c" : "#0C2454" }}>Self-care</strong>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ width: 9, height: 9, borderRadius: "50%", background: "#2563eb" }} />
                  <strong style={{ color: triage.level.includes("Tele") ? "#0b848c" : "#0C2454" }}>Tele-consult</strong>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ width: 9, height: 9, borderRadius: "50%", background: "#ef4444" }} />
                  <strong style={{ color: triage.level.includes("Urgent") ? "#dc2626" : "#0C2454" }}>Urgent in-person visit</strong>
                </div>
              </div>
            </div>
            <div style={{ fontSize: "0.83rem", color: "#3d5575", marginTop: "0.75rem" }}>
              Recommended Doctor: <strong style={{ color: "#075b67" }}>{triage.routeTo}</strong>
            </div>
            <button
              type="button"
              className="vb-btn-outline-rect"
              style={{ marginTop: "0.5rem", fontSize: "0.76rem", padding: "0.35rem 0.65rem" }}
              onClick={() => navigate("/patient/find-doctors")}
            >
              Find {triage.routeTo} →
            </button>
          </div>

          <div
            style={{
              background: "#f2f8fd",
              border: "1px solid #dcebf6",
              borderRadius: 14,
              padding: "0.95rem",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, fontSize: "0.9rem", marginBottom: "0.45rem" }}>
                <FileText size={16} color="#0b848c" />
                <span>AI Clinical Guidance &amp; Precautions</span>
              </div>
              <p style={{ fontSize: "0.83rem", color: "#274166", lineHeight: 1.55, marginBottom: "0.55rem" }}>
                {triage.summary}
              </p>
              {Array.isArray(triage.precautions) && triage.precautions.length > 0 && (
                <div style={{ background: "#ffffff", borderRadius: 10, padding: "0.55rem 0.7rem", border: "1px solid #dfedf6" }}>
                  <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#075b67", marginBottom: 4 }}>
                    Precautions to Maintain:
                  </div>
                  <ul style={{ paddingLeft: "1rem", margin: 0, fontSize: "0.78rem", color: "#364f70", display: "flex", flexDirection: "column", gap: 3 }}>
                    {triage.precautions.slice(0, 3).map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <button
              type="button"
              className="vb-btn-outline-rect"
              style={{ alignSelf: "flex-end", marginTop: "0.55rem", fontSize: "0.78rem" }}
              onClick={() => navigate("/patient/ai-assistant")}
            >
              Open Full Assistant →
            </button>
          </div>
        </div>
      </div>

      <PrescriptionPdfModal prescription={pdfRx} onClose={() => setPdfRx(null)} />
    </PortalLayout>
  );
}
