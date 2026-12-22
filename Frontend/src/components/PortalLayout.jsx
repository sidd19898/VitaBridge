"use client";

// Technology: Next.js App Router, React, Lucide Icons & Consultation Navigation Guard
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "../utils/appNavigation";
import {
  Calendar,
  Search,
  Video,
  Sparkles,
  FolderOpen,
  FileText,
  ClipboardList,
  Bell,
  ChevronDown,
  Headphones,
  Lock,
  LogOut,
  User,
  Settings,
  Menu,
  X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { PageTransition } from "./PageTransition";
import { useAuth } from "../context/AuthContext";
import { getAuthToken } from "../utils/sessionStore";
import { api } from "../services/api";
import { getActiveDoctorName } from "../utils/doctorUtils";

const PATIENT_NAV = [
  { to: "/patient/dashboard", label: "EHR", icon: FileText },
  { to: "/patient/appointments", label: "Appointments", icon: Calendar },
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

// React UI component (PortalLayout) rendering part of PortalLayout.
export function PortalLayout({
  mode = "patient",
  consultationLocked = false,
  fitViewport = false,
  children,
}) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [supportModal, setSupportModal] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [navLockNotice, setNavLockNotice] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [seenNotifIds, setSeenNotifIds] = useState([]);
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    setHasToken(Boolean(getAuthToken()));
    try {
      const saved = localStorage.getItem(`vb_seen_notifs_${mode}`);
      if (saved) setSeenNotifIds(JSON.parse(saved));
    } catch {
      // Ignore storage errors
    }
  }, [mode]);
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

  useEffect(() => {
    if (wrongPortal) return;
    let active = true;
    const doctorName = getActiveDoctorName(user);
    const patientCode = user?.patientCode || "VB-2024-8821";
    const query = mode === "doctor" ? { doctorName } : { patientCode };

    // Polls recent appointment updates to populate live unread navbar notifications.
    async function loadNotifs() {
      try {
        const res = await api.getAppointments(query);
        if (!active) return;
        const appts = res.data || [];
        const items = [];
        if (mode === "doctor") {
          for (const a of appts) {
            if (a.status === "Pending") {
              items.push({
                id: `pending-${a._id}`,
                title: "New Appointment Request",
                detail: `${a.patientName || a.patientCode} • ${a.mode || "Video"} (${a.dateLabel || a.dateIso} ${a.timeSlot || ""})`,
                tone: "#d97706",
                bg: "#fffbeb",
                to: "/doctor/consultations",
              });
            }
            if (a.status === "Cancelled" || a.doctorNotice) {
              items.push({
                id: `cancel-${a._id}-${a.cancelledAt || a.updatedAt || ""}`,
                title: "Appointment Cancelled by Patient",
                detail: a.doctorNotice || `${a.patientName || a.patientCode} cancelled (${a.dateLabel || a.dateIso}).`,
                tone: "#dc2626",
                bg: "#fef2f2",
                to: "/doctor/consultations",
              });
            }
            if (a.rescheduledNotice || a.rescheduledReason) {
              items.push({
                id: `resched-${a._id}-${a.rescheduledAt || ""}`,
                title: "Appointment Rescheduled",
                detail: a.rescheduledNotice || `${a.patientName || a.patientCode}: ${a.rescheduledReason || "Updated slot"}`,
                tone: "#1d6fb8",
                bg: "#eff6ff",
                to: "/doctor/consultations",
              });
            }
          }
        } else {
          for (const a of appts) {
            if (a.patientNotice) {
              items.push({
                id: `pnotice-${a._id}-${a.updatedAt || ""}`,
                title: "Queue / Slot Update",
                detail: a.patientNotice,
                tone: "#0d9488",
                bg: "#f0fdfa",
                to: "/patient/telemedicine",
              });
            }
            if (a.status === "Confirmed") {
              items.push({
                id: `conf-${a._id}`,
                title: `Confirmed: ${a.doctorName}`,
                detail: `${a.dateLabel || a.dateIso} • ${a.timeSlot || ""} (${a.mode || "Video Call"})`,
                tone: "#0a7d77",
                bg: "#e5f6f4",
                to: "/patient/telemedicine",
              });
            }
            if (a.status === "Refunded" || a.paymentStatus === "Refunded") {
              items.push({
                id: `refund-${a._id}`,
                title: "Refund Processed",
                detail: `${a.doctorName}: ${a.mode || "Appointment"} refunded to original payment method.`,
                tone: "#2563eb",
                bg: "#eff6ff",
                to: "/patient/telemedicine",
              });
            }
          }
        }
        setNotifications(items.slice(0, 12));
      } catch {
        // Keep header clean on background polling failure
      }
    }

    loadNotifs();
    const timer = setInterval(loadNotifs, 20000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [mode, user?.name, user?.patientCode, wrongPortal]);

  const unreadNotifs = notifications.filter((n) => !seenNotifIds.includes(n.id));

  // Marks notification items as read in localStorage for the current portal.
  function markNotifsRead(idsToMark) {
    const merged = Array.from(new Set([...seenNotifIds, ...idsToMark]));
    setSeenNotifIds(merged);
    try {
      localStorage.setItem(`vb_seen_notifs_${mode}`, JSON.stringify(merged));
    } catch {
      // Ignore storage quota issues
    }
  }

  const profileRoute = mode === "doctor" ? "/doctor/profile" : "/patient/profile";
  const settingsRoute = mode === "doctor" ? "/doctor/settings" : "/patient/settings";

  useEffect(() => {
    if (!consultationLocked) {
      setNavLockNotice("");
      return undefined;
    }
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [consultationLocked]);

  if (wrongPortal) {
    return null;
  }

  // Alerts the user when attempting to navigate away before ending an active session.
  function notifyNavLocked() {
    setNavLockNotice("Consultation in progress — end the consultation before switching pages.");
    setTimeout(() => setNavLockNotice(""), 3800);
  }

  // Signs out the active user, clears session tokens, and redirects to the login page.
  function handleLogout() {
    if (consultationLocked) {
      setMenuOpen(false);
      setDrawerOpen(false);
      notifyNavLocked();
      return;
    }
    setMenuOpen(false);
    setDrawerOpen(false);
    signOut();
    navigate("/login");
  }

  return (
    <div className={`vb-portal-shell${fitViewport ? " vb-portal-fit" : ""}`}>
      <header className="vb-portal-topbar">
        {/* Left Section: Brand Logo & Wordmark */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0, whiteSpace: "nowrap" }}>
          <Link
            to="/"
            onClick={(e) => {
              if (consultationLocked) {
                e.preventDefault();
                notifyNavLocked();
              }
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              flexShrink: 0,
              cursor: consultationLocked ? "not-allowed" : "pointer",
            }}
          >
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
            const blocked = consultationLocked && location.pathname !== item.to;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={blocked ? "End active consultation to switch tabs" : item.label}
                aria-disabled={blocked ? "true" : undefined}
                onClick={(e) => {
                  if (blocked) {
                    e.preventDefault();
                    notifyNavLocked();
                  }
                }}
                style={blocked ? { opacity: 0.45, cursor: "not-allowed" } : undefined}
                className={({ isActive }) =>
                  `vb-topnav-item${isActive ? " active" : ""}`
                }
              >
                <Icon size={16} />
                <span>{item.label}</span>
                {blocked && <Lock size={11} style={{ marginLeft: 2, opacity: 0.75 }} />}
              </NavLink>
            );
          })}
        </nav>

        {/* Right Section: Bell, Profile Dropdown & Mobile Hamburger */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0, position: "relative" }}>
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setMenuOpen(false);
            }}
            style={{
              position: "relative",
              width: 36,
              height: 36,
              borderRadius: "50%",
              border: "1px solid #e2e8f0",
              background: notifOpen ? "#e5f6f4" : "#f8fafc",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
              color: "#0C2454",
              flexShrink: 0,
            }}
          >
            <Bell size={17} />
            {unreadNotifs.length > 0 && (
              <span
                title={`${unreadNotifs.length} unread notification(s)`}
                style={{
                  position: "absolute",
                  top: -2,
                  right: -2,
                  minWidth: 17,
                  height: 17,
                  padding: "0 4px",
                  borderRadius: "999px",
                  background: "#ef4444",
                  color: "#fff",
                  fontSize: "0.66rem",
                  fontWeight: 700,
                  display: "grid",
                  placeItems: "center",
                  border: "2px solid #ffffff",
                }}
              >
                {unreadNotifs.length > 9 ? "9+" : unreadNotifs.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              style={{
                position: "absolute",
                top: "calc(100% + 10px)",
                right: 46,
                width: 330,
                maxWidth: "calc(100vw - 24px)",
                background: "#ffffff",
                border: "1px solid #d7e3ee",
                borderRadius: "14px",
                boxShadow: "0 16px 36px rgba(12, 36, 84, 0.16)",
                zIndex: 80,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  padding: "0.75rem 0.9rem",
                  borderBottom: "1px solid #e5eef6",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  background: "#f8fbfd",
                }}
              >
                <strong style={{ fontSize: "0.9rem", color: "#0C2454" }}>
                  Notifications ({unreadNotifs.length} new)
                </strong>
                {unreadNotifs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => markNotifsRead(notifications.map((n) => n.id))}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#0A7D77",
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div style={{ maxHeight: 300, overflowY: "auto", padding: "0.5rem" }}>
                {notifications.length === 0 ? (
                  <p style={{ margin: "1rem 0.5rem", textAlign: "center", fontSize: "0.84rem", color: "#64748b" }}>
                    No recent notifications. Everything is up to date.
                  </p>
                ) : (
                  notifications.map((item) => {
                    const isUnread = !seenNotifIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          markNotifsRead([item.id]);
                          setNotifOpen(false);
                          if (consultationLocked && item.to !== location.pathname) {
                            notifyNavLocked();
                            return;
                          }
                          navigate(item.to);
                        }}
                        style={{
                          width: "100%",
                          textAlign: "left",
                          border: "1px solid",
                          borderColor: isUnread ? "#cde6e3" : "transparent",
                          background: isUnread ? item.bg : "#ffffff",
                          borderRadius: "10px",
                          padding: "0.6rem 0.7rem",
                          marginBottom: "0.35rem",
                          cursor: "pointer",
                          display: "grid",
                          gap: "0.18rem",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: "0.82rem", fontWeight: 700, color: item.tone }}>
                            {item.title}
                          </span>
                          {isUnread && (
                            <span style={{ width: 7, height: 7, borderRadius: "50%", background: item.tone, flexShrink: 0 }} />
                          )}
                        </div>
                        <span style={{ fontSize: "0.78rem", color: "#334155", lineHeight: 1.35 }}>
                          {item.detail}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              <div style={{ padding: "0.55rem 0.85rem", borderTop: "1px solid #e5eef6", background: "#f8fbfd" }}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    navigate(mode === "doctor" ? "/doctor/consultations" : "/patient/telemedicine");
                  }}
                  style={{
                    width: "100%",
                    border: "1px solid #0A7D77",
                    background: "#ffffff",
                    color: "#0A7D77",
                    borderRadius: "8px",
                    padding: "0.42rem",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {mode === "doctor" ? "Open Consultations & Queue →" : "Open Upcoming Consultations →"}
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            aria-label={`Open account menu for ${displayName}`}
            aria-expanded={menuOpen}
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
                width={30}
                height={30}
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
                  if (consultationLocked) {
                    notifyNavLocked();
                    return;
                  }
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
                  if (consultationLocked) {
                    notifyNavLocked();
                    return;
                  }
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
              inset: "58px 0 0 0",
              background: "rgba(15, 23, 42, 0.28)",
              zIndex: 55,
            }}
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="vb-mobile-drawer" aria-label="Mobile navigation drawer">
            {navItems.map((item) => {
              const Icon = item.icon;
              const blocked = consultationLocked && location.pathname !== item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={(e) => {
                    setDrawerOpen(false);
                    if (blocked) {
                      e.preventDefault();
                      notifyNavLocked();
                    }
                  }}
                  style={blocked ? { opacity: 0.45, cursor: "not-allowed" } : undefined}
                  className={({ isActive }) =>
                    `vb-nav-item${isActive ? " active" : ""}`
                  }
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                  {blocked && <Lock size={12} style={{ marginLeft: "auto" }} />}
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
                if (consultationLocked) {
                  notifyNavLocked();
                  return;
                }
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
                if (consultationLocked) {
                  notifyNavLocked();
                  return;
                }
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

      {navLockNotice && (
        <div
          role="status"
          style={{
            position: "fixed",
            top: 70,
            left: "50%",
            transform: "translateX(-50%)",
            background: "#0C2454",
            color: "#ffffff",
            padding: "0.52rem 1rem",
            borderRadius: 9999,
            fontSize: "0.82rem",
            fontWeight: 700,
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            boxShadow: "0 10px 28px rgba(12, 36, 84, 0.25)",
            zIndex: 140,
          }}
        >
          <Lock size={14} color="#fde68a" /> {navLockNotice}
        </div>
      )}

      <div className="vb-portal-body">
        <main className="vb-main-panel">
          <PageTransition>{children}</PageTransition>
        </main>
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
