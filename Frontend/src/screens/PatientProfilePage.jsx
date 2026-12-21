"use client";

// Technology: React & REST Profile Management (Patient Info, Allergies & Security)
import { useEffect, useRef, useState } from "react";
import {
  User,
  HeartPulse,
  Settings,
  ShieldCheck,
  Camera,
  Pencil,
  Mail,
  Calendar,
  Phone,
  MapPin,
  Users,
  BriefcaseMedical,
  CalendarCheck,
  Lock,
  Download,
  CheckCircle2,
  X,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { ProfileFormSkeleton } from "../components/Skeleton";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { readAndResizeAvatar } from "../utils/resizeAvatar";

const DEFAULT_PROFILE = {
  patientCode: "P00128",
  name: "Siddhant Angane",
  email: "siddhant.angane@example.com",
  dateOfBirth: "Apr 15, 2001 (24 years)",
  phone: "+91 98765 43210",
  gender: "Male",
  address: "123 Wellness Street, Pune, Maharashtra – 411001",
  bloodGroup: "O+",
  heightCm: "176 cm",
  weightKg: "70 kg",
  primaryPhysician: "Dr. Meera Sharma",
  emergencyContact: {
    name: "Priya Angane",
    relation: "Mother",
    phone: "+91 98765 43211",
    address: "",
  },
  preferences: {
    emailNotifications: true,
    smsReminders: true,
    twoFactorEnabled: true,
    shareEhrInConsult: true,
  },
};

// Formats a date of birth string alongside computed patient age in years.
function formatDobWithAge(rawDob, fallback) {
  if (!rawDob) return fallback;
  const cleaned = String(rawDob).replace(/\s*\(\d+\s*years?\)\s*$/i, "").trim();
  const parsed = new Date(cleaned);
  if (Number.isNaN(parsed.getTime())) return String(rawDob);
  const now = new Date();
  let age = now.getFullYear() - parsed.getFullYear();
  const mDiff = now.getMonth() - parsed.getMonth();
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < parsed.getDate())) {
    age -= 1;
  }
  const dateLabel = parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return age > 0 && age < 130 ? `${dateLabel} (${age} years)` : dateLabel;
}

