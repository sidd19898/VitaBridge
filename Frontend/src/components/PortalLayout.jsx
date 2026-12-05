import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Home,
  ClipboardPlus,
  Search,
  Video,
  Sparkles,
  FolderOpen,
  FileText,
  ClipboardList,
  Bell,
  ChevronDown,
  Headphones,
  LogOut,
  User,
  Settings,
  Menu,
  X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useAuth } from "../context/AuthContext";
import { getAuthToken } from "../utils/sessionStore";

const PATIENT_NAV = [
  { to: "/patient/dashboard", label: "Dashboard", icon: Home },
  { to: "/patient/records", label: "My Records", icon: ClipboardPlus },
  { to: "/patient/find-doctors", label: "Find Doctors", icon: Search },
  { to: "/patient/telemedicine", label: "Telemedicine", icon: Video },
  { to: "/patient/ai-assistant", label: "AI Assistant", icon: Sparkles },
];

const DOCTOR_NAV = [
  { to: "/doctor/consultations", label: "Consultations", icon: ClipboardList },
  { to: "/doctor/telemedicine", label: "Telemedicine", icon: Video },
  { to: "/doctor/patient-records", label: "Patient Records", icon: FolderOpen },
  { to: "/doctor/e-prescriptions", label: "E-Prescriptions", icon: FileText },
];

