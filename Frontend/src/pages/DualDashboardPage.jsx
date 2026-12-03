import { Link, useNavigate } from "react-router-dom";
import {
  Home,
  ClipboardPlus,
  Search,
  Video,
  Sparkles,
  Lock,
  FolderOpen,
  FileText,
  Calendar,
  MapPin,
  Phone,
  MessageSquare,
  FilePlus2,
  Star,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { DoctorAvatar } from "../components/DoctorAvatar";

export function DualDashboardPage() {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: "100vh", background: "#ebf3fa", paddingBottom: "2rem" }}>
      {/* Top Bar matching Dashboard.png */}
      <header className="vb-portal-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: "1.1rem" }}>
          <Link to="/">
            <BrandLogo size={32} />
          </Link>
          <span style={{ borderLeft: "1px solid #d5e2ee", paddingLeft: "1rem", color: "#2b4670", fontSize: "0.94rem" }}>
            A Bridge between patients and doctors
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <Link to="/patient/dashboard" className="vb-btn-outline-rect">
            Open Patient Portal
          </Link>
          <Link to="/doctor/consultations" className="vb-btn-primary-rect">
            Open Doctor Portal
          </Link>
        </div>
      </header>

      <div
        style={{
          maxWidth: 1460,
          margin: "1.25rem auto 0",
          padding: "0 1.25rem",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1.25rem",
        }}
      >
        {/* LEFT: PATIENT VIEW */}
        <div>
          <div className="vb-dark-tab-header">PATIENT VIEW</div>
          <div
            className="vb-card"
            style={{
              borderRadius: "0 18px 18px 18px",
              padding: "1rem",
              display: "grid",
              gridTemplateColumns: "165px 1fr",
              gap: "1rem",
              background: "#f8fcff",
            }}
          >
            {/* Mini Patient Sidebar */}
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", borderRight: "1px solid #e4eff7", paddingRight: "0.75rem" }}>
              <div>
                <div style={{ textAlign: "center", marginBottom: "1rem" }}>
                  <BrandLogo size={26} showText={false} />
                  <div style={{ fontWeight: 800, fontSize: "0.92rem", color: "#0C2454", marginTop: 2 }}>VitaBridge</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem", fontSize: "0.82rem" }}>
                  {[
                    { to: "/patient/dashboard", label: "Dashboard", icon: Home, active: true },
                    { to: "/patient/records", label: "My Records", icon: ClipboardPlus },
                    { to: "/patient/find-doctors", label: "Find Doctors", icon: Search },
                    { to: "/patient/telemedicine", label: "Telemedicine", icon: Video },
                    { to: "/patient/ai-assistant", label: "AI Assistant", icon: Sparkles },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        className={`vb-nav-item${item.active ? " active" : ""}`}
                        style={{ padding: "0.52rem 0.65rem", fontSize: "0.82rem" }}
                      >
                        <Icon size={15} /> {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div
                style={{
                  background: "#eef6fb",
                  borderRadius: 12,
                  padding: "0.75rem",
                  textAlign: "center",
                  fontSize: "0.72rem",
                  color: "#466082",
                  marginTop: "1rem",
                }}
              >
                <Lock size={16} color="#0b848c" style={{ marginBottom: 4 }} />
                <div>Your data is end-to-end encrypted</div>
              </div>
            </div>

            {/* Patient Main Content */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.8rem" }}>
                <div>
                  <h2 style={{ fontSize: "1.25rem" }}>Hello, Siddhant!</h2>
                  <p style={{ fontSize: "0.8rem", color: "#526a88" }}>Your health, our priority.</p>
                </div>
                <DoctorAvatar id="siddhant" size={38} rounded="50%" />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1.15fr 0.95fr", gap: "0.75rem", marginBottom: "0.75rem" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  <div className="vb-card" style={{ padding: "0.75rem", borderRadius: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                      <strong style={{ fontSize: "0.82rem" }}>Electronic Health Records (EHR)</strong>
                      <span style={{ color: "#15803d", fontSize: "0.7rem", fontWeight: 700 }}>✓ Secure</span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", fontSize: "0.76rem" }}>
                      <div><Calendar size={12} color="#0b848c" /> Mar 10, 2025 · <strong>General Checkup</strong></div>
                      <div><Calendar size={12} color="#0b848c" /> Jan 22, 2025 · <strong>Viral Fever</strong></div>
                      <div><Calendar size={12} color="#0b848c" /> Nov 14, 2024 · <strong>Annual Health Check</strong></div>
                    </div>
                  </div>

                  <div className="vb-card" style={{ padding: "0.75rem", borderRadius: 12 }}>
                    <strong style={{ fontSize: "0.82rem", display: "block", marginBottom: "0.5rem" }}>Telemedicine</strong>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.4rem" }}>
                      {[
                        { label: "Video", icon: Video, bg: "#dff6f7" },
                        { label: "Audio", icon: Phone, bg: "#f2f7fc" },
                        { label: "Chat", icon: MessageSquare, bg: "#f2f7fc" },
                      ].map((m) => {
                        const Icon = m.icon;
                        return (
                          <button
                            key={m.label}
                            type="button"
                            onClick={() => navigate("/patient/telemedicine")}
                            style={{
                              border: "none",
                              background: m.bg,
                              borderRadius: 10,
                              padding: "0.55rem 0.25rem",
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: 4,
                            }}
                          >
                            <Icon size={15} color="#0b848c" /> {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="vb-card" style={{ padding: "0.75rem", borderRadius: 12, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 4, fontWeight: 700, fontSize: "0.82rem", marginBottom: "0.5rem" }}>
                      <MapPin size={14} color="#0b848c" /> Nearby Doctors
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.65rem" }}>
                      <DoctorAvatar id="meera" size={36} rounded="10px" />
                      <div style={{ fontSize: "0.75rem" }}>
                        <strong>Dr. Meera Sharma</strong>
                        <div style={{ color: "#526a88" }}>General Physician • 1.2 km</div>
                        <div><Star size={11} fill="#f59e0b" color="#f59e0b" /> 4.8</div>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="vb-btn-primary-rect"
                    style={{ width: "100%", fontSize: "0.76rem", padding: "0.5rem" }}
                    onClick={() => navigate("/patient/find-doctors")}
                  >
                    Book Appointment
                  </button>
                </div>
              </div>

              <div className="vb-card" style={{ padding: "0.75rem", borderRadius: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.45rem" }}>
                  <strong style={{ fontSize: "0.84rem", display: "flex", alignItems: "center", gap: 5 }}>
                    <Sparkles size={15} color="#0b848c" /> AI Assistant
                  </strong>
                  <button
                    type="button"
                    onClick={() => navigate("/patient/ai-assistant")}
                    style={{ border: "none", background: "transparent", color: "#0b848c", fontWeight: 700, fontSize: "0.76rem", cursor: "pointer" }}
                  >
                    Open <ArrowRight size={12} />
                  </button>
                </div>
                <p style={{ fontSize: "0.76rem", color: "#466082" }}>
                  Symptom Checker • Triage: Self-care / Tele-consult / Urgent • Smart Report Summarizer
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: DOCTOR VIEW */}
        <div>
          <div className="vb-dark-tab-header">DOCTOR VIEW</div>
          <div
            className="vb-card"
            style={{
              borderRadius: "0 18px 18px 18px",
              padding: "1rem",
              display: "grid",
              gridTemplateColumns: "165px 1fr",
              gap: "1rem",
              background: "#f8fcff",
            }}
          >
            {/* Mini Doctor Sidebar */}
            <div style={{ borderRight: "1px solid #e4eff7", paddingRight: "0.75rem" }}>
              <div style={{ textAlign: "center", marginBottom: "1rem" }}>
                <BrandLogo size={26} showText={false} />
                <div style={{ fontWeight: 800, fontSize: "0.92rem", color: "#0C2454", marginTop: 2 }}>VitaBridge</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                {[
                  { to: "/doctor/consultations", label: "Consultations", icon: Video, active: true },
                  { to: "/doctor/patient-records", label: "Patient Records", icon: FolderOpen },
                  { to: "/doctor/e-prescriptions", label: "E-Prescriptions", icon: FileText },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`vb-nav-item${item.active ? " active" : ""}`}
                      style={{ padding: "0.52rem 0.65rem", fontSize: "0.82rem" }}
                    >
                      <Icon size={15} /> {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Doctor Main Content */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.8rem" }}>
                <div>
                  <h2 style={{ fontSize: "1.25rem" }}>Dr. Meera Sharma</h2>
                  <p style={{ fontSize: "0.8rem", color: "#526a88" }}>Consultation in Progress</p>
                </div>
                <span className="vb-security-pill-compact" style={{ fontSize: "0.74rem", padding: "0.28rem 0.65rem" }}>
                  ● Online
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1.25fr 0.95fr", gap: "0.75rem", marginBottom: "0.75rem" }}>
                <div
                  style={{
                    borderRadius: 12,
                    overflow: "hidden",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    height: 155,
                    border: "1px solid #d5e3ef",
                  }}
                >
                  <img src="/images/patient-siddhant.jpg" alt="Patient" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center" }} />
                  <img src="/images/doctor-meera.jpg" alt="Doctor" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top center" }} />
                </div>

                <div className="vb-card" style={{ padding: "0.75rem", borderRadius: 12 }}>
                  <strong style={{ fontSize: "0.82rem", display: "block", marginBottom: "0.45rem" }}>Patient EHR</strong>
                  <div style={{ fontSize: "0.75rem", color: "#3d5575", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                    <div>• General Checkup – Mar 10</div>
                    <div>• Viral Fever – Jan 22</div>
                    <div>• Annual Check – Nov 14</div>
                  </div>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1.25fr 0.95fr", gap: "0.75rem" }}>
                <div className="vb-card" style={{ padding: "0.75rem", borderRadius: 12, fontSize: "0.78rem" }}>
                  <strong style={{ display: "block", marginBottom: "0.45rem" }}>Live Chat</strong>
                  <div style={{ background: "#f1f6fb", padding: "0.45rem 0.6rem", borderRadius: 8, marginBottom: "0.4rem" }}>
                    I have been feeling recurring headaches for the past week.
                  </div>
                  <div style={{ background: "#dff6f7", padding: "0.45rem 0.6rem", borderRadius: 8 }}>
                    Understood. Let me check your reports.
                  </div>
                </div>

                <div className="vb-card" style={{ padding: "0.75rem", borderRadius: 12, textAlign: "center", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    <FilePlus2 size={24} color="#0b848c" style={{ marginBottom: 4 }} />
                    <div style={{ fontWeight: 700, fontSize: "0.82rem" }}>Generate e-Prescription</div>
                  </div>
                  <button
                    type="button"
                    className="vb-btn-primary-rect"
                    style={{ width: "100%", fontSize: "0.74rem", padding: "0.48rem" }}
                    onClick={() => navigate("/doctor/e-prescriptions")}
                  >
                    <CheckCircle2 size={13} /> Open Tool
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
