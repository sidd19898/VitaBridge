import { Link, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  ArrowRight,
  Play,
  ShieldCheck,
  Headphones,
  BarChart3,
  HeartPulse,
  Heart,
  Droplets,
  Thermometer,
  Footprints,
  FileText,
  Bot,
  Calendar,
} from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { DoctorAvatar } from "../components/DoctorAvatar";

export function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="vb-landing">
      {/* Top Navbar */}
      <nav className="vb-landing-nav">
        <Link to="/">
          <BrandLogo size={36} />
        </Link>

        <div className="vb-landing-links">
          <a href="#home" className="active">Home</a>
          <a href="#features">Features</a>
          <a href="#how-it-works">How It Works</a>
          <Link to="/patient/dashboard">For Patients</Link>
          <Link to="/doctor/consultations">For Doctors</Link>
          <Link to="/overview">About</Link>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <Link to="/login" className="vb-btn-outline">
            Login
          </Link>
          <Link to="/signup" className="vb-btn-primary">
            Get Started <ArrowRight size={16} />
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section id="home" className="vb-landing-hero">
        <div>
          <div className="vb-hero-badge">
            <CheckCircle2 size={16} color="#10b981" />
            <span>Smart Healthcare. Better Tomorrow.</span>
          </div>

          <h1 className="vb-hero-title">
            Bridging the Gap Between{" "}
            <span className="teal">Patients</span> and{" "}
            <span className="teal">Doctors</span>
          </h1>

          <p className="vb-hero-subtitle">
            VitaBridge is your trusted healthcare companion, bringing you closer to
            quality care — anytime, anywhere.
          </p>

          <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap", marginBottom: "2rem" }}>
            <button
              type="button"
              className="vb-btn-primary"
              onClick={() => navigate("/patient/dashboard")}
            >
              Get Started Free <ArrowRight size={17} />
            </button>
            <button
              type="button"
              className="vb-btn-outline"
              onClick={() => navigate("/overview")}
            >
              <Play size={16} /> Watch Demo
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
            <div style={{ display: "flex" }}>
              {["meera", "priya", "rajesh", "siddhant"].map((id, idx) => (
                <div key={id} style={{ marginLeft: idx === 0 ? 0 : -10, border: "2px solid #fff", borderRadius: "50%" }}>
                  <DoctorAvatar id={id} size={36} rounded="50%" />
                </div>
              ))}
            </div>
            <span style={{ color: "#274166", fontWeight: 600, fontSize: "0.94rem" }}>
              Trusted by 50,000+ Patients &amp; Doctors
            </span>
          </div>
        </div>

        {/* Hero Right Embedded Dashboard Preview */}
        <div className="vb-hero-preview-wrap">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingBottom: "0.7rem",
              borderBottom: "1px solid #e7eff7",
              marginBottom: "0.75rem",
              fontSize: "0.74rem",
              color: "#3d5575",
            }}
          >
            <BrandLogo size={20} />
            <div style={{ display: "flex", gap: "0.85rem", fontWeight: 600 }}>
              <span style={{ color: "#0b848c" }}>Home</span>
              <span>My Records</span>
              <span>Appointments</span>
              <span>Telemedicine</span>
              <span>AI Assistant</span>
            </div>
            <DoctorAvatar id="siddhant" size={24} rounded="50%" />
          </div>

          <div
            style={{
              display: "inline-block",
              background: "#075b67",
              color: "#fff",
              fontSize: "0.7rem",
              fontWeight: 700,
              padding: "0.22rem 0.65rem",
              borderRadius: "6px 6px 0 0",
            }}
          >
            Patient View
          </div>

          <div
            style={{
              background: "linear-gradient(90deg, #e2f5f7 0%, #eff8fc 100%)",
              borderRadius: "0 12px 12px 12px",
              padding: "0.8rem 1rem",
              display: "flex",
              alignItems: "center",
              gap: "0.85rem",
              marginBottom: "0.85rem",
            }}
          >
            <BrandLogo size={28} showText={false} />
            <div>
              <div style={{ fontWeight: 700, fontSize: "1rem", color: "#0C2454" }}>
                Hello, Siddhant!
              </div>
              <div style={{ fontSize: "0.76rem", color: "#4a6482" }}>
                Take care. You&apos;re doing great!
              </div>
            </div>
          </div>

          <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0C2454", marginBottom: "0.5rem" }}>
            Your Health Overview
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.55rem", marginBottom: "0.85rem" }}>
            {[
              { icon: Heart, color: "#ef4444", val: "72 bpm", label: "Heart Rate", bg: "#fef2f2" },
              { icon: Droplets, color: "#0284c7", val: "98%", label: "SpO₂", bg: "#eff6ff" },
              { icon: Thermometer, color: "#10b981", val: "36.6°C", label: "Temperature", bg: "#ecfdf5" },
              { icon: Footprints, color: "#0b848c", val: "5,240", label: "Steps", bg: "#ecfeff" },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  style={{
                    background: stat.bg,
                    borderRadius: 12,
                    padding: "0.6rem 0.45rem",
                    textAlign: "center",
                    border: "1px solid #e6f0f7",
                  }}
                >
                  <Icon size={16} color={stat.color} style={{ marginBottom: 4 }} />
                  <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "#0C2454" }}>{stat.val}</div>
                  <div style={{ fontSize: "0.68rem", color: "#526a88" }}>{stat.label}</div>
                </div>
              );
            })}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem" }}>
            <div className="vb-card" style={{ padding: "0.75rem", borderRadius: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.76rem", fontWeight: 700, marginBottom: "0.55rem" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Calendar size={13} color="#0b848c" /> Upcoming Appointment
                </span>
                <span style={{ color: "#0b848c" }}>View All →</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <DoctorAvatar id="meera" size={44} rounded="10px" />
                <div>
                  <div style={{ fontSize: "0.72rem", color: "#4e6785" }}>Mar 10, 2025 • 10:00 AM</div>
                  <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#0C2454" }}>General Checkup</div>
                  <div style={{ fontSize: "0.72rem", color: "#4e6785" }}>Dr. Meera Sharma</div>
                </div>
              </div>
            </div>

            <div className="vb-card" style={{ padding: "0.75rem", borderRadius: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.76rem", fontWeight: 700, marginBottom: "0.55rem" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <FileText size={13} color="#0b848c" /> Recent Reports
                </span>
                <span style={{ color: "#0b848c" }}>View All →</span>
              </div>
              <div style={{ fontSize: "0.75rem", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                <div style={{ background: "#f4f9fd", padding: "0.35rem 0.55rem", borderRadius: 8 }}>
                  <strong>Blood Test Report</strong> · Mar 05, 2025
                </div>
                <div style={{ background: "#f4f9fd", padding: "0.35rem 0.55rem", borderRadius: 8 }}>
                  <strong>ECG Report</strong> · Feb 28, 2025
                </div>
              </div>
            </div>

            <div
              style={{
                background: "#f2fafb",
                border: "1px solid #dcedf5",
                borderRadius: 12,
                padding: "0.7rem",
                fontSize: "0.74rem",
              }}
            >
              <strong style={{ color: "#0C2454" }}>Health Tip</strong>
              <p style={{ color: "#496484", marginTop: 4 }}>
                Drink plenty of water for better heart health.
              </p>
            </div>

            <div
              style={{
                background: "linear-gradient(90deg, #e7f8f6 0%, #dcf2f7 100%)",
                border: "1px solid #cceae7",
                borderRadius: 12,
                padding: "0.7rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: "0.74rem",
              }}
            >
              <div>
                <strong style={{ color: "#0C2454" }}>Need Help?</strong>
                <p style={{ color: "#496484", marginTop: 2 }}>Chat with our AI Assistant</p>
              </div>
              <button
                type="button"
                className="vb-btn-primary"
                style={{ padding: "0.35rem 0.65rem", fontSize: "0.72rem" }}
                onClick={() => navigate("/patient/ai-assistant")}
              >
                <Bot size={13} /> Chat Now
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose VitaBridge Section */}
      <section id="features" className="vb-why-section">
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <span
            style={{
              display: "inline-block",
              background: "#e7f4fa",
              color: "#0b848c",
              fontWeight: 700,
              fontSize: "0.84rem",
              padding: "0.38rem 1rem",
              borderRadius: "9999px",
              marginBottom: "0.65rem",
            }}
          >
            Why Choose VitaBridge?
          </span>
          <h2 style={{ fontSize: "1.95rem", fontWeight: 800 }}>
            Your Complete <span style={{ color: "#0b848c" }}>Healthcare</span> Solution
          </h2>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "1.5rem",
            marginBottom: "2.25rem",
          }}
        >
          {[
            {
              icon: ShieldCheck,
              bg: "#e3f8f4",
              color: "#0ea5a4",
              title: "Trusted & Secure",
              desc: "Your health data is always safe with us.",
            },
            {
              icon: Headphones,
              bg: "#e5f0ff",
              color: "#2563eb",
              title: "24/7 Support",
              desc: "Get help anytime, anywhere.",
            },
            {
              icon: BarChart3,
              bg: "#e5f2ff",
              color: "#0284c7",
              title: "Smart Health Insights",
              desc: "Track your health with AI-powered insights.",
            },
            {
              icon: HeartPulse,
              bg: "#e3f7f5",
              color: "#0b848c",
              title: "Seamless Care",
              desc: "Connect with doctors effortlessly.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} style={{ textAlign: "center", padding: "0.75rem" }}>
                <div
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: 16,
                    background: item.bg,
                    display: "grid",
                    placeItems: "center",
                    margin: "0 auto 0.85rem",
                  }}
                >
                  <Icon size={28} color={item.color} />
                </div>
                <h3 style={{ fontSize: "1.05rem", marginBottom: "0.35rem" }}>{item.title}</h3>
                <p style={{ fontSize: "0.86rem", color: "#556d8c" }}>{item.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA Banner */}
        <div
          id="how-it-works"
          style={{
            background: "linear-gradient(90deg, #eff6fb 0%, #dff5f7 100%)",
            borderRadius: 22,
            padding: "1.5rem 2rem",
            display: "grid",
            gridTemplateColumns: "auto 1.2fr 1fr",
            gap: "2rem",
            alignItems: "center",
          }}
        >
          <DoctorAvatar id="meera" size={112} rounded="18px" />

          <div>
            <h3 style={{ fontSize: "1.45rem", fontWeight: 800, marginBottom: "0.45rem" }}>
              Better Care. Healthier You.
            </h3>
            <p style={{ color: "#3d5575", fontSize: "0.93rem", marginBottom: "1rem", maxWidth: 360 }}>
              Join VitaBridge today and experience a smarter, easier way to manage your health.
            </p>
            <Link to="/signup" className="vb-btn-primary">
              Get Started Free <ArrowRight size={16} />
            </Link>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
            {[
              "Consult Top Doctors",
              "Track Your Health",
              "Access Medical Records",
              "Get Personalized Advice",
            ].map((point) => (
              <div key={point} style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontWeight: 600, fontSize: "0.92rem", color: "#0C2454" }}>
                <CheckCircle2 size={18} color="#10b981" />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