export function PortalLayout({ mode = "patient", children }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [supportModal, setSupportModal] = useState(false);

  const hasToken = Boolean(getAuthToken());
  const userRoles = Array.isArray(user?.roles) && user.roles.length
    ? user.roles
    : user?.role
    ? [user.role]
    : [];
  const isDoctorAccount = userRoles.includes("doctor") && !userRoles.includes("patient");
  const isPatientAccount = userRoles.includes("patient") && !userRoles.includes("doctor");

  // Prevent authenticated sessions from landing on the wrong portal & showing mismatched header/profile data
  useEffect(() => {
    if (!hasToken) return;
    if (mode === "patient" && isDoctorAccount) {
      navigate("/doctor/consultations", { replace: true });
    } else if (mode === "doctor" && isPatientAccount) {
      navigate("/patient/dashboard", { replace: true });
    }
  }, [hasToken, mode, isDoctorAccount, isPatientAccount, navigate]);

  const wrongPortal =
    hasToken &&
    ((mode === "patient" && isDoctorAccount) || (mode === "doctor" && isPatientAccount));

  const navItems = mode === "doctor" ? DOCTOR_NAV : PATIENT_NAV;
  const displayName = mode === "doctor"
    ? (userRoles.includes("doctor") ? user?.name : "Dr. Meera Sharma")
    : (userRoles.includes("patient") ? user?.name : "Siddhant Angane");
  const initials = displayName
    .replace(/^Dr\.\s*/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || (mode === "doctor" ? "MS" : "SA");
  const avatarSrc =
    (mode === "doctor" ? userRoles.includes("doctor") : userRoles.includes("patient"))
      ? user?.profilePhoto?.url ||
        (typeof user?.profilePhoto === "string" ? user.profilePhoto : "")
      : "";
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarSrc]);

  if (wrongPortal) {
    return null;
  }

  const profileRoute = mode === "doctor" ? "/doctor/profile" : "/patient/profile";
  const settingsRoute = mode === "doctor" ? "/doctor/settings" : "/patient/settings";

  function handleLogout() {
    setMenuOpen(false);
    setDrawerOpen(false);
    signOut();
    navigate("/login");
  }

  return (
    <div className="vb-portal-shell">
      <header className="vb-portal-topbar">
        {/* Left Section: Brand Logo & Wordmark */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0, whiteSpace: "nowrap" }}>
          <Link to="/" style={{ display: "inline-flex", alignItems: "center", flexShrink: 0 }}>
            <BrandLogo size={28} />
          </Link>
          {mode === "doctor" && (
            <span
              style={{
                background: "#e6f7f5",
                color: "#0d9488",
                border: "1px solid #b5ebe5",
                fontWeight: 700,
                fontSize: "11px",
                padding: "3px 8px",
                borderRadius: "9999px",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              Doctor
            </span>
          )}
        </div>

        {/* Center Section: Primary Links Only */}
        <nav className="vb-topnav-list" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `vb-topnav-item${isActive ? " active" : ""}`
                }
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Right Section: Bell, Profile Dropdown & Mobile Hamburger */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0, position: "relative" }}>
          <button
            type="button"
            aria-label="Notifications"
            style={{
              position: "relative",
              width: 36,
              height: 36,
              borderRadius: "50%",
              border: "1px solid #e2e8f0",
              background: "#f8fafc",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
              color: "#0C2454",
              flexShrink: 0,
            }}
          >
            <Bell size={17} />
            <span
              style={{
                position: "absolute",
                top: 6,
                right: 7,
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
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              border: "1px solid #e2e8f0",
              background: "#ffffff",
              borderRadius: "9999px",
              padding: "3px 10px 3px 4px",
              cursor: "pointer",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            {avatarSrc && !imgFailed ? (
              <img
                src={avatarSrc}
                alt={displayName}
                onError={() => setImgFailed(true)}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  objectFit: "cover",
                  objectPosition: "top center",
                  flexShrink: 0,
                  border: "1px solid #cbd5e1",
                }}
              />
            ) : (
              <span
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  background: "#0d9488",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "12px",
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                {initials}
              </span>
            )}
            <span
              className="vb-profile-name"
              style={{ fontWeight: 600, fontSize: "13px", color: "#0C2454", whiteSpace: "nowrap" }}
            >
              {displayName}
            </span>
            <ChevronDown size={14} color="#64748b" />
          </button>

          <button
            type="button"
            className="vb-hamburger-btn"
            aria-label="Open navigation menu"
            onClick={() => {
              setMenuOpen(false);
              setDrawerOpen((prev) => !prev);
            }}
          >
            {drawerOpen ? <X size={19} /> : <Menu size={19} />}
          </button>

          {/* Profile Dropdown: Profile, Settings, Need Help?, Logout */}
          {menuOpen && (
            <div
              className="vb-card"
              style={{
                position: "absolute",
                top: "calc(100% + 8px)",
                right: 0,
                width: 220,
                padding: "0.45rem",
                zIndex: 70,
              }}
            >
              <button
                type="button"
                className="vb-nav-item"
                style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer" }}
                onClick={() => {
                  setMenuOpen(false);
                  navigate(profileRoute);
                }}
              >
                <User size={16} /> Profile
              </button>
              <button
                type="button"
                className="vb-nav-item"
                style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer" }}
                onClick={() => {
                  setMenuOpen(false);
                  navigate(settingsRoute);
                }}
              >
                <Settings size={16} /> Settings
              </button>
              <button
                type="button"
                className="vb-nav-item"
                style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer" }}
                onClick={() => {
                  setMenuOpen(false);
                  setSupportModal(true);
                }}
              >
                <Headphones size={16} /> Need Help?
              </button>
              <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "0.35rem 0" }} />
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
                onClick={handleLogout}
              >
                <LogOut size={16} /> Logout
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Responsive Hamburger Drawer (<1100px) */}
      {drawerOpen && (
        <>
          <div
            style={{
              position: "fixed",
              inset: "64px 0 0 0",
              background: "rgba(15, 23, 42, 0.28)",
              zIndex: 55,
            }}
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="vb-mobile-drawer" aria-label="Mobile navigation drawer">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) =>
                    `vb-nav-item${isActive ? " active" : ""}`
                  }
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}

            <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "0.35rem 0" }} />

            <button
              type="button"
              className="vb-nav-item"
              style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer" }}
              onClick={() => {
                setDrawerOpen(false);
                navigate(profileRoute);
              }}
            >
              <User size={18} />
              <span>Profile</span>
            </button>
            <button
              type="button"
              className="vb-nav-item"
              style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer" }}
              onClick={() => {
                setDrawerOpen(false);
                navigate(settingsRoute);
              }}
            >
              <Settings size={18} />
              <span>Settings</span>
            </button>
            <button
              type="button"
              className="vb-nav-item"
              style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer" }}
              onClick={() => {
                setDrawerOpen(false);
                setSupportModal(true);
              }}
            >
              <Headphones size={18} />
              <span>Need Help?</span>
            </button>
            <button
              type="button"
              className="vb-nav-item"
              style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer", color: "#dc2626" }}
              onClick={handleLogout}
            >
              <LogOut size={18} />
              <span>Logout</span>
            </button>
          </aside>
        </>
      )}

      <div className="vb-portal-body">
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
