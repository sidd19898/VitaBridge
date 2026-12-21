"use client";

// Technology: Next.js App Router, React Multi-Step Form & Express Auth API
import { useState } from "react";
import { Link, useNavigate } from "../utils/appNavigation";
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
  AtSign,
  Calendar,
  MapPin,
  BadgeCheck,
  GraduationCap,
  IndianRupee,
  Building2,
  Camera,
} from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { readAndResizeAvatar } from "../utils/resizeAvatar";

// React UI component (SignupPage) rendering part of SignupPage.
export function SignupPage() {
  const navigate = useNavigate();
  const { signInUser } = useAuth();
  const [role, setRole] = useState("patient");
  const [doctorStep, setDoctorStep] = useState(1);

  // Common User Fields (PDF Pages 1, 12-14)
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");
  const [showPass, setShowPass] = useState(false);

  // Patient Fields (PDF Pages 1, 15-16)
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("male");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");

  // Doctor Fields (PDF Pages 1-2, 17-20)
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [specialization, setSpecialization] = useState("General Physician");
  const [qualifications, setQualifications] = useState("MBBS, MD");
  const [experienceYears, setExperienceYears] = useState("5");
  const [clinicName, setClinicName] = useState("");
  const [clinicCity, setClinicCity] = useState("");
  const [physicalFee, setPhysicalFee] = useState("700");
  const [videoFee, setVideoFee] = useState("500");
  const [chatFee, setChatFee] = useState("300");
  const [homeVisit, setHomeVisit] = useState(false);
  const [homeVisitFee, setHomeVisitFee] = useState("1000");

  const [agreed, setAgreed] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Handles form submission, validates inputs, and sends data to the backend API.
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
    if (role === "doctor") {
      const pFee = Number(physicalFee);
      const vFee = Number(videoFee);
      const cFee = Number(chatFee);
      if (!(pFee > vFee && vFee > cFee && cFee > 0)) {
        setError("Fee hierarchy required: Physical Consultation fee must be greater than Video Call fee, and Video Call fee must be greater than Chat fee (Physical > Video > Chat).");
        return;
      }
    }

    setLoading(true);
    setError("");
    try {
      const payload =
        role === "patient"
          ? {
              role: "patient",
              name,
              username,
              email,
              phone,
              password,
              profilePhotoUrl,
              dateOfBirth: dateOfBirth || undefined,
              gender,
              address: { street, city, pincode, country: "India" },
              bloodGroup,
              emergencyContact: {
                name: emergencyName,
                phone: emergencyPhone,
              },
            }
          : {
              role: "doctor",
              name,
              username,
              email,
              phone,
              password,
              profilePhotoUrl,
              registrationNumber,
              specializations: specialization
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
              qualifications: qualifications
                .split(",")
                .map((q) => ({ degree: q.trim() }))
                .filter((q) => q.degree),
              experienceYears: Number(experienceYears) || 0,
              clinicName,
              clinicAddress: { city: clinicCity, country: "India" },
              physicalFee: Number(physicalFee) || 700,
              videoFee: Number(videoFee) || 500,
              chatFee: Number(chatFee) || 300,
              consultationFees: [
                { consultationType: "physical", amount: Number(physicalFee) || 700, currency: "INR" },
                { consultationType: "video", amount: Number(videoFee) || 500, currency: "INR" },
                { consultationType: "chat", amount: Number(chatFee) || 300, currency: "INR" },
                ...(homeVisit
                  ? [{ consultationType: "home_visit", amount: Number(homeVisitFee) || 1000, currency: "INR" }]
                  : []),
              ],
              services: {
                clinicConsultation: true,
                onlineConsultation: true,
                homeVisit,
              },
            };

      const res = await api.register(payload);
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
      <div style={{ maxWidth: 500 }}>
        <Link to="/" style={{ display: "inline-block", marginBottom: "1.35rem" }}>
          <BrandLogo size={40} />
        </Link>

        <h1 className="vb-hero-title" style={{ fontSize: "clamp(2rem, 3.3vw, 2.85rem)", marginBottom: "0.85rem" }}>
          Bridging the Gap Between{" "}
          <span className="teal">Patients</span> and{" "}
          <span className="teal">Doctors</span>
        </h1>

        <p style={{ color: "#334d70", fontSize: "1.02rem", lineHeight: 1.5, marginBottom: "1.25rem" }}>
          Smart, secure and seamless healthcare for a healthier tomorrow.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.75rem" }}>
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

      <div className="vb-auth-card" style={{ maxWidth: 560, padding: "1.35rem 1.75rem" }}>
        <div style={{ textAlign: "center" }}>
          <h2 style={{ fontSize: "1.6rem", fontWeight: 800, marginBottom: "0.15rem" }}>
            Create Your Account
          </h2>
          <p style={{ color: "#3d5575", fontSize: "0.88rem" }}>
            Join VitaBridge for better healthcare
          </p>
        </div>

        <div className="vb-role-switch" style={{ margin: "0.75rem 0" }}>
          <button
            type="button"
            className={`vb-role-btn${role === "patient" ? " active" : ""}`}
            onClick={() => {
              setRole("patient");
              setDoctorStep(1);
            }}
          >
            <User size={16} /> Patient
          </button>
          <button
            type="button"
            className={`vb-role-btn${role === "doctor" ? " active" : ""}`}
            onClick={() => {
              setRole("doctor");
              setDoctorStep(1);
            }}
          >
            <Stethoscope size={16} /> Doctor
          </button>
        </div>

        {role === "doctor" && (
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.65rem" }}>
            {[
              { step: 1, label: "1. Basic & Credentials" },
              { step: 2, label: "2. Clinic, Fees & Security" },
            ].map((s) => (
              <button
                key={s.step}
                type="button"
                onClick={() => setDoctorStep(s.step)}
                style={{
                  flex: 1,
                  padding: "0.38rem 0.65rem",
                  borderRadius: 10,
                  border: doctorStep === s.step ? "1.5px solid #0b848c" : "1px solid #d9e6f2",
                  background: doctorStep === s.step ? "#e6f7f8" : "#f8fbfd",
                  color: doctorStep === s.step ? "#075b67" : "#4e6785",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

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
          {(role === "patient" || doctorStep === 1) && (
          <div className="vb-auth-grid-2">
            <div className="vb-input-group">
              <User size={17} color="#4e6785" />
              <input
                type="text"
                placeholder="Full Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="vb-input-group">
              <AtSign size={17} color="#4e6785" />
              <input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="vb-input-group">
              <Mail size={17} color="#4e6785" />
              <input
                type="email"
                placeholder="Email Address *"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="vb-input-group">
              <Phone size={17} color="#4e6785" />
              <input
                type="tel"
                placeholder="Contact Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>
          )}

          {role === "patient" ? (
            <>
              <div className="vb-auth-grid-2">
                <div className="vb-input-group">
                  <Calendar size={17} color="#4e6785" />
                  <input
                    type="date"
                    title="Date of Birth"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                </div>

                <div className="vb-input-group">
                  <User size={17} color="#4e6785" />
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    style={{ border: "none", outline: "none", flex: 1, background: "transparent", fontSize: "0.92rem", color: "#0C2454" }}
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </div>

                <div className="vb-input-group">
                  <MapPin size={17} color="#4e6785" />
                  <input
                    type="text"
                    placeholder="Street / Address"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.15fr) minmax(0, 0.85fr)", gap: "0.5rem", minWidth: 0 }}>
                  <div className="vb-input-group">
                    <input
                      type="text"
                      placeholder="City"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </div>
                  <div className="vb-input-group">
                    <input
                      type="text"
                      placeholder="Pincode"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                    />
                  </div>
                </div>

                <div className="vb-input-group">
                  <input
                    type="text"
                    placeholder="Blood Group (e.g. O+)"
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                  />
                </div>

                <div className="vb-input-group">
                  <input
                    type="text"
                    placeholder="Emergency Contact"
                    value={emergencyName}
                    onChange={(e) => {
                      setEmergencyName(e.target.value);
                      setEmergencyPhone(e.target.value);
                    }}
                  />
                </div>
              </div>
            </>
          ) : doctorStep === 1 ? (
            <>
              <div className="vb-auth-grid-2">
                <div className="vb-input-group">
                  <BadgeCheck size={17} color="#4e6785" />
                  <input
                    type="text"
                    placeholder="Medical Reg. Number *"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    required
                  />
                </div>

                <div className="vb-input-group">
                  <Stethoscope size={17} color="#4e6785" />
                  <input
                    type="text"
                    placeholder="Specialization (e.g. Cardiologist)"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                  />
                </div>

                <div className="vb-input-group">
                  <GraduationCap size={17} color="#4e6785" />
                  <input
                    type="text"
                    placeholder="Qualifications (e.g. MBBS, MD)"
                    value={qualifications}
                    onChange={(e) => setQualifications(e.target.value)}
                  />
                </div>

                <div className="vb-input-group">
                  <Clock size={17} color="#4e6785" />
                  <input
                    type="number"
                    min="0"
                    placeholder="Experience (Years)"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                  />
                </div>

                <div className="vb-input-group">
                  <Building2 size={17} color="#4e6785" />
                  <input
                    type="text"
                    placeholder="Clinic / Hospital Name"
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                  />
                </div>

                <div className="vb-input-group">
                  <MapPin size={17} color="#4e6785" />
                  <input
                    type="text"
                    placeholder="Clinic City"
                    value={clinicCity}
                    onChange={(e) => setClinicCity(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="button"
                className="vb-btn-primary"
                style={{ width: "100%", padding: "0.72rem", fontSize: "0.95rem" }}
                onClick={() => {
                  if (!name.trim() || !email.trim() || !registrationNumber.trim()) {
                    setError("Please fill Full Name, Email Address, and Medical Reg. Number.");
                    return;
                  }
                  setError("");
                  setDoctorStep(2);
                }}
              >
                Continue to Fees &amp; Password <ArrowRight size={17} />
              </button>
            </>
          ) : (
            <>
              <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#075b67", marginBottom: "0.35rem" }}>
                Consultation Fees (Required: Physical &gt; Video &gt; Chat)
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.55rem", marginBottom: "0.65rem" }}>
                <div className="vb-input-group" style={{ marginBottom: 0 }}>
                  <IndianRupee size={15} color="#4e6785" />
                  <input
                    type="number"
                    min="1"
                    placeholder="Physical (High)"
                    title="Physical Consultation Fee (Highest)"
                    value={physicalFee}
                    onChange={(e) => setPhysicalFee(e.target.value)}
                    required
                  />
                </div>
                <div className="vb-input-group" style={{ marginBottom: 0 }}>
                  <IndianRupee size={15} color="#4e6785" />
                  <input
                    type="number"
                    min="1"
                    placeholder="Video (Mid)"
                    title="Video Call Fee (Mid)"
                    value={videoFee}
                    onChange={(e) => setVideoFee(e.target.value)}
                    required
                  />
                </div>
                <div className="vb-input-group" style={{ marginBottom: 0 }}>
                  <IndianRupee size={15} color="#4e6785" />
                  <input
                    type="number"
                    min="1"
                    placeholder="Chat (Low)"
                    title="Chat Session Fee (Lowest)"
                    value={chatFee}
                    onChange={(e) => setChatFee(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.65rem" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.84rem", color: "#1e3a6e", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={homeVisit}
                    onChange={(e) => setHomeVisit(e.target.checked)}
                  />
                  Provides Home Visits
                </label>
                {homeVisit && (
                  <input
                    type="number"
                    placeholder="Home Visit Fee (₹)"
                    value={homeVisitFee}
                    onChange={(e) => setHomeVisitFee(e.target.value)}
                    style={{ width: 150, padding: "0.36rem 0.6rem", borderRadius: 8, border: "1px solid #cbdbe8", fontSize: "0.82rem" }}
                  />
                )}
              </div>
            </>
          )}

          {(role === "patient" || doctorStep === 2) && (
            <>

          <div className="vb-auth-grid-2">
            <div className="vb-input-group">
              <Lock size={17} color="#4e6785" />
              <input
                type={showPass ? "text" : "password"}
                placeholder="Password *"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPass((prev) => !prev)}
                style={{ border: "none", background: "transparent", cursor: "pointer", color: "#5b708b" }}
              >
                {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            <div className="vb-input-group">
              <Lock size={17} color="#4e6785" />
              <input
                type={showPass ? "text" : "password"}
                placeholder="Confirm Password *"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.75rem",
              border: "1px dashed #cbdbe8",
              borderRadius: 12,
              padding: "0.55rem 0.85rem",
              marginBottom: "0.85rem",
              cursor: "pointer",
              background: "#f8fcff",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", color: "#274166", fontWeight: 500 }}>
              <Camera size={16} color="#0b848c" />
              {profilePhotoUrl ? "Profile Photo Selected ✓" : "Upload Profile Photo (Optional)"}
            </span>
            {profilePhotoUrl && (
              <img
                src={profilePhotoUrl}
                alt="Preview"
                style={{ width: 28, height: 28, borderRadius: "50%", objectFit: "cover" }}
              />
            )}
            <input
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const url = await readAndResizeAvatar(file).catch(() => "");
                if (url) setProfilePhotoUrl(url);
              }}
            />
          </label>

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

          <div style={{ display: "flex", gap: "0.6rem" }}>
            {role === "doctor" && (
              <button
                type="button"
                className="vb-btn-outline-rect"
                onClick={() => setDoctorStep(1)}
                style={{ padding: "0.72rem 1rem" }}
              >
                ← Back
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="vb-btn-primary"
              style={{ flex: 1, padding: "0.74rem", fontSize: "0.96rem" }}
            >
              {loading ? "Creating Account..." : "Sign Up"} <ArrowRight size={18} />
            </button>
          </div>
          </>
          )}
        </form>

        <p style={{ textAlign: "center", fontSize: "0.86rem", color: "#2b4670", marginTop: "0.75rem" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "#0b848c", fontWeight: 700 }}>
            Log In
          </Link>
        </p>
      </div>
    </div>
  );
}
