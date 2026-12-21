"use client";

// Technology: Next.js App Router, React, Framer Motion & Role-Based Portal Guard
import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "../utils/appNavigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  FileText,
  FolderOpen,
  HeartPulse,
  Lock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  User,
  Video,
} from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { useAuth } from "../context/AuthContext";
import { getAuthToken } from "../utils/sessionStore";

const PATIENT_CAPABILITIES = [
  {
    icon: MapPin,
    title: "Find Doctors & Track Clinic Distance",
    desc: "Browse verified doctors, view clinic locations on OpenStreetMap, check nearby clinics, and calculate exact travel distance.",
  },
  {
    icon: Calendar,
    title: "Video, Chat & Physical Consultations",
    desc: "Book future dates via a full calendar, pay securely online, receive a live queue & appointment number, and reschedule for free.",
  },
  {
    icon: Sparkles,
    title: "AI Doctor & Lab Report Summarizer",
    desc: "Get detailed AI triage guidance, preventive precautions, smart lab report summaries, and best-doctor matching by qualification & reviews.",
  },
  {
    icon: FileText,
    title: "Complete EHR & Instant Refunds",
    desc: "Access medical history, prescriptions, PDF downloads, allergy editing, and automatic 100% refunds if cancelled.",
  },
];

const DOCTOR_CAPABILITIES = [
  {
    icon: ClipboardList,
    title: "Appointment Queue & Live Notifications",
    desc: "Accept or reject patient requests, receive instant alerts for patient cancellations/reschedules, and manage auto-updated queues.",
  },
  {
    icon: Video,
    title: "Mode-Matched Telemedicine & Clinic Visits",
    desc: "Conduct live Video or Chat sessions tailored to the patient's booking mode, or review Physical Visit clinic details and arrival times.",
  },
  {
    icon: FolderOpen,
    title: "Authorized Patient EHR Management",
    desc: "Unlock read access to patient medical history upon accepting requests, and add, edit, or organize clinical notes and allergies.",
  },
  {
    icon: Award,
    title: "3-Tier Mode Fees, E-Rx & Patient Reviews",
    desc: "Configure Physical, Video, and Chat fees, issue clean digital e-prescriptions, and view verified patient ratings & reviews.",
  },
];

