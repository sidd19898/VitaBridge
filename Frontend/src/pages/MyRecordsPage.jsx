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
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { buildPdfPayloadFromEhr } from "../utils/prescriptionPdfHelper";

export function MyRecordsPage() {
  const { user } = useAuth();
  const patientCode = user?.patientCode || "P00128";
  const [record, setRecord] = useState(null);
  const [fullPrescriptions, setFullPrescriptions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [activeTab, setActiveTab] = useState("history");
  const [selectedItem, setSelectedItem] = useState(null);
  const [pdfRx, setPdfRx] = useState(null);

  useEffect(() => {
    api.getRecordByCode(patientCode).then((res) => setRecord(res.data)).catch(() => {});
    api.getPrescriptions("", "", patientCode).then((res) => setFullPrescriptions(res.data || [])).catch(() => {});
    api.getDoctors().then((res) => setDoctors(res.data || [])).catch(() => {});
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
        {activeTab === "history" && history.length === 0 && (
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
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                  <div
                    style={{
                      width: 54,
                      height: 54,
                      borderRadius: "50%",
                      background: bgs[idx % bgs.length],
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={25} color={colors[idx % colors.length]} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: "1.08rem", marginBottom: "0.2rem" }}>{entry.title}</h3>
                    <div style={{ fontSize: "0.86rem", color: "#526a88", marginBottom: "0.25rem" }}>
                      {entry.doctor} • {entry.date}
                    </div>
                    <p style={{ fontSize: "0.9rem", color: "#274166" }}>{entry.summary}</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  onClick={() => setSelectedItem({ type: "Medical History", ...entry })}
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
              <div>
                <h3 style={{ fontSize: "1.05rem" }}>{rx.medicine}</h3>
                <div style={{ fontSize: "0.86rem", color: "#526a88" }}>
                  {rx.frequency} • Duration: {rx.duration} • {rx.doctor} ({rx.date})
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
                      summary: `Dosage: ${rx.dosage}, ${rx.frequency} for ${rx.duration}`,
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
            No recorded allergies yet.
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
              }}
            >
              <div>
                <h3 style={{ fontSize: "1.05rem" }}>{al.name}</h3>
                <div style={{ fontSize: "0.86rem", color: "#c2410c", fontWeight: 600 }}>
                  Severity: {al.severity}
                </div>
                <p style={{ fontSize: "0.9rem", color: "#274166", marginTop: 4 }}>{al.notes}</p>
              </div>
              <button
                type="button"
                className="vb-btn-outline-rect"
                onClick={() =>
                  setSelectedItem({
                    type: "Allergy Record",
                    title: al.name,
                    summary: `${al.severity} severity — ${al.notes}`,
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
            style={{ width: "min(460px, 92vw)", padding: "1.5rem" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0b848c", marginBottom: 4 }}>
              {selectedItem.type}
            </div>
            <h3 style={{ marginBottom: "0.45rem" }}>{selectedItem.title}</h3>
            {selectedItem.doctor && (
              <div style={{ fontSize: "0.88rem", color: "#526a88", marginBottom: "0.65rem" }}>
                {selectedItem.doctor} {selectedItem.date ? `• ${selectedItem.date}` : ""}
              </div>
            )}
            <p style={{ color: "#274166", fontSize: "0.94rem", lineHeight: 1.55, marginBottom: "1.2rem" }}>
              {selectedItem.summary}
            </p>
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
