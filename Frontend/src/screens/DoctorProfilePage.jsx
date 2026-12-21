"use client";

// Technology: React & Doctor Profile Management (3-Tier Consultation Fees & Verification)
import { useEffect, useRef, useState } from "react";
import {
  Stethoscope,
  Award,
  Settings,
  ShieldCheck,
  Camera,
  Pencil,
  Mail,
  Phone,
  MapPin,
  BadgeCheck,
  Clock,
  Languages,
  IndianRupee,
  GraduationCap,
  CalendarCheck,
  Lock,
  Download,
  CheckCircle2,
  Star,
  User,
  X,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { ProfileFormSkeleton } from "../components/Skeleton";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { readAndResizeAvatar } from "../utils/resizeAvatar";

const DEFAULT_DOCTOR_PROFILE = {
  name: "Dr. Meera Sharma",
  email: "meera.sharma@vitabridge.in",
  phone: "+91 98201 11223",
  specialty: "General Physician",
  licenseNumber: "MH-MMC-2016-48291",
  clinic: "Apollo Clinic, Andheri",
  city: "Mumbai, Maharashtra",
  fee: 500,
  physicalFee: 700,
  videoFee: 500,
  chatFee: 300,
  availability: "Today",
  consultationHours: "Mon–Sat · 9:30 AM – 6:30 PM",
  languages: ["English", "Hindi", "Marathi"],
  qualifications: "MBBS, MD (General Medicine)",
  experienceYears: "9 Years",
  facilityType: "Clinic",
  insuranceAccepted: true,
  rating: 4.8,
  reviewsLabel: "1.2k reviews",
  bio: "Dedicated General Physician focused on preventive care, chronic condition management, and seamless telemedicine consultations.",
  preferences: {
    emailNotifications: true,
    teleconsultAlerts: true,
    twoFactorEnabled: true,
    autoSignPrescriptions: true,
  },
};

// React UI component (DoctorProfilePage) rendering part of DoctorProfilePage.
export function DoctorProfilePage({ defaultTab = "personal" }) {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState(DEFAULT_DOCTOR_PROFILE);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [avatarUrl, setAvatarUrl] = useState(
    user?.profilePhoto?.url || "/images/doctor-meera.jpg"
  );
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [editingPractice, setEditingPractice] = useState(false);
  const [editingCredentials, setEditingCredentials] = useState(false);

  const [personalForm, setPersonalForm] = useState(DEFAULT_DOCTOR_PROFILE);
  const [practiceForm, setPracticeForm] = useState({
    physicalFee: DEFAULT_DOCTOR_PROFILE.physicalFee,
    videoFee: DEFAULT_DOCTOR_PROFILE.videoFee,
    chatFee: DEFAULT_DOCTOR_PROFILE.chatFee,
    availability: DEFAULT_DOCTOR_PROFILE.availability,
    consultationHours: DEFAULT_DOCTOR_PROFILE.consultationHours,
    languagesText: DEFAULT_DOCTOR_PROFILE.languages.join(", "),
  });
  const [feeError, setFeeError] = useState("");
  const [doctorReviews, setDoctorReviews] = useState([]);
  const [credentialsForm, setCredentialsForm] = useState({
    qualifications: DEFAULT_DOCTOR_PROFILE.qualifications,
    experienceYears: DEFAULT_DOCTOR_PROFILE.experienceYears,
    facilityType: DEFAULT_DOCTOR_PROFILE.facilityType,
    insuranceAccepted: DEFAULT_DOCTOR_PROFILE.insuranceAccepted,
    bio: DEFAULT_DOCTOR_PROFILE.bio,
  });

  const [passwordModal, setPasswordModal] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pwError, setPwError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    api
      .getDoctorProfile(user?.email || "meera@vitabridge.in")
      .then((res) => {
        if (!res.data) return;
        const raw = res.data;
        const qualString =
          raw.qualificationsText ||
          (Array.isArray(raw.qualifications)
            ? raw.qualifications.map((q) => q.degree || q).filter(Boolean).join(", ")
            : raw.qualifications) ||
          DEFAULT_DOCTOR_PROFILE.qualifications;
        const expString =
          typeof raw.experienceYears === "number"
            ? `${raw.experienceYears} Years`
            : raw.experienceYears || DEFAULT_DOCTOR_PROFILE.experienceYears;
        const merged = {
          ...DEFAULT_DOCTOR_PROFILE,
          ...raw,
          licenseNumber: raw.registrationNumber || raw.licenseNumber || DEFAULT_DOCTOR_PROFILE.licenseNumber,
          qualifications: qualString,
          experienceYears: expString,
          preferences: {
            ...DEFAULT_DOCTOR_PROFILE.preferences,
            ...(raw.preferences || {}),
          },
        };
        setProfile(merged);
        setPersonalForm(merged);
        if (raw.profilePhoto?.url) {
          setAvatarUrl(raw.profilePhoto.url);
          updateUser({ profilePhoto: raw.profilePhoto });
        }
        setPracticeForm({
          physicalFee: merged.physicalFee ?? merged.fees?.physical ?? 700,
          videoFee: merged.videoFee ?? merged.fees?.video ?? merged.fee ?? 500,
          chatFee: merged.chatFee ?? merged.fees?.chat ?? 300,
          availability: merged.availability || "Today",
          consultationHours: merged.consultationHours || "Mon–Sat · 9:30 AM – 6:30 PM",
          languagesText: (merged.languages || ["English", "Hindi"]).join(", "),
        });
        setCredentialsForm({
          qualifications: merged.qualifications,
          experienceYears: merged.experienceYears,
          facilityType: merged.facilityType || "Clinic",
          insuranceAccepted: merged.insuranceAccepted ?? true,
          bio: merged.bio || DEFAULT_DOCTOR_PROFILE.bio,
        });
      })
      .catch(() => {})
      .finally(() => setLoadingProfile(false));
  }, [user?.email]);

  useEffect(() => {
    if (!profile.name) return;
    api
      .getDoctorReviews(profile.name)
      .then((res) => setDoctorReviews(res.data?.reviews || []))
      .catch(() => {});
  }, [profile.name]);

  // Displays a temporary green profile-saved confirmation banner.
  function showSuccess(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  // Flattens nested doctor user, clinic, and fee structures into UI form state.
  function normalizeDoctorResponse(raw, fallback) {
    const qualString =
      raw.qualificationsText ||
      (Array.isArray(raw.qualifications)
        ? raw.qualifications.map((q) => q.degree || q).filter(Boolean).join(", ")
        : raw.qualifications) ||
      fallback.qualifications;
    const expString =
      typeof raw.experienceYears === "number"
        ? `${raw.experienceYears} Years`
        : raw.experienceYears || fallback.experienceYears;
    return {
      ...fallback,
      ...raw,
      licenseNumber: raw.registrationNumber || raw.licenseNumber || fallback.licenseNumber,
      qualifications: qualString,
      experienceYears: expString,
    };
  }

  // Saves personal details (name, contact, address, avatar) to the backend profile API.
  async function savePersonalInfo(e) {
    e.preventDefault();
    const payload = {
      email: personalForm.email,
      name: personalForm.name,
      phone: personalForm.phone,
      specialty: personalForm.specialty,
      registrationNumber: personalForm.licenseNumber,
      clinic: personalForm.clinic,
      city: personalForm.city,
    };
    const res = await api.updateDoctorProfile(payload).catch(() => ({ data: payload }));
    setProfile((prev) => normalizeDoctorResponse(res.data, prev));
    setEditingPersonal(false);
    showSuccess("Doctor profile updated!");
  }

  // Saves doctor clinic address, hours, and validated 3-tier mode fees.
  async function savePracticeInfo(e) {
    e.preventDefault();
    setFeeError("");
    const pFee = Number(practiceForm.physicalFee);
    const vFee = Number(practiceForm.videoFee);
    const cFee = Number(practiceForm.chatFee);
    if (!(pFee > vFee && vFee > cFee && cFee > 0)) {
      setFeeError("Physical fee must be greater than Video fee, and Video fee must be greater than Chat fee (Physical > Video > Chat).");
      return;
    }

    const languages = practiceForm.languagesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const payload = {
      email: profile.email,
      physicalFee: pFee,
      videoFee: vFee,
      chatFee: cFee,
      fee: vFee,
      availability: practiceForm.availability,
      consultationHours: practiceForm.consultationHours,
      languages,
    };
    try {
      const res = await api.updateDoctorProfile(payload);
      setProfile((prev) => normalizeDoctorResponse(res.data, prev));
      setEditingPractice(false);
      showSuccess("Consultation fees & schedule updated!");
    } catch (err) {
      setFeeError(err.message || "Could not update consultation fees.");
    }
  }

  // Saves doctor medical registration council, license number, and digital signature URL.
  async function saveCredentialsInfo(e) {
    e.preventDefault();
    const numericYears = parseInt(String(credentialsForm.experienceYears), 10);
    const payload = {
      email: profile.email,
      qualifications: credentialsForm.qualifications,
      experienceYears: Number.isNaN(numericYears) ? 0 : numericYears,
      bio: credentialsForm.bio,
    };
    const res = await api.updateDoctorProfile(payload).catch(() => ({ data: payload }));
    setProfile((prev) => normalizeDoctorResponse(res.data, prev));
    setEditingCredentials(false);
    showSuccess("Credentials & bio saved!");
  }

  // Updates and saves notification, privacy, or prescribing preference toggles.
  async function togglePreference(key) {
    const nextPrefs = {
      ...profile.preferences,
      [key]: !profile.preferences[key],
    };
    setProfile((prev) => ({ ...prev, preferences: nextPrefs }));
    await api.updateDoctorProfile({ lookupName: profile.name, preferences: nextPrefs }).catch(() => {});
    showSuccess("Preferences saved!");
  }

  // Validates password match rules and requests a password update from the auth API.
  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPwError("");
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError("New passwords do not match.");
      return;
    }
    try {
      await api.changePassword({
        email: user?.role === "doctor" && user?.email ? user.email : "meera@vitabridge.in",
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPasswordModal(false);
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      showSuccess("Password changed successfully!");
    } catch (err) {
      setPwError(err.message);
    }
  }

  // Exports the user's profile and record JSON as a downloadable local file.
  function handleDownloadData() {
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "vitabridge-doctor-profile.json";
    link.click();
    URL.revokeObjectURL(url);
    showSuccess("Downloaded your doctor profile archive.");
  }

  useEffect(() => {
    if (user?.profilePhoto?.url) {
      setAvatarUrl(user.profilePhoto.url);
    }
  }, [user?.profilePhoto?.url]);

  // Resizes a selected profile image client-side and updates user avatar state.
  async function handleAvatarSelect(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await readAndResizeAvatar(file);
      const nextPhoto = { url: dataUrl, publicId: "uploaded" };
      setAvatarUrl(dataUrl);
      updateUser({ profilePhoto: nextPhoto });
      const res = await api
        .updateDoctorProfile({ email: profile.email, profilePhoto: nextPhoto })
        .catch(() => null);
      if (res?.data?.profilePhoto?.url) {
        updateUser({ profilePhoto: res.data.profilePhoto });
      }
      showSuccess("Profile photo updated!");
    } catch (err) {
      showSuccess(err.message || "Could not update profile photo.");
    }
  }

  const filledFields = [
    profile.name,
    profile.email,
    profile.phone,
    profile.specialty,
    profile.licenseNumber,
    profile.clinic,
    profile.qualifications,
    profile.consultationHours,
  ].filter((v) => v && String(v).trim() !== "").length;
  const completeness = Math.min(100, Math.round((filledFields / 8) * 100));

  return (
    <PortalLayout mode="doctor">
      {/* Top Banner */}
      <div
        style={{
          position: "relative",
          borderRadius: 16,
          padding: "0.8rem 1.4rem",
          marginBottom: "0.75rem",
          background: "linear-gradient(95deg, #eff8fc 0%, #d4f1f5 52%, #aee5ec 100%)",
          border: "1px solid #d4eaf3",
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        <div style={{ position: "relative", zIndex: 2 }}>
          <h1 className="vb-page-title" style={{ fontSize: "1.6rem" }}>Doctor Profile</h1>
          <p className="vb-page-subtitle" style={{ fontSize: "0.88rem", color: "#2b4670" }}>
            Manage your clinical credentials, schedule, and account settings
          </p>
        </div>

        <svg
          width="360"
          height="96"
          viewBox="0 0 360 96"
          fill="none"
          style={{ position: "absolute", right: 16, top: "50%", transform: "translateY(-50%)", opacity: 0.75 }}
          aria-hidden="true"
        >
          <path
            d="M0 54 H115 L126 36 L138 72 L151 18 L164 84 L177 45 L189 54 H222 L232 38 L244 70 L256 22 L268 78 L280 54 H305"
            stroke="#1cb0ba"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M324 72 C324 72 296 55 296 36 C296 25 304 17 314 17 C319 17 323 20 324 24 C325 20 329 17 334 17 C344 17 352 25 352 36 C352 55 324 72 324 72 Z"
            stroke="#1cb0ba"
            strokeWidth="3"
            fill="rgba(255,255,255,0.22)"
          />
        </svg>
      </div>

      {toast && (
        <div
          style={{
            background: "#dcfce7",
            border: "1px solid #86efac",
            color: "#166534",
            padding: "0.7rem 1rem",
            borderRadius: 12,
            marginBottom: "1rem",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <CheckCircle2 size={18} /> {toast}
        </div>
      )}

      {/* Main Two-Column Grid */}
      {loadingProfile ? (
        <ProfileFormSkeleton />
      ) : (
      <div className="vb-profile-layout" style={{ minHeight: 0, maxHeight: "100%", alignItems: "start" }}>
        {/* Left Profile Card */}
        <div className="vb-card" style={{ padding: "1.45rem 1.15rem 1.25rem", textAlign: "center", borderRadius: 18, display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <div>
            <div style={{ position: "relative", width: 124, height: 124, margin: "0 auto 0.85rem" }}>
              <img
                src={avatarUrl}
                alt={profile.name}
                style={{
                  width: 124,
                  height: 124,
                  borderRadius: "50%",
                  objectFit: "cover",
                  objectPosition: "top center",
                  border: "4px solid #ffffff",
                  boxShadow: "0 8px 24px rgba(12, 36, 84, 0.12)",
                }}
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={handleAvatarSelect}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload doctor photo"
                style={{
                  position: "absolute",
                  right: 4,
                  bottom: 4,
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  border: "1px solid #d5e3ef",
                  background: "#ffffff",
                  color: "#0C2454",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  boxShadow: "0 3px 10px rgba(12,36,84,0.14)",
                }}
              >
                <Camera size={17} />
              </button>
            </div>

            <h2 style={{ fontSize: "1.22rem", fontWeight: 800, marginBottom: "0.45rem" }}>
              {profile.name}
            </h2>

            <div style={{ marginBottom: "0.55rem" }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  background: "#dcf3f4",
                  color: "#0b7b84",
                  fontWeight: 700,
                  fontSize: "0.84rem",
                  padding: "0.3rem 0.95rem",
                  borderRadius: 9999,
                }}
              >
                <Stethoscope size={14} /> Doctor
              </span>
            </div>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                fontSize: "0.84rem",
                color: "#3d5575",
              }}
            >
              <Star size={14} fill="#f59e0b" color="#f59e0b" />
              <strong>{profile.rating}</strong>
              <span>({profile.reviewsLabel})</span>
            </div>
          </div>

          <div>
            <div style={{ textAlign: "left", marginBottom: "0.9rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem", marginBottom: "0.4rem" }}>
                <span style={{ color: "#274166", fontWeight: 500 }}>Profile Completeness</span>
                <strong style={{ color: "#0C2454" }}>{completeness}%</strong>
              </div>
              <div style={{ height: 9, borderRadius: 9999, background: "#e5eff7", overflow: "hidden" }}>
                <div
                  style={{
                    width: `${completeness}%`,
                    height: "100%",
                    borderRadius: 9999,
                    background: "linear-gradient(90deg, #0b848c 0%, #16b3ac 100%)",
                  }}
                />
              </div>
            </div>

            <div
              style={{
                background: "#e9f7f6",
                border: "1px solid #cdebe8",
                borderRadius: 14,
                padding: "0.78rem 0.85rem",
                display: "flex",
                alignItems: "center",
                gap: "0.6rem",
                textAlign: "left",
                fontSize: "0.78rem",
                color: "#1e3a6e",
                lineHeight: 1.35,
              }}
            >
              <ShieldCheck size={20} color="#0b848c" style={{ flexShrink: 0 }} />
              <span>Verified clinician · Role-based EHR access enabled.</span>
            </div>
          </div>
        </div>

        {/* Right Tabs + Details */}
        <div style={{ display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}>
          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", marginBottom: "0.75rem", flexShrink: 0 }}>
            {[
              { id: "personal", label: "Personal Info", icon: User },
              { id: "credentials", label: "Credentials & Practice", icon: Award },
              { id: "account", label: "Account Settings", icon: Settings },
              { id: "privacy", label: "Privacy & Security", icon: ShieldCheck },
            ].map((t) => {
              const Icon = t.icon;
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.45rem",
                    padding: "0.58rem 1.05rem",
                    borderRadius: 10,
                    border: isActive ? "none" : "1px solid #d8e7f3",
                    background: isActive ? "linear-gradient(90deg, #087a84 0%, #0e9699 100%)" : "#edf4fb",
                    color: isActive ? "#ffffff" : "#0C2454",
                    fontWeight: 600,
                    fontSize: "0.86rem",
                    cursor: "pointer",
                    boxShadow: isActive ? "0 4px 12px rgba(11,132,140,0.22)" : "none",
                  }}
                >
                  <Icon size={16} /> {t.label}
                </button>
              );
            })}
          </div>

          {activeTab === "personal" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", flex: 1, minHeight: 0, overflow: "hidden" }}>
              {/* Personal & Clinical Info Card */}
              <div className="vb-card" style={{ padding: "0.95rem 1.15rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.65rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                    <Stethoscope size={20} color="#0b848c" />
                    <h3 style={{ fontSize: "1.12rem" }}>Doctor Information</h3>
                  </div>
                  <button
                    type="button"
                    className="vb-btn-outline-rect"
                    style={{ borderRadius: 9999, padding: "0.35rem 0.9rem" }}
                    onClick={() => setEditingPersonal((v) => !v)}
                  >
                    <Pencil size={14} color="#0b848c" /> {editingPersonal ? "Cancel" : "Edit"}
                  </button>
                </div>

                {editingPersonal ? (
                  <form onSubmit={savePersonalInfo} className="vb-info-2col" style={{ gap: "0.9rem" }}>
                    <div>
                      <label style={{ fontSize: "0.82rem", fontWeight: 600 }}>Full Name</label>
                      <input
                        type="text"
                        value={personalForm.name}
                        onChange={(e) => setPersonalForm({ ...personalForm, name: e.target.value })}
                        style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "0.82rem", fontWeight: 600 }}>Email Address</label>
                      <input
                        type="email"
                        value={personalForm.email}
                        onChange={(e) => setPersonalForm({ ...personalForm, email: e.target.value })}
                        style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "0.82rem", fontWeight: 600 }}>Specialty</label>
                      <input
                        type="text"
                        value={personalForm.specialty}
                        onChange={(e) => setPersonalForm({ ...personalForm, specialty: e.target.value })}
                        style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "0.82rem", fontWeight: 600 }}>Phone Number</label>
                      <input
                        type="text"
                        value={personalForm.phone}
                        onChange={(e) => setPersonalForm({ ...personalForm, phone: e.target.value })}
                        style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "0.82rem", fontWeight: 600 }}>Medical License No.</label>
                      <input
                        type="text"
                        value={personalForm.licenseNumber}
                        onChange={(e) => setPersonalForm({ ...personalForm, licenseNumber: e.target.value })}
                        style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "0.82rem", fontWeight: 600 }}>Clinic / Hospital</label>
                      <input
                        type="text"
                        value={personalForm.clinic}
                        onChange={(e) => setPersonalForm({ ...personalForm, clinic: e.target.value })}
                        style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                      />
                    </div>
                    <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end" }}>
                      <button type="submit" className="vb-btn-primary-rect">Save Changes</button>
                    </div>
                  </form>
                ) : (
                  <div className="vb-info-2col">
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                      <User size={18} color="#2b557d" style={{ marginTop: 2 }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0C2454" }}>Full Name</div>
                        <div style={{ fontSize: "0.92rem", color: "#274166", marginTop: 2 }}>{profile.name}</div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                      <Mail size={18} color="#2b557d" style={{ marginTop: 2 }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0C2454" }}>Email Address</div>
                        <div style={{ fontSize: "0.92rem", color: "#274166", marginTop: 2 }}>{profile.email}</div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                      <Stethoscope size={18} color="#2b557d" style={{ marginTop: 2 }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0C2454" }}>Specialty</div>
                        <div style={{ fontSize: "0.92rem", color: "#274166", marginTop: 2 }}>{profile.specialty}</div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                      <Phone size={18} color="#2b557d" style={{ marginTop: 2 }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0C2454" }}>Phone Number</div>
                        <div style={{ fontSize: "0.92rem", color: "#274166", marginTop: 2 }}>{profile.phone}</div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                      <BadgeCheck size={18} color="#2b557d" style={{ marginTop: 2 }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0C2454" }}>Medical License No.</div>
                        <div style={{ fontSize: "0.92rem", color: "#274166", marginTop: 2 }}>{profile.licenseNumber}</div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                      <MapPin size={18} color="#2b557d" style={{ marginTop: 2, flexShrink: 0 }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0C2454" }}>Clinic / Hospital</div>
                        <div style={{ fontSize: "0.92rem", color: "#274166", marginTop: 2 }}>
                          {profile.clinic}, {profile.city}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Two-Card Row: Practice & Availability + Quick Actions */}
              <div className="vb-profile-subgrid">
                <div className="vb-card" style={{ padding: "1.2rem 1.35rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                      <Clock size={20} color="#0b848c" />
                      <h3 style={{ fontSize: "1.08rem" }}>Consultation &amp; Schedule</h3>
                    </div>
                    <button
                      type="button"
                      className="vb-btn-outline-rect"
                      style={{ borderRadius: 9999, padding: "0.32rem 0.85rem" }}
                      onClick={() => setEditingPractice((v) => !v)}
                    >
                      <Pencil size={13} color="#0b848c" /> {editingPractice ? "Cancel" : "Edit"}
                    </button>
                  </div>

                  {editingPractice ? (
                    <form onSubmit={savePracticeInfo} style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                      {feeError && (
                        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", padding: "0.45rem 0.65rem", borderRadius: 8, fontSize: "0.78rem" }}>
                          {feeError}
                        </div>
                      )}
                      <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "#075b67" }}>
                        Mode Fees (Physical &gt; Video &gt; Chat)
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.45rem" }}>
                        <div>
                          <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#526a88" }}>Physical (₹)</label>
                          <input
                            type="number"
                            min="1"
                            value={practiceForm.physicalFee}
                            onChange={(e) => setPracticeForm({ ...practiceForm, physicalFee: e.target.value })}
                            style={{ width: "100%", padding: "0.45rem 0.6rem", borderRadius: 8, border: "1px solid #cbdbe8", marginTop: 2 }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#526a88" }}>Video (₹)</label>
                          <input
                            type="number"
                            min="1"
                            value={practiceForm.videoFee}
                            onChange={(e) => setPracticeForm({ ...practiceForm, videoFee: e.target.value })}
                            style={{ width: "100%", padding: "0.45rem 0.6rem", borderRadius: 8, border: "1px solid #cbdbe8", marginTop: 2 }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#526a88" }}>Chat (₹)</label>
                          <input
                            type="number"
                            min="1"
                            value={practiceForm.chatFee}
                            onChange={(e) => setPracticeForm({ ...practiceForm, chatFee: e.target.value })}
                            style={{ width: "100%", padding: "0.45rem 0.6rem", borderRadius: 8, border: "1px solid #cbdbe8", marginTop: 2 }}
                          />
                        </div>
                      </div>
                      <input
                        type="text"
                        placeholder="Consultation Hours"
                        value={practiceForm.consultationHours}
                        onChange={(e) => setPracticeForm({ ...practiceForm, consultationHours: e.target.value })}
                        style={{ padding: "0.5rem 0.7rem", borderRadius: 8, border: "1px solid #cbdbe8" }}
                      />
                      <input
                        type="text"
                        placeholder="Languages (comma separated)"
                        value={practiceForm.languagesText}
                        onChange={(e) => setPracticeForm({ ...practiceForm, languagesText: e.target.value })}
                        style={{ padding: "0.5rem 0.7rem", borderRadius: 8, border: "1px solid #cbdbe8" }}
                      />
                      <button type="submit" className="vb-btn-primary-rect">Save Fees &amp; Schedule</button>
                    </form>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.82rem", fontSize: "0.91rem", color: "#274166" }}>
                      <div style={{ display: "flex", alignItems: "flex-start", gap: "0.7rem" }}>
                        <IndianRupee size={17} color="#2b557d" style={{ marginTop: 3 }} />
                        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                          <strong>Consultation Fees:</strong>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", fontSize: "0.8rem" }}>
                            <span style={{ background: "#e0f2fe", color: "#0369a1", padding: "0.18rem 0.55rem", borderRadius: 9999, fontWeight: 700 }}>
                              Physical: ₹{profile.physicalFee ?? profile.fees?.physical ?? 700}
                            </span>
                            <span style={{ background: "#e5f6f4", color: "#07635e", padding: "0.18rem 0.55rem", borderRadius: 9999, fontWeight: 700 }}>
                              Video: ₹{profile.videoFee ?? profile.fees?.video ?? profile.fee ?? 500}
                            </span>
                            <span style={{ background: "#eef4f8", color: "#0C2454", padding: "0.18rem 0.55rem", borderRadius: 9999, fontWeight: 700 }}>
                              Chat: ₹{profile.chatFee ?? profile.fees?.chat ?? 300}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
                        <Clock size={17} color="#2b557d" />
                        <span>{profile.consultationHours}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
                        <Languages size={17} color="#2b557d" />
                        <span>{(profile.languages || []).join(", ")}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
                        <GraduationCap size={17} color="#2b557d" />
                        <span>{profile.qualifications}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick Actions */}
                <div className="vb-card" style={{ padding: "1.2rem 1.35rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", marginBottom: "1rem" }}>
                    <CalendarCheck size={20} color="#0b848c" />
                    <h3 style={{ fontSize: "1.08rem" }}>Quick Actions</h3>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "0.7rem" }}>
                    <button
                      type="button"
                      onClick={() => setEditingPersonal(true)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "0.55rem",
                        background: "#edf4fb",
                        border: "1px solid #dce8f4",
                        borderRadius: 12,
                        padding: "0.72rem 1rem",
                        fontWeight: 600,
                        color: "#0C2454",
                        cursor: "pointer",
                      }}
                    >
                      <Pencil size={16} color="#1e3a6e" /> Update Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => setPasswordModal(true)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "0.55rem",
                        background: "#edf4fb",
                        border: "1px solid #dce8f4",
                        borderRadius: 12,
                        padding: "0.72rem 1rem",
                        fontWeight: 600,
                        color: "#0C2454",
                        cursor: "pointer",
                      }}
                    >
                      <Lock size={16} color="#1e3a6e" /> Change Password
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadData}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "0.55rem",
                        background: "#edf4fb",
                        border: "1px solid #dce8f4",
                        borderRadius: 12,
                        padding: "0.72rem 1rem",
                        fontWeight: 600,
                        color: "#0C2454",
                        cursor: "pointer",
                      }}
                    >
                      <Download size={16} color="#1e3a6e" /> Download Profile Data
                    </button>
                  </div>
                </div>
              </div>

              {/* Uploaded Patient Reviews & Ratings */}
              <div className="vb-card" style={{ padding: "1.2rem 1.35rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem", flexWrap: "wrap", gap: "0.5rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                    <Star size={20} fill="#f59e0b" color="#f59e0b" />
                    <h3 style={{ fontSize: "1.08rem" }}>Patient Reviews &amp; Ratings</h3>
                  </div>
                  <span style={{ background: "#fef3c7", color: "#92400e", padding: "0.24rem 0.7rem", borderRadius: 9999, fontWeight: 700, fontSize: "0.8rem" }}>
                    {doctorReviews.length > 0
                      ? `${(doctorReviews.reduce((s, r) => s + Number(r.rating || 5), 0) / doctorReviews.length).toFixed(1)}★ · ${doctorReviews.length} review${doctorReviews.length === 1 ? "" : "s"}`
                      : `${profile.rating}★ (${profile.reviewsLabel})`}
                  </span>
                </div>

                {doctorReviews.length === 0 ? (
                  <p style={{ fontSize: "0.86rem", color: "#526a88" }}>
                    No patient reviews uploaded yet. Reviews submitted by patients will appear here automatically.
                  </p>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0.75rem" }}>
                    {doctorReviews.map((rev) => (
                      <div
                        key={rev._id}
                        style={{
                          background: "#f8fcff",
                          border: "1px solid #e1edf5",
                          borderRadius: 12,
                          padding: "0.85rem",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                          <strong style={{ fontSize: "0.88rem", color: "#0C2454" }}>{rev.patientName}</strong>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: "0.8rem", fontWeight: 700, color: "#b45309" }}>
                            <Star size={13} fill="#f59e0b" color="#f59e0b" /> {rev.rating}.0
                          </span>
                        </div>
                        {rev.title && (
                          <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#075b67", marginBottom: 2 }}>
                            {rev.title}
                          </div>
                        )}
                        <p style={{ fontSize: "0.81rem", color: "#4a6482", lineHeight: 1.45 }}>
                          {rev.comment}
                        </p>
                        <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: 6 }}>
                          {rev.consultationMode} · {new Date(rev.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Credentials & Practice */}
          {activeTab === "credentials" && (
            <div className="vb-card" style={{ padding: "1.35rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h3>Credentials &amp; Clinical Practice</h3>
                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  onClick={() => setEditingCredentials((v) => !v)}
                >
                  <Pencil size={14} /> {editingCredentials ? "Cancel" : "Edit"}
                </button>
              </div>
              {editingCredentials ? (
                <form onSubmit={saveCredentialsInfo} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.9rem" }}>
                  <div>
                    <label style={{ fontSize: "0.84rem", fontWeight: 600 }}>Qualifications</label>
                    <input
                      type="text"
                      value={credentialsForm.qualifications}
                      onChange={(e) => setCredentialsForm({ ...credentialsForm, qualifications: e.target.value })}
                      style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "0.84rem", fontWeight: 600 }}>Experience</label>
                    <input
                      type="text"
                      value={credentialsForm.experienceYears}
                      onChange={(e) => setCredentialsForm({ ...credentialsForm, experienceYears: e.target.value })}
                      style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "0.84rem", fontWeight: 600 }}>Facility Type</label>
                    <select
                      value={credentialsForm.facilityType}
                      onChange={(e) => setCredentialsForm({ ...credentialsForm, facilityType: e.target.value })}
                      style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                    >
                      <option>Clinic</option>
                      <option>Hospital</option>
                    </select>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", paddingTop: 22 }}>
                    <input
                      type="checkbox"
                      checked={!!credentialsForm.insuranceAccepted}
                      onChange={(e) => setCredentialsForm({ ...credentialsForm, insuranceAccepted: e.target.checked })}
                    />
                    <span style={{ fontSize: "0.9rem", fontWeight: 600 }}>Insurance Accepted</span>
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label style={{ fontSize: "0.84rem", fontWeight: 600 }}>Clinical Bio</label>
                    <textarea
                      rows={3}
                      value={credentialsForm.bio}
                      onChange={(e) => setCredentialsForm({ ...credentialsForm, bio: e.target.value })}
                      style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                    />
                  </div>
                  <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end" }}>
                    <button type="submit" className="vb-btn-primary-rect">Save Credentials</button>
                  </div>
                </form>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem" }}>
                    <div><strong>Qualifications:</strong> {profile.qualifications}</div>
                    <div><strong>Experience:</strong> {profile.experienceYears}</div>
                    <div><strong>Facility Type:</strong> {profile.facilityType}</div>
                    <div><strong>Insurance Accepted:</strong> {profile.insuranceAccepted ? "Yes" : "No"}</div>
                  </div>
                  <div style={{ paddingTop: "0.5rem", borderTop: "1px solid #e6eff7", color: "#274166", lineHeight: 1.55 }}>
                    <strong>Bio:</strong> {profile.bio}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Account Settings */}
          {activeTab === "account" && (
            <div className="vb-card" style={{ padding: "1.35rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
              <h3>Account Settings</h3>
              <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                <span>Email Appointment &amp; Patient EHR Updates</span>
                <input
                  type="checkbox"
                  checked={!!profile.preferences?.emailNotifications}
                  onChange={() => togglePreference("emailNotifications")}
                />
              </label>
              <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                <span>Live Teleconsultation Ring Alerts</span>
                <input
                  type="checkbox"
                  checked={!!profile.preferences?.teleconsultAlerts}
                  onChange={() => togglePreference("teleconsultAlerts")}
                />
              </label>
            </div>
          )}

          {/* Tab 4: Privacy & Security */}
          {activeTab === "privacy" && (
            <div className="vb-card" style={{ padding: "1.35rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
              <h3>Privacy &amp; Security</h3>
              <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                <span>Two-Factor Authentication (2FA)</span>
                <input
                  type="checkbox"
                  checked={!!profile.preferences?.twoFactorEnabled}
                  onChange={() => togglePreference("twoFactorEnabled")}
                />
              </label>
              <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                <span>Auto-attach Verified Digital Signature to E-Prescriptions</span>
                <input
                  type="checkbox"
                  checked={!!profile.preferences?.autoSignPrescriptions}
                  onChange={() => togglePreference("autoSignPrescriptions")}
                />
              </label>
              <div>
                <button type="button" className="vb-btn-primary-rect" onClick={() => setPasswordModal(true)}>
                  <Lock size={15} /> Change Password
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      )}

      {/* Change Password Modal */}
      {passwordModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(12,36,84,0.42)",
            display: "grid",
            placeItems: "center",
            zIndex: 100,
          }}
          onClick={() => setPasswordModal(false)}
        >
          <form
            className="vb-card"
            style={{ width: "min(420px, 92vw)", padding: "1.5rem" }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handlePasswordSubmit}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3>Change Password</h3>
              <button
                type="button"
                onClick={() => setPasswordModal(false)}
                style={{ border: "none", background: "transparent", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>
            {pwError && (
              <div style={{ background: "#fef2f2", color: "#991b1b", padding: "0.55rem 0.75rem", borderRadius: 8, fontSize: "0.84rem", marginBottom: "0.75rem" }}>
                {pwError}
              </div>
            )}
            <input
              type="password"
              placeholder="Current Password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              style={{ width: "100%", padding: "0.6rem 0.8rem", borderRadius: 10, border: "1px solid #cbdbe8", marginBottom: "0.75rem" }}
              required
            />
            <input
              type="password"
              placeholder="New Password"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              style={{ width: "100%", padding: "0.6rem 0.8rem", borderRadius: 10, border: "1px solid #cbdbe8", marginBottom: "0.75rem" }}
              required
            />
            <input
              type="password"
              placeholder="Confirm New Password"
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              style={{ width: "100%", padding: "0.6rem 0.8rem", borderRadius: 10, border: "1px solid #cbdbe8", marginBottom: "1rem" }}
              required
            />
            <button type="submit" className="vb-btn-primary-rect" style={{ width: "100%" }}>
              Update Password
            </button>
          </form>
        </div>
      )}
    </PortalLayout>
  );
}
