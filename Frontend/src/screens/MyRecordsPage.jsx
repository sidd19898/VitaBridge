"use client";

// Technology: React Electronic Health Records (History, Prescriptions & Allergies)
import { useEffect, useState } from "react";
import {
  ClipboardPlus,
  Pill,
  AlertTriangle,
  Stethoscope,
  Activity,
  HeartPulse,
  Eye,
  Lock,
  Info,
  FileText,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { PrescriptionPdfModal } from "../components/PrescriptionPdfModal";
import { EhrTimelineSkeleton, Skeleton } from "../components/Skeleton";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { buildPdfPayloadFromEhr } from "../utils/prescriptionPdfHelper";

// React UI component (MyRecordsPage) rendering part of MyRecordsPage.
export function MyRecordsPage() {
  const { user } = useAuth();
  const patientCode = user?.patientCode || "P00128";
  const [record, setRecord] = useState(null);
  const [fullPrescriptions, setFullPrescriptions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [activeTab, setActiveTab] = useState("history");
  const [selectedItem, setSelectedItem] = useState(null);
  const [pdfRx, setPdfRx] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.allSettled([
      api.getRecordByCode(patientCode).then((res) => {
        if (active) setRecord(res.data);
      }),
      api.getPrescriptions("", "", patientCode).then((res) => {
        if (active) setFullPrescriptions(res.data || []);
      }),
      api.getDoctors().then((res) => {
        if (active) setDoctors(res.data || []);
      }),
    ]).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [patientCode]);

  const history = record?.medicalHistory || [];
  const prescriptions = record?.prescriptions || [];
  const allergies = record?.allergies || [];

  return (
    <PortalLayout mode="patient">
      <div className="vb-page-header">
        <div>
          <h1 className="vb-page-title">My Records</h1>
          <p className="vb-page-subtitle">Your complete medical information, all in one place.</p>
        </div>
        <div className="vb-security-pill">
          <Lock size={16} color="#0b848c" />
          <div>
            <div>Your data is secure with</div>
            <strong>end-to-end encryption.</strong>
          </div>
        </div>
      </div>

      {/* 4 Summary Stat Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "1rem",
          marginBottom: "1.35rem",
        }}
      >
        {[
          {
            count: history.length,
            label: "Medical History Records",
            icon: ClipboardPlus,
            bg: "#ecf8f9",
            iconBg: "#139aa3",
            color: "#ffffff",
            tab: "history",
          },
          {
            count: prescriptions.length,
            label: "Prescriptions",
            icon: Pill,
            bg: "#f4f0ff",
            iconBg: "#e9dfff",
            color: "#7c3aed",
            tab: "prescriptions",
          },
          {
            count: allergies.length,
            label: "Allergy Record",
            icon: AlertTriangle,
            bg: "#fff6ed",
            iconBg: "#ffedd5",
            color: "#f97316",
            tab: "allergies",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setActiveTab(card.tab)}
              style={{
                background: card.bg,
                border: "1px solid #e2edf5",
                borderRadius: 16,
                padding: "1.1rem 1.2rem",
                display: "flex",
                alignItems: "center",
                gap: "0.95rem",
                textAlign: "left",
                cursor: "pointer",
              }}
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  background: card.iconBg,
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                <Icon size={25} color={card.color} />
              </div>
              <div>
                <div style={{ fontSize: "1.7rem", fontWeight: 800, color: "#0C2454", lineHeight: 1.1 }}>
                  {card.count}
                </div>
                <div style={{ fontSize: "0.84rem", color: "#3d5575", marginTop: 2 }}>{card.label}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="vb-tabs">
        {[
          { id: "history", label: "Medical History", icon: Activity },
          { id: "prescriptions", label: "Prescriptions", icon: Pill },
          { id: "allergies", label: "Allergies", icon: AlertTriangle },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              className={`vb-tab${activeTab === t.id ? " active" : ""}`}
              onClick={() => setActiveTab(t.id)}
            >
              <Icon size={16} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Timeline Content */}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem", marginBottom: "1.15rem" }}>
        {loading && !record && <EhrTimelineSkeleton count={3} />}
        {!loading && activeTab === "history" && history.length === 0 && (
          <div className="vb-card" style={{ padding: "1.5rem", textAlign: "center", color: "#526a88" }}>
            No medical history yet. Your records will be updated by your doctor after a consultation.
          </div>
        )}
        {activeTab === "history" &&
          history.map((entry, idx) => {
            const icons = [Stethoscope, Activity, HeartPulse];
            const bgs = ["#dcf4f6", "#e1f0ff", "#ede7ff"];
            const colors = ["#0b848c", "#0284c7", "#7c3aed"];
            const Icon = icons[idx % icons.length];
            return (
              <div
                key={idx}
                className="vb-card"
                style={{
                  padding: "1.15rem 1.35rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "1rem",
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: "1rem", flex: 1, minWidth: 240 }}>
                  <div
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: "50%",
                      background: bgs[idx % bgs.length],
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={24} color={colors[idx % colors.length]} />
                  </div>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.2rem" }}>
                      <h3 style={{ fontSize: "1.06rem" }}>{entry.title}</h3>
                      <span style={{ background: "#e1f5f6", color: "#075b67", fontSize: "0.72rem", fontWeight: 700, padding: "0.14rem 0.55rem", borderRadius: 9999, textTransform: "capitalize" }}>
                        {entry.category || "checkup"}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.84rem", color: "#526a88", marginBottom: "0.3rem" }}>
                      Attending Clinician: <strong>{entry.doctor}</strong> · Recorded on <strong>{entry.date}</strong>
                    </div>
                    <p style={{ fontSize: "0.89rem", color: "#274166", lineHeight: 1.5 }}>{entry.summary}</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  onClick={() =>
                    setSelectedItem({
                      type: "Medical History",
                      title: entry.title,
                      doctor: entry.doctor,
                      date: entry.date,
                      category: entry.category || "General Consultation",
                      summary: entry.summary,
                      details: [
                        { label: "Diagnosis / Visit Type", value: entry.title },
                        { label: "Clinical Category", value: (entry.category || "checkup").toUpperCase() },
                        { label: "Attending Doctor", value: entry.doctor || "Dr. Meera Sharma" },
                        { label: "Visit Date", value: entry.date || "Recent" },
                        { label: "Patient ID", value: patientCode },
                      ],
                      guidance: "Keep follow-up notes handy before your next appointment and notify your doctor if symptoms recur.",
                    })
                  }
                >
                  <Eye size={15} /> View Details
                </button>
              </div>
            );
          })}

        {activeTab === "prescriptions" && prescriptions.length === 0 && (
          <div className="vb-card" style={{ padding: "1.5rem", textAlign: "center", color: "#526a88" }}>
            No prescriptions yet. Digital prescriptions from your doctor will appear here.
          </div>
        )}
        {activeTab === "prescriptions" &&
          prescriptions.map((rx, idx) => (
            <div
              key={idx}
              className="vb-card"
              style={{
                padding: "1.1rem 1.35rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                flexWrap: "wrap",
              }}
            >
              <div style={{ flex: 1, minWidth: 240 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.25rem" }}>
                  <h3 style={{ fontSize: "1.06rem" }}>{rx.medicine}</h3>
                  {rx.dosage && (
                    <span style={{ background: "#f3e8ff", color: "#6d28d9", fontSize: "0.73rem", fontWeight: 700, padding: "0.14rem 0.55rem", borderRadius: 9999 }}>
                      {rx.dosage}
                    </span>
                  )}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", fontSize: "0.82rem", color: "#364f70", marginBottom: "0.25rem" }}>
                  <span><strong>Schedule:</strong> {rx.frequency}</span>
                  <span>•</span>
                  <span><strong>Duration:</strong> {rx.duration}</span>
                </div>
                <div style={{ fontSize: "0.81rem", color: "#526a88" }}>
                  Prescribed by <strong>{rx.doctor}</strong> on {rx.date}
                </div>
              </div>
              <div style={{ display: "flex", gap: "0.55rem", alignItems: "center" }}>
                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  onClick={() =>
                    setSelectedItem({
                      type: "Prescription",
                      title: rx.medicine,
                      doctor: rx.doctor,
                      date: rx.date,
                      rawRx: rx,
                      summary: `Prescribed ${rx.medicine} (${rx.dosage || "standard strength"}) to be taken ${rx.frequency} for ${rx.duration}.`,
                      details: [
                        { label: "Medication", value: rx.medicine },
                        { label: "Dosage / Strength", value: rx.dosage || "As directed" },
                        { label: "Frequency", value: rx.frequency || "Once Daily" },
                        { label: "Course Duration", value: rx.duration || "As advised" },
                        { label: "Prescribing Doctor", value: rx.doctor || "Dr. Meera Sharma" },
                        { label: "Issued Date", value: rx.date || "Recent" },
                      ],
                      guidance: "Complete the prescribed course as directed. Do not share prescription medication or exceed recommended frequency.",
                    })
                  }
                >
                  <Eye size={15} /> View Details
                </button>
                <button
                  type="button"
                  className="vb-btn-primary-rect"
                  onClick={() =>
                    setPdfRx(
                      buildPdfPayloadFromEhr({
                        ehrRx: rx,
                        record,
                        fullPrescriptions,
                        doctors,
                      })
                    )
                  }
                >
                  <FileText size={15} /> Show PDF
                </button>
              </div>
            </div>
          ))}

        {activeTab === "allergies" && allergies.length === 0 && (
          <div className="vb-card" style={{ padding: "1.5rem", textAlign: "center", color: "#526a88" }}>
            No recorded allergies yet. You can add or edit known allergies in My Profile.
          </div>
        )}
        {activeTab === "allergies" &&
          allergies.map((al, idx) => (
            <div
              key={idx}
              className="vb-card"
              style={{
                padding: "1.1rem 1.35rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                flexWrap: "wrap",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", marginBottom: "0.25rem" }}>
                  <h3 style={{ fontSize: "1.06rem" }}>{al.name}</h3>
                  <span
                    style={{
                      background: al.severity === "Severe" ? "#fee2e2" : "#ffedd5",
                      color: al.severity === "Severe" ? "#b91c1c" : "#c2410c",
                      fontSize: "0.74rem",
                      fontWeight: 700,
                      padding: "0.14rem 0.58rem",
                      borderRadius: 9999,
                    }}
                  >
                    {al.severity || "Moderate"} Severity
                  </span>
                </div>
                <p style={{ fontSize: "0.88rem", color: "#274166", lineHeight: 1.45 }}>
                  {al.notes || "Avoid exposure and inform clinicians before starting new prescriptions."}
                </p>
              </div>
              <button
                type="button"
                className="vb-btn-outline-rect"
                onClick={() =>
                  setSelectedItem({
                    type: "Allergy Record",
                    title: al.name,
                    summary: al.notes || `Recorded ${al.severity || "Moderate"} sensitivity to ${al.name}.`,
                    details: [
                      { label: "Allergen / Trigger", value: al.name },
                      { label: "Severity Level", value: al.severity || "Moderate" },
                      { label: "Documented Reaction / Notes", value: al.notes || "Avoid exposure" },
                      { label: "Patient ID", value: patientCode },
                    ],
                    guidance: "Always inform doctors and pharmacists about this allergy before receiving any new medication or procedure.",
                  })
                }
              >
                <Eye size={15} /> View Details
              </button>
            </div>
          ))}
      </div>

      {/* Bottom Info Notice */}
      <div
        style={{
          background: "#e6f4f7",
          border: "1px solid #cce7ee",
          borderRadius: 12,
          padding: "0.8rem 1rem",
          display: "flex",
          alignItems: "center",
          gap: "0.65rem",
          color: "#1e3a6e",
          fontSize: "0.9rem",
        }}
      >
        <Info size={18} color="#0b848c" />
        <span>Keep your records updated for better care.</span>
      </div>

      {selectedItem && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(12,36,84,0.38)",
            display: "grid",
            placeItems: "center",
            zIndex: 100,
          }}
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="vb-card"
            style={{ width: "min(540px, 94vw)", padding: "1.5rem" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0b848c", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>
              {selectedItem.type}
            </div>
            <h3 style={{ fontSize: "1.25rem", marginBottom: "0.4rem" }}>{selectedItem.title}</h3>
            {selectedItem.doctor && (
              <div style={{ fontSize: "0.86rem", color: "#526a88", marginBottom: "0.75rem" }}>
                {selectedItem.doctor} {selectedItem.date ? `• ${selectedItem.date}` : ""}
              </div>
            )}

            {Array.isArray(selectedItem.details) && selectedItem.details.length > 0 && (
              <div
                style={{
                  background: "#f8fcff",
                  border: "1px solid #dcebf5",
                  borderRadius: 12,
                  padding: "0.8rem 0.95rem",
                  marginBottom: "0.85rem",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "0.55rem 0.9rem",
                  fontSize: "0.82rem",
                }}
              >
                {selectedItem.details.map((d) => (
                  <div key={d.label}>
                    <div style={{ color: "#64748b", fontSize: "0.73rem", fontWeight: 600 }}>{d.label}</div>
                    <div style={{ color: "#0C2454", fontWeight: 700 }}>{d.value}</div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ marginBottom: "0.85rem" }}>
              <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#075b67", marginBottom: 3 }}>
                Clinical Notes &amp; Summary
              </div>
              <p style={{ color: "#274166", fontSize: "0.9rem", lineHeight: 1.55 }}>
                {selectedItem.summary}
              </p>
            </div>

            {selectedItem.guidance && (
              <div
                style={{
                  background: "#eef8fc",
                  border: "1px solid #cce7ee",
                  borderRadius: 10,
                  padding: "0.65rem 0.85rem",
                  fontSize: "0.81rem",
                  color: "#1e3a6e",
                  marginBottom: "1.1rem",
                }}
              >
                <strong>Care Guidance:</strong> {selectedItem.guidance}
              </div>
            )}
            <div style={{ display: "flex", gap: "0.65rem", justifyContent: "flex-end" }}>
              {selectedItem.rawRx && (
                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  onClick={() => {
                    const target = selectedItem.rawRx;
                    setSelectedItem(null);
                    setPdfRx(
                      buildPdfPayloadFromEhr({
                        ehrRx: target,
                        record,
                        fullPrescriptions,
                        doctors,
                      })
                    );
                  }}
                >
                  <FileText size={15} /> Show PDF
                </button>
              )}
              <button
                type="button"
                className="vb-btn-primary-rect"
                onClick={() => setSelectedItem(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <PrescriptionPdfModal prescription={pdfRx} onClose={() => setPdfRx(null)} />
    </PortalLayout>
  );
}
