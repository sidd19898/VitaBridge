import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Stethoscope,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Clock,
  BarChart3,
  HeartHandshake,
} from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { DoctorAvatar } from "../components/DoctorAvatar";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const navigate = useNavigate();
  const { signInUser, switchRole } = useAuth();
  const [role, setRole] = useState("patient");
  const [email, setEmail] = useState("siddhant@vitabridge.in");
  const [password, setPassword] = useState("vitabridge123");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleRoleSelect(nextRole) {
    setRole(nextRole);
    setError("");
    if (nextRole === "doctor") {
      setEmail("meera@vitabridge.in");
    } else {
      setEmail("siddhant@vitabridge.in");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api.login({ email, password, role });
      signInUser(res.user, res.token);
      navigate(res.user.role === "doctor" ? "/doctor/consultations" : "/patient/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleQuickDemo(provider) {
    switchRole(role);
    navigate(role === "doctor" ? "/doctor/consultations" : "/patient/dashboard", {
      state: { provider },
    });
  }

  return (
    <div className="vb-auth-page">
      {/* Left Marketing & Trust Column */}
      <div style={{ maxWidth: 520 }}>
        <Link to="/" style={{ display: "inline-block", marginBottom: "2.25rem" }}>
          <BrandLogo size={42} />
        </Link>

        <h1 className="vb-hero-title" style={{ fontSize: "clamp(2.2rem, 3.6vw, 3.1rem)" }}>
          Bridging the Gap Between{" "}
          <span className="teal">Patients</span> and{" "}
          <span className="teal">Doctors</span>
        </h1>

        <p style={{ color: "#334d70", fontSize: "1.1rem", lineHeight: 1.55, marginBottom: "1.75rem" }}>
          Smart, secure and seamless healthcare for a healthier tomorrow.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.75rem", marginBottom: "2rem" }}>
          {[
            { icon: ShieldCheck, label: "Trusted & Secure" },
            { icon: Clock, label: "24/7 Support" },
            { icon: BarChart3, label: "Smart Health Insights" },
            { icon: HeartHandshake, label: "Better Care" },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <div key={b.label} style={{ textAlign: "center" }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: "50%",
                    background: "#dcf4f6",
                    display: "grid",
                    placeItems: "center",
                    margin: "0 auto 0.5rem",
                    border: "1px solid #bae8ed",
                  }}
                >
                  <Icon size={22} color="#0b848c" />
                </div>
                <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "#0C2454", lineHeight: 1.25 }}>
                  {b.label}
                </div>
              </div>
            );
          })}
        </div>

        {/* Doctor & Patient visual card */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "1rem",
            background: "rgba(255,255,255,0.72)",
            backdropFilter: "blur(8px)",
            border: "1px solid #d5e8f3",
            borderRadius: 20,
            padding: "1rem 1.25rem",
            maxWidth: 440,
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            <DoctorAvatar id="meera" size={64} rounded="50%" />
            <div style={{ marginLeft: -14, border: "3px solid #fff", borderRadius: "50%" }}>
              <DoctorAvatar id="siddhant" size={56} rounded="50%" />
            </div>
          </div>
          <div>
            <div style={{ fontWeight: 700, color: "#0C2454", fontSize: "0.95rem" }}>
              End-to-End Encrypted Care
            </div>
            <div style={{ fontSize: "0.82rem", color: "#4d6787" }}>
              Demo login prefilled for {role === "doctor" ? "Dr. Meera Sharma" : "Siddhant Angane"}.
            </div>
          </div>
        </div>
      </div>

      {/* Right Login Form Card */}
      <div className="vb-auth-card">
        <div style={{ textAlign: "center" }}>
          <h2 style={{ fontSize: "2rem", fontWeight: 800, marginBottom: "0.3rem" }}>Welcome Back!</h2>
          <p style={{ color: "#3d5575", fontSize: "0.98rem" }}>Sign in to continue to VitaBridge</p>
        </div>

        <div className="vb-role-switch">
          <button
            type="button"
            className={`vb-role-btn${role === "patient" ? " active" : ""}`}
            onClick={() => handleRoleSelect("patient")}
          >
            <User size={17} /> Patient
          </button>
          <button
            type="button"
            className={`vb-role-btn${role === "doctor" ? " active" : ""}`}
            onClick={() => handleRoleSelect("doctor")}
          >
            <Stethoscope size={17} /> Doctor
          </button>
        </div>

        {error && (
          <div
            style={{
              background: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#991b1b",
              borderRadius: 10,
              padding: "0.6rem 0.85rem",
              fontSize: "0.85rem",
              marginBottom: "0.9rem",
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="vb-input-group">
            <Mail size={18} color="#4e6785" />
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="vb-input-group">
            <Lock size={18} color="#4e6785" />
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              style={{ border: "none", background: "transparent", cursor: "pointer", color: "#5b708b" }}
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", fontSize: "0.88rem" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "0.45rem", cursor: "pointer", color: "#1e3a6e" }}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              Remember Me
            </label>
            <span style={{ color: "#0b848c", fontWeight: 600, cursor: "pointer" }}>
              Forgot Password?
            </span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="vb-btn-primary"
            style={{ width: "100%", padding: "0.85rem", fontSize: "1.02rem" }}
          >
            {loading ? "Signing In..." : "Login"} <ArrowRight size={18} />
          </button>
        </form>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", margin: "1.2rem 0", color: "#5b708b", fontSize: "0.88rem" }}>
          <hr style={{ flex: 1, border: "none", borderTop: "1px solid #d9e6f2" }} />
          <span>or</span>
          <hr style={{ flex: 1, border: "none", borderTop: "1px solid #d9e6f2" }} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", marginBottom: "1.3rem" }}>
          <button
            type="button"
            className="vb-btn-outline"
            style={{ width: "100%", justifyContent: "center" }}
            onClick={() => handleQuickDemo("Google")}
          >
            <strong style={{ color: "#ea4335" }}>G</strong> Continue with Google
          </button>
          <button
            type="button"
            className="vb-btn-outline"
            style={{ width: "100%", justifyContent: "center" }}
            onClick={() => handleQuickDemo("Microsoft")}
          >
            <strong style={{ color: "#00a4ef" }}>⊞</strong> Continue with Microsoft
          </button>
        </div>

        <p style={{ textAlign: "center", fontSize: "0.92rem", color: "#2b4670" }}>
          Don&apos;t have an account?{" "}
          <Link to="/signup" style={{ color: "#0b848c", fontWeight: 700 }}>
            Sign Up
          </Link>
        </p>
      </div>
    </div>
  );
}
