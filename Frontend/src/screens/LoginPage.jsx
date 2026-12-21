"use client";

// Technology: Next.js App Router, React & JWT Authentication API
import { useState } from "react";
import { Link, useNavigate } from "../utils/appNavigation";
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
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

// React UI component (LoginPage) rendering part of LoginPage.
export function LoginPage() {
  const navigate = useNavigate();
  const { signInUser } = useAuth();
  const [role, setRole] = useState("patient");
  const [identifier, setIdentifier] = useState("siddhant@vitabridge.in");
  const [password, setPassword] = useState("vitabridge123");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Switches login/signup role tab and updates default credentials or fields.
  function handleRoleSelect(nextRole) {
    setRole(nextRole);
    setError("");
    if (nextRole === "doctor") {
      setIdentifier("meera@vitabridge.in");
    } else {
      setIdentifier("siddhant@vitabridge.in");
    }
  }

  // Handles form submission, validates inputs, and sends data to the backend API.
  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api.login({ identifier, password, role });
      signInUser(res.user, res.token);
      navigate(res.user.roles?.includes("doctor") ? "/doctor/consultations" : "/patient/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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
              type="text"
              placeholder="Email Address or Username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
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

        <p style={{ textAlign: "center", fontSize: "0.92rem", color: "#2b4670", marginTop: "1.35rem" }}>
          Don&apos;t have an account?{" "}
          <Link to="/signup" style={{ color: "#0b848c", fontWeight: 700 }}>
            Sign Up
          </Link>
        </p>
      </div>
    </div>
  );
}