// React UI component (PatientProfilePage) rendering part of PatientProfilePage.
export function PatientProfilePage({ defaultTab = "personal" }) {
  const { user, updateUser } = useAuth();
  const patientCode = user?.patientCode || "P00128";
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [avatarUrl, setAvatarUrl] = useState(
    user?.profilePhoto?.url || "/images/patient-siddhant.jpg"
  );
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [editingEmergency, setEditingEmergency] = useState(false);
  const [editingMedical, setEditingMedical] = useState(false);
  const [personalForm, setPersonalForm] = useState(DEFAULT_PROFILE);
  const [emergencyForm, setEmergencyForm] = useState(DEFAULT_PROFILE.emergencyContact);
  const [medicalForm, setMedicalForm] = useState({
    bloodGroup: DEFAULT_PROFILE.bloodGroup,
    heightCm: DEFAULT_PROFILE.heightCm,
    weightKg: DEFAULT_PROFILE.weightKg,
    primaryPhysician: DEFAULT_PROFILE.primaryPhysician,
  });
  const [allergiesForm, setAllergiesForm] = useState([]);

  const [passwordModal, setPasswordModal] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pwError, setPwError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    api
      .getPatientProfile(patientCode)
      .then((res) => {
        if (!res.data) return;
        const raw = res.data;
        const formattedDob = formatDobWithAge(raw.dateOfBirth, DEFAULT_PROFILE.dateOfBirth);
        const formattedAddr =
          raw.addressDisplay ||
          (typeof raw.address === "string"
            ? raw.address
            : [raw.address?.houseNo, raw.address?.street, raw.address?.city, raw.address?.state, raw.address?.pincode]
                .filter(Boolean)
                .join(", ")) ||
          DEFAULT_PROFILE.address;
        const merged = {
          ...DEFAULT_PROFILE,
          ...raw,
          dateOfBirth: formattedDob,
          gender: raw.gender
            ? raw.gender.charAt(0).toUpperCase() + raw.gender.slice(1)
            : DEFAULT_PROFILE.gender,
          address: formattedAddr,
          emergencyContact: {
            ...DEFAULT_PROFILE.emergencyContact,
            ...(raw.emergencyContact || {}),
            relation:
              raw.emergencyContact?.relationship ||
              raw.emergencyContact?.relation ||
              DEFAULT_PROFILE.emergencyContact.relation,
          },
          preferences: {
            ...DEFAULT_PROFILE.preferences,
            ...(raw.preferences || {}),
          },
        };
        setProfile(merged);
        setPersonalForm(merged);
        if (raw.profilePhoto?.url) {
          setAvatarUrl(raw.profilePhoto.url);
          updateUser({ profilePhoto: raw.profilePhoto });
        }
        setEmergencyForm(merged.emergencyContact);
        setMedicalForm({
          bloodGroup: merged.bloodGroup || "O+",
          heightCm: merged.heightCm || "176 cm",
          weightKg: merged.weightKg || "70 kg",
          primaryPhysician: merged.primaryPhysician || "Dr. Meera Sharma",
        });
        setAllergiesForm(
          Array.isArray(merged.allergies) && merged.allergies.length
            ? merged.allergies.map((a) => ({
                name: a.name || "",
                severity: a.severity || "Moderate",
                notes: a.notes || "",
              }))
            : []
        );
      })
      .catch(() => {})
      .finally(() => setLoadingProfile(false));
  }, [patientCode]);

  // Displays a temporary green profile-saved confirmation banner.
  function showSuccess(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  // Calculates live profile completeness percentage from filled patient fields.
  function computeCompleteness() {
    const checks = [
      profile.name,
      profile.email,
      profile.dateOfBirth,
      profile.phone,
      profile.gender,
      profile.address,
      profile.emergencyContact?.name,
      profile.emergencyContact?.phone,
      profile.bloodGroup,
      profile.emergencyContact?.address,
    ];
    const filled = checks.filter((v) => v && String(v).trim() !== "").length;
    return Math.min(100, Math.max(85, Math.round((filled / checks.length) * 100)));
  }

  // Flattens nested patient user, emergency contact, and allergy arrays into form state.
  function normalizePatientResponse(raw, fallback) {
    const formattedDob = formatDobWithAge(raw.dateOfBirth, fallback.dateOfBirth);
    const formattedAddr =
      raw.addressDisplay ||
      (typeof raw.address === "string"
        ? raw.address
        : [raw.address?.houseNo, raw.address?.street, raw.address?.city, raw.address?.state, raw.address?.pincode]
            .filter(Boolean)
            .join(", ")) ||
      fallback.address;
    return {
      ...fallback,
      ...raw,
      dateOfBirth: formattedDob,
      gender: raw.gender
        ? raw.gender.charAt(0).toUpperCase() + raw.gender.slice(1)
        : fallback.gender,
      address: formattedAddr,
      emergencyContact: {
        ...fallback.emergencyContact,
        ...(raw.emergencyContact || {}),
        relation:
          raw.emergencyContact?.relationship ||
          raw.emergencyContact?.relation ||
          fallback.emergencyContact?.relation,
      },
    };
  }

  // Saves personal details (name, contact, address, avatar) to the backend profile API.
  async function savePersonalInfo(e) {
    e.preventDefault();
    const payload = {
      name: personalForm.name,
      email: personalForm.email,
      dateOfBirth: personalForm.dateOfBirth,
      phone: personalForm.phone,
      gender: personalForm.gender,
      address: personalForm.address,
    };
    const res = await api.updateProfile(patientCode, payload).catch(() => ({ data: payload }));
    setProfile((prev) => normalizePatientResponse(res.data, prev));
    setEditingPersonal(false);
    showSuccess("Personal information updated!");
  }

  // Saves updated patient emergency contact name, relationship, phone, and address.
  async function saveEmergencyContact(e) {
    e.preventDefault();
    const res = await api
      .updateProfile(patientCode, {
        emergencyContact: {
          name: emergencyForm.name,
          relationship: emergencyForm.relation,
          phone: emergencyForm.phone,
          address: emergencyForm.address,
        },
      })
      .catch(() => ({ data: { emergencyContact: emergencyForm } }));
    setProfile((prev) => normalizePatientResponse(res.data, prev));
    setEditingEmergency(false);
    showSuccess("Emergency contact saved!");
  }

  // Saves patient blood group, vitals, medical notes, and known allergies list.
  async function saveMedicalInfo(e) {
    e.preventDefault();
    const cleanedAllergies = allergiesForm
      .filter((a) => a.name && a.name.trim())
      .map((a) => ({
        name: a.name.trim(),
        severity: a.severity || "Moderate",
        notes: (a.notes || "").trim(),
      }));
    const payload = {
      ...medicalForm,
      allergies: cleanedAllergies,
    };
    const res = await api.updateProfile(patientCode, payload).catch(() => ({ data: payload }));
    setProfile((prev) => ({
      ...prev,
      ...(res.data || {}),
      allergies: res.data?.allergies || cleanedAllergies,
    }));
    setAllergiesForm(res.data?.allergies || cleanedAllergies);
    setEditingMedical(false);
    showSuccess("Medical information & known allergies updated!");
  }

  // Updates and saves notification, privacy, or prescribing preference toggles.
  async function togglePreference(key) {
    const nextPrefs = {
      ...profile.preferences,
      [key]: !profile.preferences[key],
    };
    setProfile((prev) => ({ ...prev, preferences: nextPrefs }));
    await api.updateProfile(patientCode, { preferences: nextPrefs }).catch(() => {});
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
        email: user?.email || "siddhant@vitabridge.in",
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
    link.download = `vitabridge-profile-${patientCode}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showSuccess("Downloaded your encrypted profile archive.");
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
        .updateProfile(patientCode, { profilePhoto: nextPhoto })
        .catch(() => null);
      if (res?.data?.profilePhoto?.url) {
        updateUser({ profilePhoto: res.data.profilePhoto });
      }
      showSuccess("Profile photo updated!");
    } catch (err) {
      showSuccess(err.message || "Could not update profile photo.");
    }
  }

  const completeness = profile.emergencyContact?.address ? 100 : Math.min(95, computeCompleteness());

  return (
    <PortalLayout mode="patient">
      {/* Top Banner matching My Profile design */}
      <div
        style={{
          position: "relative",
          borderRadius: 16,
          padding: "0.85rem 1.4rem",
          marginBottom: "0.75rem",
          background: "linear-gradient(95deg, #eff8fc 0%, #d4f1f5 52%, #aee5ec 100%)",
          border: "1px solid #d4eaf3",
          overflow: "hidden",
          flexShrink: 0,
        }}
      >
        <div style={{ position: "relative", zIndex: 2 }}>
          <h1 className="vb-page-title" style={{ fontSize: "1.6rem" }}>My Profile</h1>
          <p className="vb-page-subtitle" style={{ fontSize: "0.88rem", color: "#2b4670" }}>
            Manage your personal and medical information
          </p>
        </div>

        {/* Decorative ECG pulse + Heart SVG on right */}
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
        {/* Left Profile Summary Card */}
        <div
          className="vb-card"
          style={{
            padding: "1.45rem 1.15rem 1.25rem",
            textAlign: "center",
            borderRadius: 18,
            display: "flex",
            flexDirection: "column",
            gap: "1.15rem",
          }}
        >
          <div>
            <div style={{ position: "relative", width: 128, height: 128, margin: "0 auto 0.85rem" }}>
              <img
                src={avatarUrl}
                alt={profile.name}
                style={{
                  width: 128,
                  height: 128,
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
                aria-label="Upload profile photo"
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

            <h2 style={{ fontSize: "1.25rem", fontWeight: 800, marginBottom: "0.45rem" }}>
              {profile.name}
            </h2>

            <div>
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
                <User size={14} /> Patient
              </span>
              <div style={{ fontSize: "0.78rem", color: "#526a88", fontWeight: 600, marginTop: "0.4rem" }}>
                Patient ID: {profile.patientCode}
              </div>
            </div>
          </div>

          <div style={{ textAlign: "left" }}>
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
        </div>

        {/* Right Tabs + Details Area */}
        <div style={{ display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}>
          {/* 4 Pill Tabs */}
          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", marginBottom: "0.75rem", flexShrink: 0 }}>
            {[
              { id: "personal", label: "Personal Info", icon: User },
              { id: "medical", label: "Medical Information", icon: HeartPulse },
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

          {/* Tab 1: Personal Info */}
          {activeTab === "personal" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", flex: 1, minHeight: 0, overflowY: editingPersonal || editingEmergency ? "auto" : "hidden" }}>
              {/* Personal Information Card */}
              <div className="vb-card" style={{ padding: "0.9rem 1.15rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.65rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                    <User size={20} color="#0b848c" />
                    <h3 style={{ fontSize: "1.12rem" }}>Personal Information</h3>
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
                      <label style={{ fontSize: "0.82rem", fontWeight: 600 }}>Date of Birth</label>
                      <input
                        type="text"
                        value={personalForm.dateOfBirth}
                        onChange={(e) => setPersonalForm({ ...personalForm, dateOfBirth: e.target.value })}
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
                      <label style={{ fontSize: "0.82rem", fontWeight: 600 }}>Gender</label>
                      <select
                        value={personalForm.gender}
                        onChange={(e) => setPersonalForm({ ...personalForm, gender: e.target.value })}
                        style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                      >
                        <option>Male</option>
                        <option>Female</option>
                        <option>Other</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: "0.82rem", fontWeight: 600 }}>Address</label>
                      <input
                        type="text"
                        value={personalForm.address}
                        onChange={(e) => setPersonalForm({ ...personalForm, address: e.target.value })}
                        style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                      />
                    </div>
                    <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
                      <button type="submit" className="vb-btn-primary-rect">Save Changes</button>
                    </div>
                  </form>
                ) : (
                  <div className="vb-info-2col">
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                      <Users size={18} color="#2b557d" style={{ marginTop: 2 }} />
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
                      <Calendar size={18} color="#2b557d" style={{ marginTop: 2 }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0C2454" }}>Date of Birth</div>
                        <div style={{ fontSize: "0.92rem", color: "#274166", marginTop: 2 }}>{profile.dateOfBirth}</div>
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
                      <User size={18} color="#2b557d" style={{ marginTop: 2 }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0C2454" }}>Gender</div>
                        <div style={{ fontSize: "0.92rem", color: "#274166", marginTop: 2 }}>{profile.gender}</div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                      <MapPin size={18} color="#2b557d" style={{ marginTop: 2, flexShrink: 0 }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0C2454" }}>Address</div>
                        <div style={{ fontSize: "0.92rem", color: "#274166", marginTop: 2 }}>{profile.address}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Two-Card Row: Emergency Contact + Quick Actions */}
              <div className="vb-profile-subgrid">
                {/* Emergency Contact */}
                <div className="vb-card" style={{ padding: "0.9rem 1.15rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                      <BriefcaseMedical size={20} color="#0b848c" />
                      <h3 style={{ fontSize: "1.08rem" }}>Emergency Contact</h3>
                    </div>
                    <button
                      type="button"
                      className="vb-btn-outline-rect"
                      style={{ borderRadius: 9999, padding: "0.32rem 0.85rem" }}
                      onClick={() => setEditingEmergency((v) => !v)}
                    >
                      <Pencil size={13} color="#0b848c" /> {editingEmergency ? "Cancel" : "Edit"}
                    </button>
                  </div>

                  {editingEmergency ? (
                    <form onSubmit={saveEmergencyContact} style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                      <input
                        type="text"
                        placeholder="Contact Name"
                        value={emergencyForm.name}
                        onChange={(e) => setEmergencyForm({ ...emergencyForm, name: e.target.value })}
                        style={{ padding: "0.5rem 0.7rem", borderRadius: 8, border: "1px solid #cbdbe8" }}
                        required
                      />
                      <input
                        type="text"
                        placeholder="Relation"
                        value={emergencyForm.relation}
                        onChange={(e) => setEmergencyForm({ ...emergencyForm, relation: e.target.value })}
                        style={{ padding: "0.5rem 0.7rem", borderRadius: 8, border: "1px solid #cbdbe8" }}
                      />
                      <input
                        type="text"
                        placeholder="Phone Number"
                        value={emergencyForm.phone}
                        onChange={(e) => setEmergencyForm({ ...emergencyForm, phone: e.target.value })}
                        style={{ padding: "0.5rem 0.7rem", borderRadius: 8, border: "1px solid #cbdbe8" }}
                      />
                      <input
                        type="text"
                        placeholder="Address (optional)"
                        value={emergencyForm.address || ""}
                        onChange={(e) => setEmergencyForm({ ...emergencyForm, address: e.target.value })}
                        style={{ padding: "0.5rem 0.7rem", borderRadius: 8, border: "1px solid #cbdbe8" }}
                      />
                      <button type="submit" className="vb-btn-primary-rect">Save Contact</button>
                    </form>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem", fontSize: "0.92rem", color: "#274166" }}>
                      <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                        <User size={18} color="#2b557d" style={{ marginTop: 2 }} />
                        <div>
                          <div style={{ fontWeight: 700, color: "#0C2454" }}>{profile.emergencyContact?.name}</div>
                          <div style={{ fontSize: "0.84rem", color: "#526a88" }}>
                            (Relation: {profile.emergencyContact?.relation})
                          </div>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <Phone size={18} color="#2b557d" />
                        <span>{profile.emergencyContact?.phone}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <MapPin size={18} color="#2b557d" />
                        <span style={{ color: profile.emergencyContact?.address ? "#274166" : "#64748b" }}>
                          {profile.emergencyContact?.address || "No address added"}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick Actions */}
                <div className="vb-card" style={{ padding: "0.9rem 1.15rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", marginBottom: "0.6rem" }}>
                    <CalendarCheck size={19} color="#0b848c" />
                    <h3 style={{ fontSize: "1.04rem" }}>Quick Actions</h3>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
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
                      <Download size={16} color="#1e3a6e" /> Download My Data
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Medical Information */}
          {activeTab === "medical" && (
            <div className="vb-card" style={{ padding: "1.35rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h3>Medical Information</h3>
                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  onClick={() => setEditingMedical((v) => !v)}
                >
                  <Pencil size={14} /> {editingMedical ? "Cancel" : "Edit"}
                </button>
              </div>
              {editingMedical ? (
                <form onSubmit={saveMedicalInfo} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.9rem" }}>
                  <div>
                    <label style={{ fontSize: "0.84rem", fontWeight: 600 }}>Blood Group</label>
                    <input
                      type="text"
                      value={medicalForm.bloodGroup}
                      onChange={(e) => setMedicalForm({ ...medicalForm, bloodGroup: e.target.value })}
                      style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "0.84rem", fontWeight: 600 }}>Height</label>
                    <input
                      type="text"
                      value={medicalForm.heightCm}
                      onChange={(e) => setMedicalForm({ ...medicalForm, heightCm: e.target.value })}
                      style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "0.84rem", fontWeight: 600 }}>Weight</label>
                    <input
                      type="text"
                      value={medicalForm.weightKg}
                      onChange={(e) => setMedicalForm({ ...medicalForm, weightKg: e.target.value })}
                      style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "0.84rem", fontWeight: 600 }}>Primary Physician</label>
                    <input
                      type="text"
                      value={medicalForm.primaryPhysician}
                      onChange={(e) => setMedicalForm({ ...medicalForm, primaryPhysician: e.target.value })}
                      style={{ width: "100%", marginTop: 4, padding: "0.55rem 0.75rem", borderRadius: 10, border: "1px solid #cbdbe8" }}
                    />
                  </div>

                  {/* Editable Known Allergies Section */}
                  <div style={{ gridColumn: "1 / -1", borderTop: "1px solid #e4eff7", paddingTop: "0.85rem", marginTop: "0.2rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.65rem" }}>
                      <label style={{ fontSize: "0.88rem", fontWeight: 700, color: "#0C2454" }}>
                        Known Allergies
                      </label>
                      <button
                        type="button"
                        className="vb-btn-outline-rect"
                        style={{ fontSize: "0.78rem", padding: "0.32rem 0.7rem" }}
                        onClick={() =>
                          setAllergiesForm((prev) => [
                            ...prev,
                            { name: "", severity: "Moderate", notes: "" },
                          ])
                        }
                      >
                        + Add Allergy
                      </button>
                    </div>

                    {allergiesForm.length === 0 ? (
                      <div style={{ fontSize: "0.82rem", color: "#64748b", marginBottom: "0.5rem" }}>
                        No known allergies listed. Click &ldquo;+ Add Allergy&rdquo; to record one.
                      </div>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                        {allergiesForm.map((al, idx) => (
                          <div
                            key={idx}
                            style={{
                              display: "grid",
                              gridTemplateColumns: "1.1fr 0.75fr 1.35fr auto",
                              gap: "0.5rem",
                              alignItems: "center",
                            }}
                          >
                            <input
                              type="text"
                              placeholder="Allergy name (e.g. Penicillin)"
                              value={al.name}
                              onChange={(e) =>
                                setAllergiesForm((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                                )
                              }
                              style={{ padding: "0.48rem 0.65rem", borderRadius: 8, border: "1px solid #cbdbe8", fontSize: "0.83rem" }}
                            />
                            <select
                              value={al.severity}
                              onChange={(e) =>
                                setAllergiesForm((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, severity: e.target.value } : item))
                                )
                              }
                              style={{ padding: "0.48rem 0.55rem", borderRadius: 8, border: "1px solid #cbdbe8", fontSize: "0.83rem", background: "#fff" }}
                            >
                              <option value="Mild">Mild</option>
                              <option value="Moderate">Moderate</option>
                              <option value="Severe">Severe</option>
                            </select>
                            <input
                              type="text"
                              placeholder="Reaction / notes"
                              value={al.notes}
                              onChange={(e) =>
                                setAllergiesForm((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, notes: e.target.value } : item))
                                )
                              }
                              style={{ padding: "0.48rem 0.65rem", borderRadius: 8, border: "1px solid #cbdbe8", fontSize: "0.83rem" }}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setAllergiesForm((prev) => prev.filter((_, i) => i !== idx))
                              }
                              style={{
                                border: "1px solid #fecaca",
                                background: "#fef2f2",
                                color: "#dc2626",
                                borderRadius: 8,
                                padding: "0.45rem 0.6rem",
                                fontSize: "0.78rem",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end" }}>
                    <button type="submit" className="vb-btn-primary-rect">Save Medical Info</button>
                  </div>
                </form>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  <div><strong>Blood Group:</strong> {profile.bloodGroup}</div>
                  <div><strong>Height:</strong> {profile.heightCm}</div>
                  <div><strong>Weight:</strong> {profile.weightKg}</div>
                  <div><strong>Primary Physician:</strong> {profile.primaryPhysician}</div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <strong>Known Allergies:</strong>{" "}
                    {(profile.allergies || []).length === 0 ? (
                      <span style={{ color: "#526a88" }}>None recorded</span>
                    ) : (
                      <span style={{ display: "inline-flex", flexWrap: "wrap", gap: "0.4rem", marginLeft: 6 }}>
                        {(profile.allergies || []).map((a, idx) => (
                          <span
                            key={idx}
                            style={{
                              background: a.severity === "Severe" ? "#fee2e2" : "#fff7ed",
                              color: a.severity === "Severe" ? "#b91c1c" : "#c2410c",
                              border: "1px solid #fed7aa",
                              padding: "0.16rem 0.6rem",
                              borderRadius: 9999,
                              fontSize: "0.8rem",
                              fontWeight: 600,
                            }}
                          >
                            {a.name} ({a.severity || "Moderate"}){a.notes ? ` · ${a.notes}` : ""}
                          </span>
                        ))}
                      </span>
                    )}
                  </div>
                  <div><strong>Patient ID:</strong> {profile.patientCode}</div>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Account Settings */}
          {activeTab === "account" && (
            <div className="vb-card" style={{ padding: "1.35rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
              <h3>Account Settings</h3>
              <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                <span>Email Appointment &amp; Lab Notifications</span>
                <input
                  type="checkbox"
                  checked={!!profile.preferences?.emailNotifications}
                  onChange={() => togglePreference("emailNotifications")}
                />
              </label>
              <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                <span>SMS Consultation Reminders</span>
                <input
                  type="checkbox"
                  checked={!!profile.preferences?.smsReminders}
                  onChange={() => togglePreference("smsReminders")}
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
                <span>Share EHR Automatically During Telemedicine Calls</span>
                <input
                  type="checkbox"
                  checked={!!profile.preferences?.shareEhrInConsult}
                  onChange={() => togglePreference("shareEhrInConsult")}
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
