import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Stethoscope,
  Mail,
  Phone,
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

export function SignupPage() {
  const navigate = useNavigate();
  const { signInUser, switchRole } = useAuth();
  const [role, setRole] = useState("patient");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [agreed, setAgreed] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!agreed) {
      setError("Please agree to the Terms & Conditions and Privacy Policy.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await api.register({ name, email, phone, password, role });
      signInUser(res.user, res.token);
      navigate(res.user.role === "doctor" ? "/doctor/consultations" : "/patient/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="vb-auth-page">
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

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "1rem",
            background: "rgba(255,255,255,0.72)",
            border: "1px solid #d5e8f3",
            borderRadius: 20,
            padding: "1rem 1.25rem",
            maxWidth: 440,
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            <DoctorAvatar id="meera" size={64} rounded="50%" />
            <div style={{ marginLeft: -14, border: "3px solid #fff", borderRadius: "50%" }}>
              <DoctorAvatar id="priya" size={56} rounded="50%" />
            </div>
          </div>
          <div>
            <div style={{ fontWeight: 700, color: "#0C2454", fontSize: "0.95rem" }}>
              50,000+ Patients &amp; Doctors
            </div>
            <div style={{ fontSize: "0.82rem", color: "#4d6787" }}>
              Instant access to EHR, Find Doctors, Telemedicine &amp; AI Triage.
            </div>
          </div>
        </div>
      </div>

      <div className="vb-auth-card" style={{ padding: "2rem 2.3rem" }}>
        <div style={{ textAlign: "center" }}>
          <h2 style={{ fontSize: "1.9rem", fontWeight: 800, marginBottom: "0.25rem" }}>
            Create Your Account
          </h2>
          <p style={{ color: "#3d5575", fontSize: "0.95rem" }}>
            Join VitaBridge for better healthcare
          </p>
        </div>

        <div className="vb-role-switch" style={{ margin: "1rem 0" }}>
          <button
            type="button"
            className={`vb-role-btn${role === "patient" ? " active" : ""}`}
            onClick={() => setRole("patient")}
          >
            <User size={17} /> Patient
          </button>
          <button
            type="button"
            className={`vb-role-btn${role === "doctor" ? " active" : ""}`}
            onClick={() => setRole("doctor")}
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
              padding: "0.55rem 0.85rem",
              fontSize: "0.84rem",
              marginBottom: "0.8rem",
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="vb-input-group">
            <User size={18} color="#4e6785" />
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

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
            <Phone size={18} color="#4e6785" />
            <input
              type="tel"
              placeholder="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="vb-input-group">
            <Lock size={18} color="#4e6785" />
            <input
              type={showPass ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPass((prev) => !prev)}
              style={{ border: "none", background: "transparent", cursor: "pointer", color: "#5b708b" }}
            >
              {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div className="vb-input-group">
            <Lock size={18} color="#4e6785" />
            <input
              type={showPass ? "text" : "password"}
              placeholder="Confirm Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              fontSize: "0.82rem",
              color: "#2b4670",
              marginBottom: "1rem",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
            />
            <span>
              I agree to the <span style={{ color: "#0b848c", textDecoration: "underline" }}>Terms &amp; Conditions</span> and{" "}
              <span style={{ color: "#0b848c", textDecoration: "underline" }}>Privacy Policy</span>
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="vb-btn-primary"
            style={{ width: "100%", padding: "0.82rem", fontSize: "1rem" }}
          >
            {loading ? "Creating Account..." : "Sign Up"} <ArrowRight size={18} />
          </button>
        </form>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", margin: "1rem 0", color: "#5b708b", fontSize: "0.85rem" }}>
          <hr style={{ flex: 1, border: "none", borderTop: "1px solid #d9e6f2" }} />
          <span>or</span>
          <hr style={{ flex: 1, border: "none", borderTop: "1px solid #d9e6f2" }} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem", marginBottom: "1rem" }}>
          <button
            type="button"
            className="vb-btn-outline"
            style={{ padding: "0.6rem 0.75rem", fontSize: "0.82rem" }}
            onClick={() => {
              switchRole(role);
              navigate(role === "doctor" ? "/doctor/consultations" : "/patient/dashboard");
            }}
          >
            <strong style={{ color: "#ea4335" }}>G</strong> Continue with Google
          </button>
          <button
            type="button"
            className="vb-btn-outline"
            style={{ padding: "0.6rem 0.75rem", fontSize: "0.82rem" }}
            onClick={() => {
              switchRole(role);
              navigate(role === "doctor" ? "/doctor/consultations" : "/patient/dashboard");
            }}
          >
            <strong style={{ color: "#00a4ef" }}>⊞</strong> Continue with Microsoft
          </button>
        </div>

        <p style={{ textAlign: "center", fontSize: "0.9rem", color: "#2b4670" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "#0b848c", fontWeight: 700 }}>
            Log In
          </Link>
        </p>
      </div>
    </div>
  );
}
