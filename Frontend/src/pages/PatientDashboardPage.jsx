import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Calendar,
  MapPin,
  Video,
  Phone,
  MessageSquare,
  Sparkles,
  FileText,
  Star,
  CheckCircle2,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { DoctorAvatar } from "../components/DoctorAvatar";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

export function PatientDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [record, setRecord] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [ehrTab, setEhrTab] = useState("history");
  const [symptoms, setSymptoms] = useState("");
  const [triage, setTriage] = useState({
    level: "Self-care",
    routeTo: "General Physician",
    summary:
      "Your lab report shows slightly elevated cholesterol levels. Consider a healthier diet and consult a doctor.",
  });
  const [checking, setChecking] = useState(false);
  const [bookedToast, setBookedToast] = useState("");

  useEffect(() => {
    api.getRecordByCode("P00128").then((res) => setRecord(res.data)).catch(() => {});
    api.getDoctors().then((res) => setDoctors(res.data || [])).catch(() => {});
  }, []);

  async function handleCheckSymptoms() {
    if (!symptoms.trim()) return;
    setChecking(true);
    try {
      const res = await api.aiChat({ message: symptoms, mode: "triage" });
      setTriage({
        level: res.reply.triage,
        routeTo: res.reply.routeTo,
        summary: res.reply.closing,
      });
    } finally {
      setChecking(false);
    }
  }

  async function handleQuickBook() {
    const doc = doctors[0];
    await api.createAppointment({
      patientName: user?.name || "Siddhant Angane",
      doctorName: doc?.name || "Dr. Meera Sharma",
      doctorSpecialty: doc?.specialty || "General Physician",
      dateLabel: "Mar 14, 2025",
      timeSlot: "10:30 AM – 11:00 AM",
      mode: "Video Consultation",
    });
    setBookedToast("Appointment requested with Dr. Meera Sharma!");
    setTimeout(() => setBookedToast(""), 3500);
  }

  const firstName = (user?.name || "Siddhant").split(" ")[0];
  const featuredDoc = doctors[0] || {
    name: "Dr. Meera Sharma",
    specialty: "General Physician",
    distanceKm: 1.2,
    rating: 4.8,
  };

  return (
    <PortalLayout mode="patient">
      {/* Header Row */}
      <div className="vb-page-header" style={{ alignItems: "center" }}>
        <div>
          <h1 className="vb-page-title">Hello, {firstName}!</h1>
          <p className="vb-page-subtitle">Your health, our priority.</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div className="vb-security-pill-compact">
            <ShieldCheck size={16} /> End-to-end encrypted
          </div>
          <DoctorAvatar id="siddhant" size={44} rounded="50%" />
        </div>
      </div>

      {bookedToast && (
        <div
          style={{
            background: "#dcfce7",
            border: "1px solid #86efac",
            color: "#166534",
            padding: "0.7rem 1rem",
            borderRadius: 12,
            marginBottom: "1rem",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <CheckCircle2 size={18} /> {bookedToast}
        </div>
      )}

      {/* Top Two-Column Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.25fr 1fr",
          gap: "1.15rem",
          marginBottom: "1.15rem",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "1.15rem" }}>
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

            <div className="vb-tabs">
              {[
                { key: "history", label: "Medical History" },
                { key: "prescriptions", label: "Prescriptions" },
                { key: "labs", label: "Lab Reports" },
                { key: "allergies", label: "Allergies" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  className={`vb-tab${ehrTab === t.key ? " active" : ""}`}
                  style={{ padding: "0.45rem 0.7rem", fontSize: "0.82rem" }}
                  onClick={() => setEhrTab(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.7rem" }}>
              {ehrTab === "history" &&
                (record?.medicalHistory || [
                  { date: "Mar 10, 2025", title: "General Checkup" },
                  { date: "Jan 22, 2025", title: "Fever & Cough" },
                  { date: "Nov 14, 2024", title: "Blood Pressure Review" },
                ]).map((item, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                      padding: "0.55rem 0.75rem",
                      background: "#f7fbfe",
                      borderRadius: 10,
                      border: "1px solid #e6f0f8",
                      fontSize: "0.88rem",
                    }}
                  >
                    <Calendar size={16} color="#0b848c" />
                    <span style={{ color: "#4e6785", minWidth: 92 }}>{item.date}</span>
                    <strong style={{ color: "#0C2454" }}>{item.title}</strong>
                  </div>
                ))}

              {ehrTab === "prescriptions" &&
                (record?.prescriptions || []).slice(0, 3).map((rx, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "0.55rem 0.75rem",
                      background: "#f7fbfe",
                      borderRadius: 10,
                      fontSize: "0.86rem",
                    }}
                  >
                    <strong>{rx.medicine}</strong>
                    <span style={{ color: "#4e6785" }}>{rx.frequency}</span>
                  </div>
                ))}

              {ehrTab === "labs" &&
                (record?.labReports || []).map((lab, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "0.55rem 0.75rem",
                      background: "#f7fbfe",
                      borderRadius: 10,
                      fontSize: "0.86rem",
                    }}
                  >
                    <strong>{lab.title}</strong>
                    <span style={{ color: "#0b848c" }}>{lab.status}</span>
                  </div>
                ))}

              {ehrTab === "allergies" &&
                (record?.allergies || []).map((al, i) => (
                  <div
                    key={i}
                    style={{
                      padding: "0.55rem 0.75rem",
                      background: "#fff7ed",
                      borderRadius: 10,
                      fontSize: "0.86rem",
                      color: "#9a3412",
                    }}
                  >
                    <strong>{al.name}</strong> — {al.notes}
                  </div>
                ))}
            </div>
          </div>

          {/* Telemedicine Quick Card */}
          <div className="vb-card" style={{ padding: "1.2rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.9rem" }}>
              <Video size={20} color="#0b848c" />
              <h3 style={{ fontSize: "1.08rem" }}>Telemedicine</h3>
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
                    onClick={() => navigate("/patient/telemedicine")}
                    style={{
                      border: m.active ? "1.5px solid #99dfe3" : "1px solid #e1edf5",
                      background: m.active ? "#dff6f7" : "#f4f8fc",
                      borderRadius: 14,
                      padding: "0.95rem 0.5rem",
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

        {/* Nearby Doctors Card */}
        <div className="vb-card" style={{ padding: "1.2rem", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", marginBottom: "0.75rem" }}>
              <MapPin size={19} color="#0b848c" />
              <h3 style={{ fontSize: "1.08rem" }}>Nearby Doctors</h3>
            </div>

            {/* Stylized Mini Map */}
            <div
              onClick={() => navigate("/patient/find-doctors")}
              style={{
                height: 150,
                borderRadius: 14,
                background: "linear-gradient(135deg, #dcedf8 0%, #e7f5f1 60%, #dceef7 100%)",
                border: "1px solid #d4e6f2",
                position: "relative",
                overflow: "hidden",
                marginBottom: "0.85rem",
                cursor: "pointer",
              }}
            >
              <svg width="100%" height="100%" viewBox="0 0 320 150" style={{ opacity: 0.55 }}>
                <path d="M0 45 L320 95 M60 0 L130 150 M220 0 L185 150 M0 115 L320 40" stroke="#ffffff" strokeWidth="6" />
                <path d="M0 80 L320 80 M155 0 L155 150" stroke="#ffffff" strokeWidth="3.5" />
              </svg>
              {[
                { x: "22%", y: "34%" },
                { x: "52%", y: "52%", pulse: true },
                { x: "78%", y: "36%" },
                { x: "38%", y: "74%" },
              ].map((p, idx) => (
                <div
                  key={idx}
                  style={{
                    position: "absolute",
                    left: p.x,
                    top: p.y,
                    transform: "translate(-50%, -50%)",
                    width: p.pulse ? 26 : 22,
                    height: p.pulse ? 26 : 22,
                    borderRadius: "50%",
                    background: p.pulse ? "#2563eb" : "#0b848c",
                    border: "3px solid #ffffff",
                    boxShadow: "0 3px 10px rgba(12,36,84,0.22)",
                  }}
                />
              ))}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.9rem" }}>
              {["Specialty", "Fees", "Availability", "Clinic/Hospital", "Languages", "Insurance"].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => navigate("/patient/find-doctors")}
                  style={{
                    background: "#f2f7fc",
                    border: "1px solid #dce8f2",
                    borderRadius: 8,
                    padding: "0.28rem 0.55rem",
                    fontSize: "0.74rem",
                    color: "#2b4670",
                    cursor: "pointer",
                  }}
                >
                  {tag} ▾
                </button>
              ))}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.65rem",
                borderRadius: 12,
                background: "#f8fcff",
                border: "1px solid #e4eff7",
                marginBottom: "0.85rem",
              }}
            >
              <DoctorAvatar id="meera" size={48} rounded="12px" />
              <div>
                <div style={{ fontWeight: 700, color: "#0C2454", fontSize: "0.95rem" }}>
                  {featuredDoc.name}
                </div>
                <div style={{ fontSize: "0.8rem", color: "#526a88" }}>
                  {featuredDoc.specialty} • {featuredDoc.distanceKm} km
                </div>
                <div style={{ fontSize: "0.8rem", color: "#0C2454", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
                  <Star size={13} fill="#f59e0b" color="#f59e0b" /> {featuredDoc.rating}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="vb-btn-primary-rect"
            style={{ width: "100%", padding: "0.75rem" }}
            onClick={handleQuickBook}
          >
            Book Appointment
          </button>
        </div>
      </div>

      {/* AI Assistant Section */}
      <div className="vb-card" style={{ padding: "1.2rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.9rem" }}>
          <Sparkles size={20} color="#0b848c" />
          <h3 style={{ fontSize: "1.08rem" }}>AI Assistant</h3>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 0.9fr 1fr", gap: "1rem", alignItems: "stretch" }}>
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
            <button
              type="button"
              className="vb-btn-primary-rect"
              style={{ width: "100%" }}
              onClick={handleCheckSymptoms}
              disabled={checking}
            >
              {checking ? "Checking..." : "Check Symptoms"}
            </button>
          </div>

          <div
            style={{
              borderLeft: "1px solid #e6eff7",
              borderRight: "1px solid #e6eff7",
              padding: "0 1rem",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: "0.9rem", marginBottom: "0.65rem" }}>
                Triage Result:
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
                  <strong>Urgent in-person visit</strong>
                </div>
              </div>
            </div>
            <div style={{ fontSize: "0.82rem", color: "#3d5575", marginTop: "0.75rem" }}>
              Route to: <strong>{triage.routeTo}</strong>
            </div>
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
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, fontSize: "0.9rem", marginBottom: "0.5rem" }}>
                <FileText size={16} color="#0b848c" />
                <span>Smart Report Summarizer</span>
              </div>
              <p style={{ fontSize: "0.84rem", color: "#364f70", lineHeight: 1.5 }}>
                {triage.summary}
              </p>
            </div>
            <button
              type="button"
              className="vb-btn-outline-rect"
              style={{ alignSelf: "flex-end", marginTop: "0.5rem", fontSize: "0.78rem" }}
              onClick={() => navigate("/patient/ai-assistant")}
            >
              Open Full Assistant →
            </button>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