// React UI component (PortalAccessPreviewPage) rendering part of PortalAccessPreviewPage.
export function PortalAccessPreviewPage({ section = "patients" }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    setIsAuthenticated(Boolean(getAuthToken()));
  }, []);

  const roles = Array.isArray(user?.roles) && user.roles.length ? user.roles : [user?.role || "patient"];
  const isDoctorAccount = isAuthenticated && roles.includes("doctor") && !roles.includes("patient");
  const isPatientAccount = isAuthenticated && roles.includes("patient") && !roles.includes("doctor");

  // Logged-in Patient accessing For Patients -> take them straight to Patient Dashboard
  if (section === "patients" && isPatientAccount) {
    return <Navigate to="/patient/dashboard" replace />;
  }

  // Logged-in Doctor accessing For Doctors -> take them straight to Doctor Consultations
  if (section === "doctors" && isDoctorAccount) {
    return <Navigate to="/doctor/consultations" replace />;
  }

  // Role Mismatch Blocks
  const isDoctorBlockedFromPatient = section === "patients" && isDoctorAccount;
  const isPatientBlockedFromDoctor = section === "doctors" && isPatientAccount;

  if (isDoctorBlockedFromPatient || isPatientBlockedFromDoctor) {
    const loggedInAs = isDoctorBlockedFromPatient ? "Doctor" : "Patient";
    const requiredRole = isDoctorBlockedFromPatient ? "Patient" : "Doctor";
    const homeRoute = isDoctorBlockedFromPatient ? "/doctor/consultations" : "/patient/dashboard";

    return (
      <div className="vb-landing" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "2rem" }}>
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="vb-card"
          style={{ maxWidth: 520, width: "100%", padding: "2.2rem", textAlign: "center" }}
        >
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: "50%",
              background: "#fee2e2",
              display: "grid",
              placeItems: "center",
              margin: "0 auto 1rem",
            }}
          >
            <ShieldAlert size={34} color="#dc2626" />
          </div>
          <h1 style={{ fontSize: "1.65rem", marginBottom: "0.5rem" }}>
            Access Denied · {requiredRole} Portal Only
          </h1>
          <p style={{ color: "#4a6482", fontSize: "0.95rem", lineHeight: 1.6, marginBottom: "1.5rem" }}>
            You are currently logged in as a <strong>{loggedInAs}</strong> ({user?.name}). The{" "}
            <strong>For {requiredRole}s</strong> workspace cannot be accessed from a {loggedInAs}{" "}
            account.
          </p>
          <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              className="vb-btn-primary"
              onClick={() => navigate(homeRoute)}
            >
              <ArrowLeft size={16} /> Go to {loggedInAs} Portal
            </button>
            <button
              type="button"
              className="vb-btn-outline"
              onClick={() => {
                signOut();
                navigate("/login");
              }}
            >
              Switch Account
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // Public Info Pages: About VitaBridge OR Unauthenticated For Patients / For Doctors Preview
  const isAbout = section === "about";
  const isPatientsPreview = section === "patients";

  return (
    <div className="vb-landing" style={{ minHeight: "100vh" }}>
      <div className="vb-landing-nav-wrap scrolled">
        <nav className="vb-landing-nav">
          <Link to="/">
            <BrandLogo size={34} />
          </Link>
          <div className="vb-landing-links">
            <Link to="/">Home</Link>
            <Link to="/for-patients" className={isPatientsPreview ? "active" : ""}>
              For Patients
            </Link>
            <Link to="/for-doctors" className={section === "doctors" ? "active" : ""}>
              For Doctors
            </Link>
            <Link to="/about" className={isAbout ? "active" : ""}>
              About
            </Link>
          </div>
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <Link to="/login" className="vb-btn-outline">Login</Link>
            <Link to="/signup" className="vb-btn-primary">Get Started</Link>
          </div>
        </nav>
      </div>

      <main style={{ maxWidth: 1120, margin: "0 auto", padding: "2.5rem 1.5rem 3.5rem" }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          style={{ textAlign: "center", marginBottom: "2.25rem" }}
        >
          <span className="vb-hero-badge" style={{ marginBottom: "0.9rem" }}>
            {isAbout ? (
              <>
                <HeartPulse size={15} color="#0b848c" /> About VitaBridge Platform
              </>
            ) : isPatientsPreview ? (
              <>
                <User size={15} color="#0b848c" /> Patient Portal Preview
              </>
            ) : (
              <>
                <Stethoscope size={15} color="#0b848c" /> Doctor Portal Preview
              </>
            )}
          </span>
          <h1 style={{ fontSize: "clamp(1.9rem, 3.4vw, 2.75rem)", fontWeight: 800, marginBottom: "0.65rem" }}>
            {isAbout
              ? "Smart Healthcare Connecting Patients & Doctors"
              : isPatientsPreview
              ? "Everything Included When You Log In as a Patient"
              : "Everything Included When You Log In as a Doctor"}
          </h1>
          <p style={{ maxWidth: 660, margin: "0 auto", color: "#4a6482", fontSize: "1rem", lineHeight: 1.6 }}>
            {isAbout
              ? "VitaBridge streamlines clinic discovery, appointment queues, online & in-clinic consultations, digital prescriptions, and AI health guidance in one secure platform."
              : "Sign in or create an account to unlock your dedicated workspace with real-time updates and end-to-end encrypted records."}
          </p>
        </motion.div>

        {/* Feature Cards */}
        {(isAbout || isPatientsPreview) && (
          <div style={{ marginBottom: isAbout ? "2.5rem" : "2rem" }}>
            {isAbout && (
              <h2 style={{ fontSize: "1.35rem", marginBottom: "1rem", display: "flex", alignItems: "center", gap: 8 }}>
                <User size={20} color="#0b848c" /> What Patients Can Do
              </h2>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem" }}>
              {PATIENT_CAPABILITIES.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.08, duration: 0.45 }}
                    whileHover={{ y: -5 }}
                    className="vb-card"
                    style={{ padding: "1.25rem" }}
                  >
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background: "#e1f5f6",
                        display: "grid",
                        placeItems: "center",
                        marginBottom: "0.75rem",
                      }}
                    >
                      <Icon size={22} color="#0b848c" />
                    </div>
                    <h3 style={{ fontSize: "1.02rem", marginBottom: "0.35rem" }}>{item.title}</h3>
                    <p style={{ fontSize: "0.86rem", color: "#526a88", lineHeight: 1.55 }}>{item.desc}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {(isAbout || section === "doctors") && (
          <div style={{ marginBottom: "2.25rem" }}>
            {isAbout && (
              <h2 style={{ fontSize: "1.35rem", marginBottom: "1rem", display: "flex", alignItems: "center", gap: 8 }}>
                <Stethoscope size={20} color="#0b848c" /> What Doctors Can Do
              </h2>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem" }}>
              {DOCTOR_CAPABILITIES.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.08, duration: 0.45 }}
                    whileHover={{ y: -5 }}
                    className="vb-card"
                    style={{ padding: "1.25rem" }}
                  >
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background: "#e5f0ff",
                        display: "grid",
                        placeItems: "center",
                        marginBottom: "0.75rem",
                      }}
                    >
                      <Icon size={22} color="#2563eb" />
                    </div>
                    <h3 style={{ fontSize: "1.02rem", marginBottom: "0.35rem" }}>{item.title}</h3>
                    <p style={{ fontSize: "0.86rem", color: "#526a88", lineHeight: 1.55 }}>{item.desc}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {/* Login / Signup CTA Box */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="vb-cta-banner"
          style={{ gridTemplateColumns: "1.3fr auto" }}
        >
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#075b67", fontWeight: 700, fontSize: "0.85rem", marginBottom: 4 }}>
              <ShieldCheck size={16} /> Secure Role-Verified Access
            </div>
            <h3 style={{ fontSize: "1.35rem", marginBottom: 4 }}>
              {isAbout
                ? "Ready to Get Started with VitaBridge?"
                : isPatientsPreview
                ? "Log in as a Patient to Access Your Dashboard"
                : "Log in as a Doctor to Access Your Clinic Console"}
            </h3>
            <p style={{ fontSize: "0.9rem", color: "#4a6482" }}>
              {isAbout
                ? "Create a Patient or Doctor account in seconds to access your personalized workspace."
                : "Your health records, appointments, and consultations are protected behind authenticated login."}
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <Link to="/login" className="vb-btn-outline">
              <Lock size={15} /> Login
            </Link>
            <Link to="/signup" className="vb-btn-primary vb-btn-shimmer">
              Create Account <ArrowRight size={15} />
            </Link>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
