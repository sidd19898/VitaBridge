import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Home,
  ClipboardPlus,
  Search,
  Video,
  Sparkles,
  FolderOpen,
  FileText,
  Bell,
  ChevronDown,
  Headphones,
  LayoutGrid,
  LogOut,
  ArrowLeftRight,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useAuth } from "../context/AuthContext";

const PATIENT_NAV = [
  { to: "/patient/dashboard", label: "Dashboard", icon: Home },
  { to: "/patient/records", label: "My Records", icon: ClipboardPlus },
  { to: "/patient/find-doctors", label: "Find Doctors", icon: Search },
  { to: "/patient/telemedicine", label: "Telemedicine", icon: Video },
  { to: "/patient/ai-assistant", label: "AI Assistant", icon: Sparkles },
];

const DOCTOR_NAV = [
  { to: "/doctor/consultations", label: "Consultations", icon: Video },
  { to: "/doctor/patient-records", label: "Patient Records", icon: FolderOpen },
  { to: "/doctor/e-prescriptions", label: "E-Prescriptions", icon: FileText },
];

export function PortalLayout({ mode = "patient", children }) {
  const { user, switchRole, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [supportModal, setSupportModal] = useState(false);

  const navItems = mode === "doctor" ? DOCTOR_NAV : PATIENT_NAV;
  const initials = mode === "doctor" ? "MS" : "SA";
  const displayName = mode === "doctor" ? "Dr. Meera Sharma" : user?.name || "Siddhant Angane";

  function handleRoleToggle(targetRole) {
    setMenuOpen(false);
    switchRole(targetRole);
    navigate(targetRole === "doctor" ? "/doctor/consultations" : "/patient/dashboard");
  }

  return (
    <div className="vb-portal-shell">
      <header className="vb-portal-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
          <Link to="/">
            <BrandLogo size={32} />
          </Link>
          {mode === "doctor" && (
            <span
              style={{
                borderLeft: "1px solid #d5e2ee",
                paddingLeft: "1.1rem",
                color: "#2b4670",
                fontSize: "0.92rem",
                fontWeight: 500,
              }}
            >
              A Bridge between patients and doctors
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.9rem", position: "relative" }}>
          <Link
            to="/overview"
            className="vb-btn-outline-rect"
            style={{ fontSize: "0.8rem", padding: "0.42rem 0.8rem" }}
            title="View Patient & Doctor side-by-side overview"
          >
            <LayoutGrid size={15} /> Dual View
          </Link>

          <button
            type="button"
            onClick={() =>
              handleRoleToggle(mode === "doctor" ? "patient" : "doctor")
            }
            className="vb-btn-outline-rect"
            style={{ fontSize: "0.8rem", padding: "0.42rem 0.8rem" }}
          >
            <ArrowLeftRight size={14} />
            {mode === "doctor" ? "Patient View" : "Doctor View"}
          </button>

          <button
            type="button"
            aria-label="Notifications"
            style={{
              position: "relative",
              width: 38,
              height: 38,
              borderRadius: "50%",
              border: "1px solid #dce8f2",
              background: "#f7fbfe",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
              color: "#0C2454",
            }}
          >
            <Bell size={18} />
            <span
              style={{
                position: "absolute",
                top: 7,
                right: 8,
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: "#ef4444",
              }}
            />
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.55rem",
              border: "none",
              background: "transparent",
              cursor: "pointer",
            }}
          >
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: "50%",
                background: "#0b848c",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "0.82rem",
                display: "grid",
                placeItems: "center",
              }}
            >
              {initials}
            </span>
            <span style={{ fontWeight: 600, fontSize: "0.9rem", color: "#0C2454" }}>
              {displayName}
            </span>
            <ChevronDown size={15} color="#4a6382" />
          </button>

          {menuOpen && (
            <div
              className="vb-card"
              style={{
                position: "absolute",
                top: "120%",
                right: 0,
                width: 210,
                padding: "0.5rem",
                zIndex: 50,
              }}
            >
              <button
                type="button"
                className="vb-nav-item"
                style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer" }}
                onClick={() => handleRoleToggle("patient")}
              >
                <Home size={16} /> Patient Portal
              </button>
              <button
                type="button"
                className="vb-nav-item"
                style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer" }}
                onClick={() => handleRoleToggle("doctor")}
              >
                <Video size={16} /> Doctor Portal
              </button>
              <button
                type="button"
                className="vb-nav-item"
                style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer" }}
                onClick={() => {
                  setMenuOpen(false);
                  navigate("/overview");
                }}
              >
                <LayoutGrid size={16} /> Dual Overview
              </button>
              <hr style={{ border: "none", borderTop: "1px solid #e7eff6", margin: "0.35rem 0" }} />
              <button
                type="button"
                className="vb-nav-item"
                style={{
                  width: "100%",
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  color: "#dc2626",
                }}
                onClick={() => {
                  signOut();
                  navigate("/login");
                }}
              >
                <LogOut size={16} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="vb-portal-body">
        <aside className="vb-sidebar">
          <div>
            {mode === "doctor" && (
              <div className="vb-sidebar-doctor-header">DOCTOR VIEW</div>
            )}
            <nav className="vb-nav-list">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `vb-nav-item${isActive ? " active" : ""}`
                    }
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {mode === "patient" && (
            <div className="vb-help-box">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.45rem",
                  marginBottom: "0.35rem",
                  fontWeight: 700,
                  color: "#0C2454",
                }}
              >
                <Headphones size={18} color="#0b848c" />
                <span>Need Help?</span>
              </div>
              <p style={{ fontSize: "0.8rem", color: "#4e6785", marginBottom: "0.75rem" }}>
                Our support team is here for you.
              </p>
              <button
                type="button"
                className="vb-btn-primary-rect"
                style={{ width: "100%" }}
                onClick={() => setSupportModal(true)}
              >
                Contact Support
              </button>
            </div>
          )}
        </aside>

        <main className="vb-main-panel">{children}</main>
      </div>

      {supportModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(12, 36, 84, 0.4)",
            display: "grid",
            placeItems: "center",
            zIndex: 100,
          }}
          onClick={() => setSupportModal(false)}
        >
          <div
            className="vb-card"
            style={{ width: "min(420px, 92vw)", padding: "1.5rem" }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ marginBottom: "0.4rem" }}>24/7 VitaBridge Support</h3>
            <p style={{ color: "#4b6484", fontSize: "0.9rem", marginBottom: "1rem" }}>
              Need help with appointments, lab uploads, or video consultations? Reach us at{" "}
              <strong>support@vitabridge.in</strong> or call <strong>1800-102-8482</strong>.
            </p>
            <button
              type="button"
              className="vb-btn-primary-rect"
              onClick={() => setSupportModal(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
