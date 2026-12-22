"use client";

// Technology: React Teleconsultation Pre-Join & Physical Clinic Waiting Screens
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  Ban,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  FilePlus2,
  FolderOpen,
  Hash,
  Info,
  Lock,
  MapPin,
  MessageSquare,
  Mic,
  Phone,
  Save,
  ShieldCheck,
  Unlock,
  Video,
  Wifi,
  XCircle,
} from "lucide-react";
import { DoctorAvatar } from "./DoctorAvatar";

// React hook monitoring browser camera and microphone availability prior to joining a call.
function useLiveDeviceCheck() {
  const [status, setStatus] = useState({
    camera: "Checking...",
    microphone: "Checking...",
    internet: typeof navigator !== "undefined" && navigator.onLine ? "Strong" : "Offline",
    cameraOk: true,
    micOk: true,
    netOk: typeof navigator !== "undefined" ? navigator.onLine : true,
  });

  useEffect(() => {
    let cancelled = false;

    // Queries connected browser microphones and webcams for the pre-join hardware check.
    async function inspectDevices() {
      const online = typeof navigator !== "undefined" ? navigator.onLine : true;
      let camReady = true;
      let micReady = true;
      let camLabel = "Ready";
      let micLabel = "Ready";

      if (navigator.mediaDevices?.enumerateDevices) {
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const hasCam = devices.some((d) => d.kind === "videoinput");
          const hasMic = devices.some((d) => d.kind === "audioinput");
          camReady = hasCam;
          micReady = hasMic;
          camLabel = hasCam ? "Ready" : "Unavailable";
          micLabel = hasMic ? "Ready" : "Unavailable";
        } catch {
          camLabel = "Ready";
          micLabel = "Ready";
        }
      }

      if (!cancelled) {
        setStatus({
          camera: camLabel,
          microphone: micLabel,
          internet: online ? "Strong" : "Offline",
          cameraOk: camReady,
          micOk: micReady,
          netOk: online,
        });
      }
    }

    inspectDevices();
    const onOnline = () => inspectDevices();
    const onOffline = () => inspectDevices();
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      cancelled = true;
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  return status;
}

// Renders a decorative padlock SVG inside the locked consultation pre-join card.
function PadlockIllustration() {
  return (
    <svg width="210" height="170" viewBox="0 0 210 170" fill="none" aria-hidden="true">
      <circle cx="105" cy="90" r="68" fill="#E6F4FE" />
      <path d="M52 130C35 118 28 96 36 80C48 92 58 108 58 130H52Z" fill="#7AD4CF" opacity="0.65" />
      <path d="M160 130C178 118 184 95 175 78C162 91 153 108 153 130H160Z" fill="#7AD4CF" opacity="0.65" />
      <rect x="38" y="42" width="52" height="52" rx="10" fill="#D5EBFC" stroke="#B6DAFA" strokeWidth="2" />
      <rect x="38" y="42" width="52" height="13" rx="6" fill="#9BCBF8" />
      <circle cx="52" cy="66" r="2.6" fill="#5DA2EA" />
      <circle cx="64" cy="66" r="2.6" fill="#5DA2EA" />
      <circle cx="76" cy="66" r="2.6" fill="#5DA2EA" />
      <circle cx="52" cy="79" r="2.6" fill="#5DA2EA" />
      <circle cx="64" cy="79" r="2.6" fill="#5DA2EA" />
      <path d="M98 18V26M114 20L110 27M82 20L86 27" stroke="#18A4A0" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M84 72V55C84 41.7 94.7 31 108 31C121.3 31 132 41.7 132 55V72" stroke="#1D5BD6" strokeWidth="11" strokeLinecap="round" />
      <rect x="68" y="68" width="80" height="66" rx="18" fill="url(#vbLockGrad)" />
      <path d="M108 87V115M94 101H122" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" />
      <defs>
        <linearGradient id="vbLockGrad" x1="68" y1="68" x2="148" y2="134" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3B82F6" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// Renders a laptop consultation SVG illustration inside the ready pre-join view.
function LaptopConsultIllustration() {
  return (
    <svg width="176" height="122" viewBox="0 0 176 122" fill="none" aria-hidden="true">
      <ellipse cx="88" cy="108" rx="62" ry="9" fill="#E6F4FE" />
      <path d="M38 96C25 84 22 65 30 53C40 62 46 77 45 96H38Z" fill="#7DD8D3" opacity="0.65" />
      <path d="M138 96C151 84 154 65 146 53C136 62 130 77 131 96H138Z" fill="#7DD8D3" opacity="0.65" />
      <rect x="40" y="18" width="96" height="68" rx="10" fill="#1D4ED8" />
      <rect x="46" y="24" width="84" height="54" rx="6" fill="#EFF7FF" />
      <circle cx="88" cy="46" r="13" fill="#0B848C" opacity="0.16" />
      <circle cx="88" cy="43" r="8" fill="#0C2454" />
      <path d="M72 72C72 62 79 56 88 56C97 56 104 62 104 72" fill="#0B848C" />
      <rect x="28" y="88" width="120" height="8" rx="4" fill="#93C5FD" />
      <circle cx="136" cy="79" r="16" fill="#0D9488" />
      <path d="M129 79L134 84L144 73" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const MODE_OPTIONS = [
  {
    id: "chat",
    title: "Chat",
    subtitle: "Text-based consultation",
    icon: MessageSquare,
    iconBg: "#d8f5f1",
    iconColor: "#0a8d86",
  },
  {
    id: "video",
    title: "Video with Audio",
    subtitle: "Face-to-face consultation",
    icon: Video,
    iconBg: "#dbeafe",
    iconColor: "#1d4ed8",
  },
  {
    id: "audio",
    title: "Audio",
    subtitle: "Voice call consultation",
    icon: Phone,
    iconBg: "#ede9fe",
    iconColor: "#6d28d9",
  },
];

// React UI component (TeleconsultLockedView) rendering part of TeleconsultPreJoinViews.
export function TeleconsultLockedView({
  mode = "patient",
  appointment,
  doctorName = "Dr. Meera Sharma",
  doctorSpecialty = "General Physician",
  doctorAvatarId = "meera",
  patientName = "Siddhant Angane",
  patientCode = "P00128",
  countdownHms = "00:12:34",
  startTimeLabel = "11:00 AM",
  reason = "scheduled",
  onReschedule,
  onCancel,
  cancelBusy = false,
  onOverrideLock,
  overrideBusy = false,
  headerExtra,
}) {
  const isPending = reason === "pending";
  const dateDisplay = appointment?.dateLabel || "Today";
  const timeDisplay = appointment?.timeSlot || "11:00 AM – 11:30 AM";
  const clinicDisplay = appointment?.clinicAddress || appointment?.clinicName || "Apollo Clinic, Andheri West, Mumbai";

  if (mode === "doctor") {
    return (
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: "0.85rem", overflow: "hidden" }}>
        {/* Header Row matching Doctor Locked Reference */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: "#e0f6f8", color: "#0a8d86", display: "grid", placeItems: "center" }}>
              <Activity size={22} />
            </div>
            <div>
              <h1 className="vb-page-title" style={{ marginBottom: 2 }}>Telemedicine Consultation</h1>
              <p className="vb-page-subtitle">
                Your consultation is scheduled. Please wait until the appointment time.
              </p>
            </div>
          </div>
          {headerExtra}
        </div>

        {/* Two-Column Top Content */}
        <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "0.95fr 1.65fr", gap: "0.95rem", overflow: "hidden" }}>
          <div className="vb-card" style={{ padding: "1.15rem", display: "flex", flexDirection: "column", justifyContent: "space-between", overflow: "hidden" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, color: "#0C2454", marginBottom: "0.9rem" }}>
                <Calendar size={17} color="#1d4ed8" /> Appointment Details
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", paddingBottom: "0.85rem", borderBottom: "1px solid #e6f0f8", marginBottom: "0.85rem" }}>
                <DoctorAvatar id="siddhant" name={patientName} size={56} rounded="50%" />
                <div>
                  <div style={{ fontSize: "0.74rem", color: "#526a88" }}>Patient</div>
                  <div style={{ fontSize: "1.02rem", fontWeight: 700, color: "#0C2454" }}>{patientName}</div>
                  <div style={{ fontSize: "0.78rem", color: "#526a88" }}>Patient ID: {patientCode}</div>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", fontSize: "0.84rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                  <span style={{ color: "#526a88", display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Calendar size={14} color="#0a8d86" /> Appointment Date
                  </span>
                  <strong style={{ color: "#0C2454" }}>{dateDisplay}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                  <span style={{ color: "#526a88", display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Clock size={14} color="#0a8d86" /> Scheduled Time
                  </span>
                  <strong style={{ color: "#0C2454" }}>{timeDisplay}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "flex-start" }}>
                  <span style={{ color: "#526a88", display: "inline-flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                    <MapPin size={14} color="#0a8d86" /> Clinic Address
                  </span>
                  <strong style={{ color: "#0C2454", textAlign: "right", fontSize: "0.8rem" }}>{clinicDisplay}</strong>
                </div>
              </div>
            </div>
          </div>

          <div
            className="vb-card"
            style={{
              padding: "1.35rem",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              background: "radial-gradient(circle at top center, #eff8ff 0%, #ffffff 70%)",
              gap: "0.7rem",
            }}
          >
            <div style={{ width: 66, height: 66, borderRadius: "50%", background: isPending ? "#fef3c7" : "#dbeafe", color: isPending ? "#b45309" : "#2563eb", display: "grid", placeItems: "center" }}>
              {isPending ? <Clock size={30} /> : <Lock size={30} />}
            </div>
            <h2 style={{ fontSize: "1.55rem", color: "#0C2454" }}>
              {isPending ? "Pending Appointment Approval" : "Consultation Locked"}
            </h2>
            <p style={{ fontSize: "0.9rem", color: "#4e6785", margin: 0 }}>
              {isPending
                ? "Review and accept this incoming request in Incoming Appointment Requests above before starting the consultation."
                : "You can join the consultation once the scheduled time begins."}
            </p>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.75rem",
                background: "#eef6ff",
                border: "1px solid #d5e6fb",
                borderRadius: 14,
                padding: "0.65rem 1.25rem",
                margin: "0.25rem 0",
              }}
            >
              <Clock size={22} color="#0C2454" />
              <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "#0C2454" }}>Starts in</span>
              <span style={{ fontSize: "1.75rem", fontWeight: 800, color: "#0C2454", fontVariantNumeric: "tabular-nums" }}>
                {countdownHms}
              </span>
            </div>
            <p style={{ fontSize: "0.84rem", color: "#526a88", margin: 0 }}>
              {isPending
                ? "Accepting the request unlocks EHR access and enables early or scheduled consultation controls."
                : `Please wait until ${startTimeLabel || timeDisplay} to start the session.`}
            </p>
            {onOverrideLock && !isPending && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.4rem", marginTop: "0.35rem" }}>
                <button
                  type="button"
                  disabled={overrideBusy}
                  onClick={onOverrideLock}
                  className="vb-btn-primary-rect"
                  style={{
                    padding: "0.58rem 1.2rem",
                    fontSize: "0.86rem",
                    gap: "0.48rem",
                    opacity: overrideBusy ? 0.65 : 1,
                  }}
                >
                  <Unlock size={15} />
                  {overrideBusy ? "Unlocking Consultation..." : "Override Lock & Continue Anytime"}
                </button>
                <span style={{ fontSize: "0.74rem", color: "#64748b" }}>
                  Doctor override: start early without waiting for {startTimeLabel || timeDisplay}.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Disabled Consultation Modes Strip */}
        <div className="vb-card" style={{ padding: "0.9rem 1.15rem", flexShrink: 0 }}>
          <div style={{ fontSize: "0.86rem", fontWeight: 700, color: "#0C2454", marginBottom: "0.65rem", display: "flex", alignItems: "center", gap: 6 }}>
            <Video size={15} color="#1d4ed8" /> Consultation Modes
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.75rem", marginBottom: "0.65rem" }}>
            {MODE_OPTIONS.map((m) => {
              const Icon = m.icon;
              return (
                <div
                  key={m.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0.6rem 0.85rem",
                    borderRadius: 12,
                    border: "1px solid #e2ecf5",
                    background: "#f8fafc",
                    opacity: 0.72,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                    <div style={{ width: 34, height: 34, borderRadius: 9, background: "#e2e8f0", color: "#64748b", display: "grid", placeItems: "center" }}>
                      <Icon size={16} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.86rem", color: "#64748b" }}>{m.title}</div>
                      <div style={{ fontSize: "0.74rem", color: "#94a3b8" }}>{m.subtitle}</div>
                    </div>
                  </div>
                  <Ban size={15} color="#94a3b8" />
                </div>
              );
            })}
          </div>
          <div style={{ background: "#eef5fc", borderRadius: 10, padding: "0.52rem 0.85rem", fontSize: "0.8rem", color: "#1e3a5f", display: "flex", alignItems: "center", gap: 8 }}>
            <Info size={15} color="#2563eb" />
            <span>
              The consultation will be available at {startTimeLabel || timeDisplay}. Please wait for the scheduled time.
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Patient Locked Reference View (VitaBridge Locked Telemedicine Consultation.png)
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <div
        className="vb-card"
        style={{
          flex: 1,
          minHeight: 0,
          padding: "clamp(1.1rem, 2.5vw, 1.85rem)",
          display: "grid",
          gridTemplateColumns: "1.35fr 0.9fr",
          gap: "1.5rem",
          alignItems: "center",
          background: "linear-gradient(135deg, #ffffff 0%, #f4fbfe 100%)",
          overflow: "hidden",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "0.95rem", minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.6rem", flexWrap: "wrap" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "#dcfce7",
                color: "#0f766e",
                borderRadius: 9999,
                padding: "0.3rem 0.85rem",
                fontSize: "0.8rem",
                fontWeight: 700,
              }}
            >
              <Lock size={13} /> Telemedicine Consultation
            </span>
            {headerExtra}
          </div>

          <div>
            <h1 style={{ fontSize: "clamp(1.5rem, 2.5vw, 2.15rem)", color: "#0C2454", marginBottom: "0.35rem" }}>
              {isPending ? "Awaiting Doctor Approval" : "Consultation Not Yet Available"}
            </h1>
            <p style={{ fontSize: "0.95rem", color: "#4e6785", margin: 0 }}>
              {isPending
                ? `Your consultation request with ${doctorName} is pending confirmation.`
                : "Your consultation will be available at the scheduled time. Please wait patiently."}
            </p>
          </div>

          {/* Appointment Summary Bar */}
          <div
            style={{
              background: "#f4f8fc",
              border: "1px solid #e2edf7",
              borderRadius: 14,
              padding: "0.85rem 1rem",
              display: "grid",
              gridTemplateColumns: "0.85fr 1.05fr 1.25fr",
              gap: "0.75rem",
              alignItems: "center",
            }}
          >
            <div>
              <div style={{ fontSize: "0.73rem", color: "#526a88" }}>Appointment Date</div>
              <strong style={{ fontSize: "0.88rem", color: "#0C2454" }}>{dateDisplay}</strong>
            </div>
            <div>
              <div style={{ fontSize: "0.73rem", color: "#526a88" }}>Scheduled Time</div>
              <strong style={{ fontSize: "0.88rem", color: "#0C2454" }}>{timeDisplay}</strong>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", borderLeft: "1px solid #d9e6f2", paddingLeft: "0.75rem" }}>
              <DoctorAvatar id={doctorAvatarId} name={doctorName} size={40} rounded="50%" />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: "0.7rem", color: "#526a88" }}>Doctor</div>
                <div style={{ fontWeight: 700, fontSize: "0.86rem", color: "#0C2454", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {doctorName}
                </div>
                <div style={{ fontSize: "0.73rem", color: "#526a88" }}>{doctorSpecialty}</div>
              </div>
            </div>
          </div>

          {/* Big Countdown Tile */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2edf7",
              borderRadius: 16,
              padding: "1rem 1.25rem",
              display: "flex",
              alignItems: "center",
              gap: "1.25rem",
              boxShadow: "0 4px 16px rgba(12, 36, 84, 0.04)",
            }}
          >
            <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#dff4fb", color: "#0284c7", display: "grid", placeItems: "center", flexShrink: 0 }}>
              <Clock size={30} />
            </div>
            <div style={{ borderLeft: "1px solid #e2edf7", paddingLeft: "1.25rem" }}>
              <div style={{ fontSize: "0.86rem", color: "#3d5575", fontWeight: 600 }}>
                {isPending ? "Scheduled window countdown" : "Consultation starts in"}
              </div>
              <div style={{ fontSize: "clamp(1.7rem, 2.8vw, 2.25rem)", fontWeight: 800, color: "#0C2454", fontVariantNumeric: "tabular-nums", lineHeight: 1.15 }}>
                {countdownHms}
              </div>
              <div style={{ fontSize: "0.82rem", color: "#526a88", marginTop: 2 }}>
                Please join after {startTimeLabel || timeDisplay}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.6rem", flexWrap: "wrap" }}>
            <div
              style={{
                flex: 1,
                background: "#eef6fc",
                borderRadius: 10,
                padding: "0.55rem 0.85rem",
                fontSize: "0.81rem",
                color: "#1e3a5f",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Info size={15} color="#2563eb" />
              <span>You will be able to join the consultation once the scheduled time begins.</span>
            </div>
            {(onReschedule || onCancel) && (
              <div style={{ display: "flex", gap: "0.45rem" }}>
                {onReschedule && (
                  <button type="button" className="vb-btn-outline-rect" style={{ fontSize: "0.76rem", padding: "0.38rem 0.7rem" }} onClick={onReschedule}>
                    <Calendar size={13} /> Reschedule
                  </button>
                )}
                {onCancel && (
                  <button
                    type="button"
                    disabled={cancelBusy}
                    className="vb-btn-outline-rect"
                    style={{ fontSize: "0.76rem", padding: "0.38rem 0.7rem", color: "#dc2626", borderColor: "#fecaca" }}
                    onClick={onCancel}
                  >
                    <XCircle size={13} /> {cancelBusy ? "Cancelling..." : "Cancel"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Visual Lock Card */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0.75rem" }}>
          <PadlockIllustration />
          <div
            style={{
              background: "#ebf3fc",
              border: "1px solid #d7e7fb",
              borderRadius: 14,
              padding: "0.95rem 1.35rem",
              textAlign: "center",
              width: "100%",
              maxWidth: 320,
            }}
          >
            <div style={{ fontWeight: 700, fontSize: "1.12rem", color: "#0C2454", marginBottom: 4 }}>
              Consultation Locked
            </div>
            <div style={{ fontSize: "0.82rem", color: "#4e6785" }}>
              {isPending
                ? "Waiting for doctor approval before session opens."
                : "Kindly wait for your scheduled appointment time."}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// React UI component (TeleconsultPhysicalView) rendering part of TeleconsultPreJoinViews.
export function TeleconsultPhysicalView({
  mode = "patient",
  appointment,
  doctorName = "Dr. Meera Sharma",
  doctorSpecialty = "General Physician",
  doctorAvatarId = "meera",
  patientName = "Siddhant Angane",
  patientCode = "P00128",
  onReschedule,
  onCancel,
  cancelBusy = false,
  onViewEhr,
  onGenerateRx,
  onEndConsultation,
  notesValue = "",
  onNotesChange,
  onSaveNotes,
  savingNote = false,
  noteStatus = "",
  headerExtra,
}) {
  const dateDisplay = appointment?.dateLabel || "Today";
  const timeDisplay = appointment?.timeSlot || "11:00 AM – 11:30 AM";
  const clinicDisplay =
    appointment?.clinicAddress || appointment?.clinicName || "Apollo Clinic, Andheri West, Mumbai";
  const queueText = appointment?.isWaitlisted
    ? `Waitlist #${appointment?.queuePosition || 2}`
    : `Queue #${appointment?.queuePosition || 1} (Confirmed)`;

  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <div
        className="vb-card"
        style={{
          flex: 1,
          minHeight: 0,
          display: "grid",
          gridTemplateColumns: "0.95fr 1.65fr",
          overflow: "hidden",
        }}
      >
        {/* Left Aqua Summary Card */}
        <div
          style={{
            background: "linear-gradient(180deg, #effafc 0%, #f5fbfe 100%)",
            borderRight: "1px solid #e1eff7",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "#e0f2fe",
                color: "#0369a1",
                borderRadius: 9999,
                padding: "0.28rem 0.78rem",
                fontSize: "0.76rem",
                fontWeight: 700,
                marginBottom: "0.85rem",
              }}
            >
              <Building2 size={13} /> Physical Consultation
            </span>

            <h2 style={{ fontSize: "1.25rem", color: "#0C2454", lineHeight: 1.25, marginBottom: "0.9rem" }}>
              {mode === "doctor"
                ? `In-Clinic Visit · ${patientName}`
                : `In-Clinic Visit with ${doctorName}`}
            </h2>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
              <DoctorAvatar
                id={mode === "doctor" ? "siddhant" : doctorAvatarId}
                name={mode === "doctor" ? patientName : doctorName}
                size={54}
                rounded="50%"
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: "0.98rem", color: "#0C2454" }}>
                  {mode === "doctor" ? patientName : doctorName}
                </div>
                <div style={{ fontSize: "0.8rem", color: "#0284c7", fontWeight: 600 }}>
                  {mode === "doctor" ? `Patient ID: ${patientCode}` : doctorSpecialty}
                </div>
              </div>
            </div>

            <div
              style={{
                borderTop: "1px solid #d9ecf5",
                paddingTop: "0.85rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.55rem",
                fontSize: "0.82rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.4rem" }}>
                <span style={{ color: "#526a88" }}>Appointment #</span>
                <strong style={{ color: "#0C2454", display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Hash size={13} color="#0a8d86" /> Appt #{appointment?.appointmentNumber || 1}
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.4rem" }}>
                <span style={{ color: "#526a88" }}>Appointment Date</span>
                <strong style={{ color: "#0C2454" }}>{dateDisplay}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.4rem" }}>
                <span style={{ color: "#526a88" }}>Scheduled Time</span>
                <strong style={{ color: "#0C2454" }}>{timeDisplay}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.4rem" }}>
                <span style={{ color: "#526a88" }}>Reach Clinic By</span>
                <strong style={{ color: "#0b848c" }}>{appointment?.estimatedReachTime || "15 min prior"}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.4rem" }}>
                <span style={{ color: "#526a88" }}>Queue Status</span>
                <strong style={{ color: "#15803d" }}>{queueText}</strong>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
            {mode === "patient" && (onReschedule || onCancel) && (
              <div style={{ display: "flex", gap: "0.5rem" }}>
                {onReschedule && (
                  <button
                    type="button"
                    className="vb-btn-outline-rect"
                    style={{ flex: 1, justifyContent: "center", fontSize: "0.78rem", padding: "0.42rem 0.6rem" }}
                    onClick={onReschedule}
                  >
                    <Calendar size={13} /> Reschedule
                  </button>
                )}
                {onCancel && (
                  <button
                    type="button"
                    disabled={cancelBusy}
                    className="vb-btn-outline-rect"
                    style={{
                      flex: 1,
                      justifyContent: "center",
                      fontSize: "0.78rem",
                      padding: "0.42rem 0.6rem",
                      color: "#dc2626",
                      borderColor: "#fecaca",
                    }}
                    onClick={onCancel}
                  >
                    <XCircle size={13} /> {cancelBusy ? "Cancelling..." : "Cancel"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Details Column */}
        <div
          style={{
            padding: "1.25rem 1.45rem",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "0.95rem",
            minWidth: 0,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: "#e0f2fe", color: "#0369a1", display: "grid", placeItems: "center" }}>
                <Building2 size={21} />
              </div>
              <div>
                <h1 style={{ fontSize: "1.34rem", color: "#0C2454", margin: 0 }}>This Is a Physical Consultation</h1>
                <p style={{ fontSize: "0.84rem", color: "#526a88", margin: 0 }}>
                  Booked as an in-person clinic visit — online video, audio, or chat call is not required.
                </p>
              </div>
            </div>
            {headerExtra}
          </div>

          <div
            style={{
              background: "#f6fbfe",
              border: "1px solid #deecf7",
              borderRadius: 14,
              padding: "1rem 1.1rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.55rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 7, fontWeight: 700, fontSize: "0.92rem", color: "#0C2454" }}>
              <MapPin size={16} color="#0a8d86" /> Clinic Location &amp; Arrival Instructions
            </div>
            <div style={{ fontSize: "0.88rem", color: "#1e293b", fontWeight: 600 }}>{clinicDisplay}</div>
            <div style={{ fontSize: "0.82rem", color: "#4e6785" }}>
              {mode === "doctor"
                ? `Patient ${patientName} is scheduled for an in-person consultation on ${dateDisplay} at ${timeDisplay}.`
                : `Please arrive at the clinic by ${appointment?.estimatedReachTime || "15 minutes before your slot"} for your consultation with ${doctorName}.`}
            </div>
          </div>

          {mode === "doctor" && (
            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: "0.4rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#0C2454" }}>Visit Clinical Notes</span>
                <span style={{ fontSize: "0.75rem", color: "#15803d", fontWeight: 600 }}>{noteStatus}</span>
              </div>
              <textarea
                rows={3}
                value={notesValue}
                placeholder="Add in-clinic visit notes..."
                onChange={(e) => onNotesChange?.(e.target.value)}
                style={{
                  width: "100%",
                  flex: 1,
                  border: "1px solid #d5e3ef",
                  borderRadius: 10,
                  padding: "0.6rem 0.75rem",
                  fontSize: "0.84rem",
                  resize: "none",
                }}
              />
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.65rem" }}>
            <div
              style={{
                background: "#eef5fc",
                borderRadius: 10,
                padding: "0.5rem 0.85rem",
                fontSize: "0.8rem",
                color: "#1e3a5f",
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
              }}
            >
              <Info size={14} color="#2563eb" />
              <span>Consultation type locked to Physical In-Clinic Visit from your booking.</span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
              {mode === "doctor" && onSaveNotes && (
                <button
                  type="button"
                  disabled={savingNote}
                  className="vb-btn-outline-rect"
                  onClick={onSaveNotes}
                >
                  <Save size={14} /> {savingNote ? "Saving..." : "Save Note"}
                </button>
              )}
              {onViewEhr && (
                <button type="button" className="vb-btn-outline-rect" onClick={onViewEhr}>
                  <FolderOpen size={15} /> View EHR
                </button>
              )}
              {mode === "doctor" && onGenerateRx && (
                <button type="button" className="vb-btn-primary-rect" onClick={onGenerateRx}>
                  <FilePlus2 size={15} /> Generate e-Prescription
                </button>
              )}
              {mode === "doctor" && onEndConsultation && (
                <button
                  type="button"
                  onClick={onEndConsultation}
                  style={{
                    border: "1px solid #fecaca",
                    background: "#fef2f2",
                    color: "#dc2626",
                    borderRadius: 10,
                    padding: "0.52rem 0.9rem",
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  End Consultation
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// React UI component (TeleconsultReadyView) rendering part of TeleconsultPreJoinViews.
export function TeleconsultReadyView({
  mode = "patient",
  appointment,
  selectedMode = "video",
  onJoinConsultation,
  doctorName = "Dr. Meera Sharma",
  doctorSpecialty = "General Physician",
  doctorAvatarId = "meera",
  patientName = "Siddhant Angane",
  patientCode = "P00128",
  peerInMeeting = false,
  onReschedule,
  onCancel,
  cancelBusy = false,
  onOverrideLock,
  overrideBusy = false,
  headerExtra,
}) {
  const devices = useLiveDeviceCheck();
  const dateDisplay = appointment?.dateLabel || "Today";
  const timeDisplay = appointment?.timeSlot || "11:00 AM – 11:30 AM";
  const clinicDisplay = appointment?.clinicAddress || appointment?.clinicName || "Apollo Clinic, Andheri West, Mumbai";
  const bookedOption = MODE_OPTIONS.find((opt) => opt.id === selectedMode) || MODE_OPTIONS[1];
  const BookedIcon = bookedOption.icon;

  const modeCards = (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "0.85rem",
        padding: "0.95rem 1.1rem",
        borderRadius: 14,
        border: "2px solid #0a8d86",
        background: "#f4fcfb",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: 12,
            background: bookedOption.iconBg,
            color: bookedOption.iconColor,
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
          }}
        >
          <BookedIcon size={22} />
        </div>
        <div>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#0b848c", textTransform: "uppercase", letterSpacing: "0.03em" }}>
            Booked Consultation Type
          </div>
          <div style={{ fontWeight: 700, fontSize: "1.02rem", color: "#0C2454" }}>{bookedOption.title}</div>
          <div style={{ fontSize: "0.78rem", color: "#526a88" }}>{bookedOption.subtitle}</div>
        </div>
      </div>
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 5,
          background: "#0a8d86",
          color: "#ffffff",
          borderRadius: 9999,
          padding: "0.28rem 0.72rem",
          fontSize: "0.74rem",
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        <Check size={13} strokeWidth={3} /> Confirmed Mode
      </span>
    </div>
  );

  const deviceCheckBox = (
    <div
      style={{
        background: "#f6fbfe",
        border: "1px solid #deecf7",
        borderRadius: 14,
        padding: "0.78rem 1rem",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.55rem" }}>
        <span style={{ width: 28, height: 28, borderRadius: "50%", background: "#d8f5f1", color: "#0a8d86", display: "grid", placeItems: "center" }}>
          <ShieldCheck size={16} />
        </span>
        <div>
          <div style={{ fontWeight: 700, fontSize: "0.86rem", color: "#0C2454" }}>Device Check</div>
          <div style={{ fontSize: "0.73rem", color: "#526a88" }}>
            Camera, microphone and internet readiness verified before joining.
          </div>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.65rem", paddingTop: "0.45rem", borderTop: "1px solid #e3eef6" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
          <Camera size={16} color="#1d4ed8" />
          <div>
            <div style={{ fontSize: "0.74rem", color: "#526a88" }}>Camera</div>
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: devices.cameraOk ? "#15803d" : "#b45309", display: "inline-flex", alignItems: "center", gap: 4 }}>
              <CheckCircle2 size={12} /> {devices.camera}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", borderLeft: "1px solid #e3eef6", paddingLeft: "0.65rem" }}>
          <Mic size={16} color="#1d4ed8" />
          <div>
            <div style={{ fontSize: "0.74rem", color: "#526a88" }}>Microphone</div>
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: devices.micOk ? "#15803d" : "#b45309", display: "inline-flex", alignItems: "center", gap: 4 }}>
              <CheckCircle2 size={12} /> {devices.microphone}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", borderLeft: "1px solid #e3eef6", paddingLeft: "0.65rem" }}>
          <Wifi size={16} color="#1d4ed8" />
          <div>
            <div style={{ fontSize: "0.74rem", color: "#526a88" }}>Internet</div>
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: devices.netOk ? "#15803d" : "#dc2626", display: "inline-flex", alignItems: "center", gap: 4 }}>
              <CheckCircle2 size={12} /> {devices.internet}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (mode === "doctor") {
    return (
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: "0.85rem", overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
            <div style={{ width: 40, height: 40, borderRadius: 11, background: "#2563eb", color: "#fff", display: "grid", placeItems: "center" }}>
              <Video size={20} />
            </div>
            <div>
              <h1 className="vb-page-title" style={{ marginBottom: 1 }}>Consultation Ready to Join</h1>
              <p className="vb-page-subtitle">Patient is ready for the scheduled consultation session.</p>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
            {headerExtra}
            <div style={{ background: "#dcfce7", color: "#0f766e", borderRadius: 12, padding: "0.42rem 0.85rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
              {appointment?.lockOverridden ? <Unlock size={16} /> : <Clock size={16} />}
              <div>
                <div style={{ fontSize: "0.86rem", fontWeight: 800, lineHeight: 1.1 }}>
                  {appointment?.lockOverridden ? "Lock Overridden · Open" : "Session Open"}
                </div>
                <div style={{ fontSize: "0.68rem" }}>{timeDisplay}</div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "1.65fr 0.95fr", gap: "0.95rem", overflow: "hidden" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", minHeight: 0, justifyContent: "space-between" }}>
            <div className="vb-card" style={{ overflow: "hidden" }}>
              <div style={{ background: "#dcfce7", padding: "0.45rem 0.95rem", display: "flex", alignItems: "center", gap: 6, color: "#0f766e", fontWeight: 700, fontSize: "0.84rem" }}>
                <CheckCircle2 size={15} /> Patient Readiness
              </div>
              <div style={{ padding: "0.85rem 1rem", display: "grid", gridTemplateColumns: "1fr 1.15fr", gap: "0.85rem", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <div style={{ position: "relative" }}>
                    <DoctorAvatar id="siddhant" name={patientName} size={58} rounded="50%" />
                    <span style={{ position: "absolute", right: 2, bottom: 2, width: 12, height: 12, borderRadius: "50%", background: "#22c55e", border: "2px solid #fff" }} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "1rem", color: "#0C2454" }}>{patientName}</div>
                    <div style={{ fontSize: "0.77rem", color: "#526a88", marginBottom: 4 }}>Patient ID: {patientCode}</div>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#dcfce7", color: "#15803d", fontSize: "0.72rem", fontWeight: 700, borderRadius: 9999, padding: "0.18rem 0.55rem" }}>
                      <CheckCircle2 size={11} /> Ready to join
                    </span>
                  </div>
                </div>
                <div style={{ borderLeft: "1px solid #e3eef6", paddingLeft: "0.85rem", display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.8rem" }}>
                  <div><strong style={{ color: "#0C2454" }}>Appointment Date:</strong> <span style={{ color: "#4e6785" }}>{dateDisplay}</span></div>
                  <div><strong style={{ color: "#0C2454" }}>Scheduled Time:</strong> <span style={{ color: "#4e6785" }}>{timeDisplay}</span></div>
                  <div><strong style={{ color: "#0C2454" }}>Clinic:</strong> <span style={{ color: "#4e6785" }}>{clinicDisplay}</span></div>
                </div>
              </div>
            </div>

            <div className="vb-card" style={{ padding: "0.85rem 1rem" }}>
              <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#0C2454", marginBottom: "0.55rem" }}>
                Consultation Mode
              </div>
              {modeCards}
            </div>

            {deviceCheckBox}
          </div>

          <div className="vb-card" style={{ padding: "1.15rem", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", textAlign: "center" }}>
            <div style={{ alignSelf: "flex-start", fontSize: "0.86rem", fontWeight: 700, color: "#0C2454", display: "flex", alignItems: "center", gap: 6 }}>
              <Info size={15} color="#2563eb" /> Session Overview
            </div>
            <LaptopConsultIllustration />
            <div>
              <h3 style={{ fontSize: "1.12rem", color: "#0C2454", marginBottom: 4 }}>
                {peerInMeeting ? `${patientName} is in the meeting room` : "Consultation Room Ready"}
              </h3>
              <p style={{ fontSize: "0.82rem", color: "#526a88", margin: 0 }}>
                {peerInMeeting
                  ? "Click Join Consultation below to enter the room and connect live."
                  : "Join the shared room anytime — media connects automatically once both parties enter."}
              </p>
            </div>
            <button
              type="button"
              onClick={onJoinConsultation}
              style={{
                width: "100%",
                border: "none",
                borderRadius: 9999,
                padding: "0.78rem 1.2rem",
                background: "linear-gradient(90deg, #0b8c85 0%, #097671 100%)",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "0.95rem",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                cursor: "pointer",
                boxShadow: "0 8px 20px rgba(10, 141, 134, 0.25)",
              }}
            >
              <Video size={17} /> Join Consultation <ArrowRight size={17} />
            </button>
            <div style={{ width: "100%", background: "#eef5fc", borderRadius: 10, padding: "0.55rem 0.75rem", fontSize: "0.78rem", color: "#1e3a5f", display: "flex", alignItems: "center", gap: 7, textAlign: "left" }}>
              <Info size={14} color="#2563eb" style={{ flexShrink: 0 }} />
              <span>Ensure a stable internet connection for a smooth consultation.</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Patient Ready-to-Start Reference View (c7c6ce58...png)
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <div
        className="vb-card"
        style={{
          flex: 1,
          minHeight: 0,
          display: "grid",
          gridTemplateColumns: "0.9fr 1.7fr",
          overflow: "hidden",
        }}
      >
        {/* Left Aqua Appointment Summary Column */}
        <div
          style={{
            background: "linear-gradient(180deg, #effafc 0%, #f5fbfe 100%)",
            borderRight: "1px solid #e1eff7",
            padding: "1.15rem 1.25rem",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "#dcfce7", color: "#0f766e", borderRadius: 9999, padding: "0.26rem 0.72rem", fontSize: "0.76rem", fontWeight: 700, marginBottom: "0.75rem" }}>
              <Calendar size={13} /> Appointment Ready
            </span>
            <h2 style={{ fontSize: "1.22rem", color: "#0C2454", lineHeight: 1.25, marginBottom: "0.85rem" }}>
              Your Consultation with {doctorName}
            </h2>
            <div style={{ display: "flex", alignItems: "center", gap: "0.7rem", marginBottom: "0.95rem" }}>
              <div style={{ position: "relative" }}>
                <DoctorAvatar id={doctorAvatarId} name={doctorName} size={54} rounded="50%" />
                <span style={{ position: "absolute", right: 2, bottom: 2, width: 11, height: 11, borderRadius: "50%", background: "#22c55e", border: "2px solid #fff" }} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: "0.96rem", color: "#0C2454" }}>{doctorName}</div>
                <div style={{ fontSize: "0.8rem", color: "#0284c7", fontWeight: 600 }}>{doctorSpecialty}</div>
              </div>
            </div>

            <div style={{ borderTop: "1px solid #d9ecf5", paddingTop: "0.8rem", display: "flex", flexDirection: "column", gap: "0.52rem", fontSize: "0.81rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.4rem" }}>
                <span style={{ color: "#526a88" }}>Appointment Date</span>
                <strong style={{ color: "#0C2454" }}>{dateDisplay}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.4rem" }}>
                <span style={{ color: "#526a88" }}>Scheduled Time</span>
                <strong style={{ color: "#0C2454" }}>{timeDisplay}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.4rem", alignItems: "flex-start" }}>
                <span style={{ color: "#526a88", flexShrink: 0 }}>Clinic Address</span>
                <strong style={{ color: "#0C2454", textAlign: "right", fontSize: "0.78rem" }}>{clinicDisplay}</strong>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.65rem" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#0b848c", fontSize: "0.82rem", fontWeight: 700 }}>
              <ShieldCheck size={17} /> Your health is our priority
            </div>
            {(onReschedule || onCancel) && (
              <div style={{ display: "flex", gap: "0.45rem", width: "100%" }}>
                {onReschedule && (
                  <button type="button" className="vb-btn-outline-rect" style={{ flex: 1, justifyContent: "center", fontSize: "0.75rem", padding: "0.35rem 0.5rem" }} onClick={onReschedule}>
                    Reschedule
                  </button>
                )}
                {onCancel && (
                  <button
                    type="button"
                    disabled={cancelBusy}
                    className="vb-btn-outline-rect"
                    style={{ flex: 1, justifyContent: "center", fontSize: "0.75rem", padding: "0.35rem 0.5rem", color: "#dc2626", borderColor: "#fecaca" }}
                    onClick={onCancel}
                  >
                    {cancelBusy ? "..." : "Cancel"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Mode Selection + Device Check + Join Button */}
        <div style={{ padding: "1.15rem 1.35rem", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "0.85rem", minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: "#e0edff", color: "#2563eb", display: "grid", placeItems: "center" }}>
                <Video size={19} />
              </div>
              <div>
                <h1 style={{ fontSize: "1.32rem", color: "#0C2454", margin: 0 }}>Consultation Ready to Start</h1>
                <p style={{ fontSize: "0.82rem", color: "#526a88", margin: 0 }}>
                  {peerInMeeting
                    ? `${doctorName} is already in the meeting room — click Join Consultation to connect.`
                    : "Review your booked consultation details and join the shared room anytime."}
                </p>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              {headerExtra}
              <div style={{ background: "#dcfce7", color: "#0f766e", borderRadius: 12, padding: "0.38rem 0.85rem", display: "flex", alignItems: "center", gap: 6 }}>
                <Clock size={15} />
                <div>
                  <div style={{ fontSize: "0.84rem", fontWeight: 800, lineHeight: 1.1 }}>Ready Now</div>
                  <div style={{ fontSize: "0.68rem" }}>{timeDisplay}</div>
                </div>
              </div>
            </div>
          </div>

          {modeCards}

          {deviceCheckBox}

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.55rem" }}>
            <button
              type="button"
              onClick={onJoinConsultation}
              style={{
                width: "min(440px, 100%)",
                border: "none",
                borderRadius: 9999,
                padding: "0.78rem 1.4rem",
                background: "linear-gradient(90deg, #0b8c85 0%, #097671 100%)",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "0.96rem",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                cursor: "pointer",
                boxShadow: "0 8px 20px rgba(10, 141, 134, 0.25)",
              }}
            >
              <Video size={18} /> Join Consultation <ArrowRight size={18} />
            </button>
            <div style={{ width: "min(440px, 100%)", background: "#eef5fc", borderRadius: 10, padding: "0.45rem 0.8rem", fontSize: "0.77rem", color: "#1e3a5f", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
              <Info size={14} color="#2563eb" />
              <span>Make sure you are in a quiet place with a stable internet connection.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
