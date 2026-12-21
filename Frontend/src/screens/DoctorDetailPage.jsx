"use client";

// Technology: Next.js App Router, React, Doctor Profile, Map & Patient Reviews
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "../utils/appNavigation";
import {
  ArrowLeft,
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  Info,
  MapPin,
  MessageSquarePlus,
  Phone,
  Star,
  Stethoscope,
  User,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { DoctorAvatar } from "../components/DoctorAvatar";
import { ClinicMapTracker } from "../components/ClinicMapTracker";
import { PaginationControls } from "../components/PaginationControls";
import { DoctorDetailSkeleton, ReviewsSkeleton } from "../components/Skeleton";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

const REVIEW_AVATAR_PALETTES = [
  { bg: "#e0ecff", color: "#1d4ed8" },
  { bg: "#dcfce7", color: "#15803d" },
  { bg: "#eef2ff", color: "#4338ca" },
  { bg: "#fce7f3", color: "#be185d" },
];

// Extracts Physical, Video, and Chat fee amounts from a doctor object cleanly.
function getDoctorFees(doc = {}) {
  const video = Number(doc?.fees?.video || doc?.fee || 500) || 500;
  const physical = Number(doc?.fees?.physical) > video ? Number(doc.fees.physical) : video + 200;
  const chat =
    Number(doc?.fees?.chat) > 0 && Number(doc?.fees?.chat) < video
      ? Number(doc.fees.chat)
      : Math.max(100, video - 150);
  return { physical, video, chat };
}

// Normalizes doctor specializations into a clean list of specialty tags.
function getSpecializationsList(doc = {}) {
  const specialty = String(doc.specialty || "").toLowerCase();
  if (specialty.includes("cardio")) {
    return ["Clinical Cardiology", "Preventive Heart Care", "Hypertension Management", "ECG & Lipid Review"];
  }
  if (specialty.includes("derma")) {
    return ["Clinical Dermatology", "Skin & Allergy Care", "Acne & Eczema", "Preventive Skin Health"];
  }
  return ["General Medicine", "Preventive Care", "Chronic Disease Management", "Lifestyle Medicine"];
}

// Extracts up to two uppercase initials for placeholder avatar badges.
function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

// Formats review timestamps into readable relative dates or short dates.
function formatRelativeDate(value) {
  if (!value) return "Recently";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return "Recently";
  const diffDays = Math.floor((Date.now() - dt.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "1 day ago";
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) {
    const w = Math.floor(diffDays / 7);
    return `${w} week${w === 1 ? "" : "s"} ago`;
  }
  return dt.toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" });
}

// React UI component (DoctorDetailPage) rendering part of DoctorDetailPage.
export function DoctorDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [doctor, setDoctor] = useState(location.state?.doctor || null);
  const [loading, setLoading] = useState(!location.state?.doctor);
  const [activeTab, setActiveTab] = useState("about");

  const [reviews, setReviews] = useState([]);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [avgRating, setAvgRating] = useState(location.state?.doctor?.rating || 4.8);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  const [newRating, setNewRating] = useState(5);
  const [newTitle, setNewTitle] = useState("");
  const [newComment, setNewComment] = useState("");
  const [newMode, setNewMode] = useState("Video Consultation");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;
    // Loads complete profile details, coordinates, and mode fees for a single doctor.
    async function loadDoctor() {
      if (!location.state?.doctor) setLoading(true);
      try {
        const res = await api.getDoctors();
        const list = res.data || [];
        const matched =
          list.find((d) => String(d._id) === String(id)) ||
          list.find((d) => d.name?.toLowerCase() === decodeURIComponent(id || "").toLowerCase());
        if (!cancelled && matched) {
          setDoctor(matched);
          setAvgRating(matched.rating || 4.8);
        }
      } catch {
        // fallback to passed route state
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadDoctor();
    return () => {
      cancelled = true;
    };
  }, [id, location.state?.doctor]);

  // Loads patient reviews and rating statistics for the selected doctor profile.
  async function fetchReviews(docName) {
    if (!docName) return;
    setReviewsLoading(true);
    try {
      const res = await api.getDoctorReviews(docName);
      setReviews(res.data?.reviews || []);
      if (res.data?.averageRating) {
        setAvgRating(res.data.averageRating);
      }
    } catch {
      // ignore transient error
    } finally {
      setReviewsLoading(false);
    }
  }

  useEffect(() => {
    if (doctor?.name) {
      fetchReviews(doctor.name);
    }
  }, [doctor?.name]);

  // Submits the selected date, consultation mode, and payment to book an appointment.
  function handleBookAppointment() {
    if (!doctor) return;
    navigate("/patient/find-doctors", {
      state: {
        preselectDoctorName: doctor.name,
        openBooking: true,
      },
    });
  }

  // Submits the patient's star rating and review comment to the backend API.
  async function handleSubmitReview(e) {
    e.preventDefault();
    if (!doctor?.name) return;
    if (!newComment.trim()) {
      setReviewError("Please write a short review before submitting.");
      return;
    }
    setSubmittingReview(true);
    setReviewError("");
    try {
      await api.createDoctorReview({
        doctorName: doctor.name,
        doctorEmail: doctor.email || "",
        patientCode: user?.patientCode || "P00128",
        patientName: user?.name || "Siddhant Angane",
        rating: newRating,
        title: newTitle,
        comment: newComment,
        consultationMode: newMode,
      });
      setNewTitle("");
      setNewComment("");
      setNewRating(5);
      setReviewSuccess("Thank you! Your review has been posted.");
      await fetchReviews(doctor.name);
      setTimeout(() => setReviewSuccess(""), 5000);
    } catch (err) {
      setReviewError(err.message || "Could not submit review right now.");
    } finally {
      setSubmittingReview(false);
    }
  }

  if (loading && !doctor) {
    return (
      <PortalLayout mode="patient">
        <DoctorDetailSkeleton />
      </PortalLayout>
    );
  }

  if (!doctor) {
    return (
      <PortalLayout mode="patient">
        <div className="vb-card" style={{ padding: "2.5rem", textAlign: "center" }}>
          <h2 style={{ marginBottom: "0.5rem", color: "#0C2454" }}>Doctor not found</h2>
          <p style={{ color: "#526a88", marginBottom: "1rem" }}>
            We could not find that doctor profile. Please return to Find Doctors.
          </p>
          <button
            type="button"
            className="vb-btn-primary-rect"
            onClick={() => navigate("/patient/find-doctors")}
          >
            ← Back to Doctors
          </button>
        </div>
      </PortalLayout>
    );
  }

  const fees = getDoctorFees(doctor);
  const specializations = getSpecializationsList(doctor);
  const fullClinicAddr =
    doctor.fullAddress || [doctor.clinic, doctor.city].filter(Boolean).join(", ");
  const experienceText = doctor.experienceYears || "9+ Years";
  const expNumberMatch = String(experienceText).match(/\d+/);
  const expShort = expNumberMatch ? `${expNumberMatch[0]}+` : experienceText;
  const osmMapUrl = `https://www.openstreetmap.org/?mlat=${doctor.coordinates?.lat || 19.1364}&mlon=${doctor.coordinates?.lng || 72.8362}#map=16/${doctor.coordinates?.lat || 19.1364}/${doctor.coordinates?.lng || 72.8362}`;

  return (
    <PortalLayout mode="patient">
      {/* Top Back Navigation */}
      <div style={{ marginBottom: "0.55rem", flexShrink: 0 }}>
        <button
          type="button"
          onClick={() => navigate("/patient/find-doctors")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.45rem",
            border: "none",
            background: "transparent",
            color: "#1e3a6e",
            fontWeight: 600,
            fontSize: "0.9rem",
            cursor: "pointer",
            padding: "0.2rem 0",
          }}
        >
          <ArrowLeft size={16} /> Back to Doctors
        </button>
      </div>

      {/* Hero Doctor Card */}
      <div className="vb-doc-hero" style={{ padding: "0.95rem 1.25rem", marginBottom: "0.75rem", flexShrink: 0 }}>
        <DoctorAvatar
          id={doctor.avatarId}
          name={doctor.name}
          size={104}
          rounded="16px"
        />

        <div>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.38rem",
              background: "#dcfce7",
              color: "#15803d",
              fontSize: "0.78rem",
              fontWeight: 700,
              padding: "0.2rem 0.68rem",
              borderRadius: 9999,
              marginBottom: "0.45rem",
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e" }} />
            Online
          </span>

          <h1 style={{ fontSize: "1.85rem", fontWeight: 800, color: "#0C2454", lineHeight: 1.15 }}>
            {doctor.name}
          </h1>
          <div style={{ fontSize: "1rem", color: "#3d5575", fontWeight: 500, marginTop: 2 }}>
            {doctor.specialty || "General Physician"}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              marginTop: "0.45rem",
              fontSize: "0.92rem",
            }}
          >
            <Star size={17} fill="#f59e0b" color="#f59e0b" />
            <strong style={{ color: "#0C2454" }}>{Number(avgRating || doctor.rating || 4.8).toFixed(1)}</strong>
            <span style={{ color: "#526a88" }}>
              ({reviews.length > 0 ? `${reviews.length} patient review${reviews.length === 1 ? "" : "s"}` : doctor.reviewsLabel || "1.2k reviews"})
            </span>
          </div>

          <div className="vb-doc-hero-meta">
            <div className="vb-doc-meta-chip">
              <MapPin size={16} color="#0b848c" />
              <div>
                <div style={{ fontWeight: 700, color: "#0C2454" }}>{doctor.distanceKm || 2.1} km</div>
                <div style={{ fontSize: "0.75rem", color: "#526a88" }}>({doctor.clinic})</div>
              </div>
            </div>

            <div className="vb-doc-meta-chip">
              <GraduationCap size={16} color="#0b848c" />
              <div>
                <div style={{ fontWeight: 700, color: "#0C2454" }}>
                  {(doctor.qualifications || "MBBS, MD").split("(")[0].trim()}
                </div>
                <div style={{ fontSize: "0.75rem", color: "#526a88" }}>
                  {doctor.qualifications?.includes("(")
                    ? `(${doctor.qualifications.split("(")[1]}`
                    : "(General Medicine)"}
                </div>
              </div>
            </div>

            <div className="vb-doc-meta-chip">
              <Briefcase size={16} color="#0b848c" />
              <div>
                <div style={{ fontWeight: 700, color: "#0C2454" }}>{experienceText}</div>
                <div style={{ fontSize: "0.75rem", color: "#526a88" }}>Experience</div>
              </div>
            </div>
          </div>
        </div>

        {/* Hero Right CTA Column */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.6rem",
            minWidth: 215,
            borderLeft: "1px solid #e7eff7",
            paddingLeft: "1.2rem",
          }}
        >
          <button
            type="button"
            className="vb-btn-primary-rect"
            style={{ width: "100%", padding: "0.72rem 1.15rem", fontSize: "0.94rem" }}
            onClick={handleBookAppointment}
          >
            <Calendar size={16} /> Book Appointment
          </button>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.38rem",
              fontSize: "0.78rem",
              color: "#3d5575",
              marginTop: 2,
            }}
          >
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#22c55e" }} />
            <span>
              Available {doctor.availability || "Today"} •{" "}
              {(doctor.consultationHours || "9:30 AM – 6:30 PM").replace(/^Mon–Sat\s*·\s*/i, "")}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="vb-tabs" style={{ marginBottom: "0.75rem" }}>
        {[
          { id: "about", label: "About", Icon: User },
          { id: "qualifications", label: "Qualifications", Icon: GraduationCap },
          { id: "reviews", label: "Reviews", Icon: Star },
          { id: "clinic", label: "Clinic Info", Icon: Building2 },
          { id: "availability", label: "Availability", Icon: Clock },
        ].map((t) => {
          const Icon = t.Icon;
          return (
            <button
              key={t.id}
              type="button"
              className={`vb-tab${activeTab === t.id ? " active" : ""}`}
              onClick={() => setActiveTab(t.id)}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Full-Width Tab Content */}
      <div style={{ flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column", gap: "0.8rem" }}>
          {activeTab === "about" && (
            <>
              <div className="vb-card" style={{ padding: "1.2rem 1.35rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.65rem" }}>
                  <Info size={18} color="#0b848c" />
                  <h3 style={{ fontSize: "1.08rem", color: "#0C2454" }}>About {doctor.name}</h3>
                </div>
                <p style={{ fontSize: "0.92rem", color: "#274166", lineHeight: 1.65 }}>
                  {doctor.bio ||
                    `${doctor.name} is an experienced ${doctor.specialty || "General Physician"} dedicated to preventive care, evidence-based treatment, and seamless video and in-clinic consultations.`}
                </p>
              </div>

              <div className="vb-doc-subcards-2">
                <div className="vb-card" style={{ padding: "1.15rem 1.25rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
                    <Stethoscope size={18} color="#0b848c" />
                    <h3 style={{ fontSize: "1.04rem", color: "#0C2454" }}>Specializations</h3>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.48rem" }}>
                    {specializations.map((spec) => (
                      <span
                        key={spec}
                        style={{
                          background: "#eef6fc",
                          color: "#1e3a6e",
                          border: "1px solid #d9e8f5",
                          fontSize: "0.8rem",
                          fontWeight: 600,
                          padding: "0.32rem 0.72rem",
                          borderRadius: 9999,
                        }}
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="vb-card" style={{ padding: "1.15rem 1.25rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.85rem" }}>
                    <Briefcase size={18} color="#0b848c" />
                    <h3 style={{ fontSize: "1.04rem", color: "#0C2454" }}>Experience</h3>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.8rem", alignItems: "center" }}>
                    <div style={{ borderRight: "1px solid #e7eff7", paddingRight: "0.6rem" }}>
                      <div style={{ fontSize: "1.55rem", fontWeight: 800, color: "#0C2454", lineHeight: 1.1 }}>
                        {expShort}
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "#526a88", marginTop: 3 }}>
                        Years of Experience
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: "1.55rem", fontWeight: 800, color: "#0C2454", lineHeight: 1.1 }}>
                        2000+
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "#526a88", marginTop: 3 }}>
                        Patients Treated
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === "qualifications" && (
            <div className="vb-card" style={{ padding: "1.25rem 1.35rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <GraduationCap size={19} color="#0b848c" />
                <h3 style={{ fontSize: "1.08rem", color: "#0C2454" }}>Medical Qualifications &amp; Credentials</h3>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.85rem" }}>
                <div style={{ background: "#f8fcff", border: "1px solid #dcebf5", borderRadius: 12, padding: "0.9rem" }}>
                  <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#526a88" }}>Degrees &amp; Training</div>
                  <div style={{ fontSize: "0.94rem", fontWeight: 700, color: "#0C2454", marginTop: 3 }}>
                    {doctor.qualifications || "MBBS, MD (General Medicine)"}
                  </div>
                </div>

                <div style={{ background: "#f8fcff", border: "1px solid #dcebf5", borderRadius: 12, padding: "0.9rem" }}>
                  <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#526a88" }}>Medical Registration No.</div>
                  <div style={{ fontSize: "0.94rem", fontWeight: 700, color: "#075b67", marginTop: 3 }}>
                    {doctor.licenseNumber || "MH-MMC-2016-48291"}
                  </div>
                </div>

                <div style={{ background: "#f8fcff", border: "1px solid #dcebf5", borderRadius: 12, padding: "0.9rem" }}>
                  <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#526a88" }}>Clinical Experience</div>
                  <div style={{ fontSize: "0.94rem", fontWeight: 700, color: "#0C2454", marginTop: 3 }}>
                    {experienceText}
                  </div>
                </div>

                <div style={{ background: "#f8fcff", border: "1px solid #dcebf5", borderRadius: 12, padding: "0.9rem" }}>
                  <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#526a88" }}>Languages Spoken</div>
                  <div style={{ fontSize: "0.94rem", fontWeight: 700, color: "#0C2454", marginTop: 3 }}>
                    {(doctor.languages || ["English", "Hindi"]).join(", ")}
                  </div>
                </div>
              </div>

              <div style={{ background: "#eef8fc", border: "1px solid #cce7ee", borderRadius: 12, padding: "0.85rem 1rem", display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "0.85rem", color: "#0C2454" }}>
                <Award size={18} color="#0b848c" />
                <span>Verified practitioner registered for digital MoHFW-compliant e-prescriptions and teleconsultations.</span>
              </div>
            </div>
          )}

          {activeTab === "reviews" && (() => {
            const REVIEWS_PER_PAGE = 2;
            const totalRevPages = Math.max(1, Math.ceil(reviews.length / REVIEWS_PER_PAGE));
            const safeRevPage = Math.min(reviewsPage, totalRevPages);
            const pagedReviews = reviews.slice(
              (safeRevPage - 1) * REVIEWS_PER_PAGE,
              safeRevPage * REVIEWS_PER_PAGE
            );
            return (
            <div className="vb-card" style={{ flex: 1, minHeight: 0, overflow: "hidden", padding: "1.05rem 1.25rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", flexShrink: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Star size={18} fill="#f59e0b" color="#f59e0b" />
                  <h3 style={{ fontSize: "1.05rem", color: "#0C2454" }}>
                    All Patient Reviews ({reviews.length})
                  </h3>
                  <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#0b848c", marginLeft: 6 }}>
                    Average: {Number(avgRating || 4.8).toFixed(1)} / 5.0
                  </span>
                </div>
                <button
                  type="button"
                  className={showReviewForm ? "vb-btn-outline-rect" : "vb-btn-primary-rect"}
                  style={{ fontSize: "0.8rem", padding: "0.38rem 0.8rem" }}
                  onClick={() => setShowReviewForm((v) => !v)}
                >
                  <MessageSquarePlus size={15} /> {showReviewForm ? "Back to Reviews" : "Write a Review"}
                </button>
              </div>

              {showReviewForm ? (
              <form
                onSubmit={async (e) => {
                  await handleSubmitReview(e);
                  setShowReviewForm(false);
                }}
                style={{
                  background: "#f4fafd",
                  border: "1px solid #d5e6f2",
                  borderRadius: 14,
                  padding: "0.9rem 1rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.55rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, color: "#0C2454", fontSize: "0.9rem" }}>
                  <MessageSquarePlus size={16} color="#0b848c" />
                  <span>Rate &amp; Review {doctor.name}</span>
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.6rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setNewRating(num)}
                        style={{ border: "none", background: "transparent", cursor: "pointer", padding: 2 }}
                      >
                        <Star
                          size={20}
                          fill={num <= newRating ? "#f59e0b" : "none"}
                          color={num <= newRating ? "#f59e0b" : "#cbd5e1"}
                        />
                      </button>
                    ))}
                  </div>

                  <select
                    value={newMode}
                    onChange={(e) => setNewMode(e.target.value)}
                    style={{
                      border: "1px solid #cbe0ee",
                      borderRadius: 8,
                      padding: "0.38rem 0.65rem",
                      fontSize: "0.82rem",
                      background: "#ffffff",
                    }}
                  >
                    <option>Video Consultation</option>
                    <option>Physical Consultation</option>
                    <option>Chat Consultation</option>
                  </select>
                </div>

                <input
                  type="text"
                  placeholder="Headline (optional, e.g. Very attentive and thorough)"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  style={{
                    border: "1px solid #d5e3ef",
                    borderRadius: 10,
                    padding: "0.48rem 0.75rem",
                    fontSize: "0.85rem",
                    background: "#ffffff",
                  }}
                />

                <textarea
                  rows={2}
                  placeholder="Share your consultation experience..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  style={{
                    border: "1px solid #d5e3ef",
                    borderRadius: 10,
                    padding: "0.5rem 0.75rem",
                    fontSize: "0.85rem",
                    background: "#ffffff",
                    resize: "none",
                  }}
                />

                {reviewError && <div style={{ color: "#dc2626", fontSize: "0.8rem", fontWeight: 600 }}>{reviewError}</div>}

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button type="submit" className="vb-btn-primary-rect" disabled={submittingReview}>
                    {submittingReview ? "Posting..." : "Submit Review"}
                  </button>
                </div>
              </form>
              ) : (
                <>
                  {reviewSuccess && (
                    <div style={{ color: "#15803d", fontSize: "0.8rem", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
                      <CheckCircle2 size={14} /> {reviewSuccess}
                    </div>
                  )}
                  <div style={{ flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                  {reviewsLoading && reviews.length === 0 ? (
                    <ReviewsSkeleton count={3} />
                  ) : reviews.length === 0 ? (
                    <div style={{ color: "#526a88", fontSize: "0.88rem" }}>
                      No patient reviews submitted yet. Click &ldquo;Write a Review&rdquo; to share feedback!
                    </div>
                  ) : (
                    pagedReviews.map((rev, idx) => {
                      const pal = REVIEW_AVATAR_PALETTES[idx % REVIEW_AVATAR_PALETTES.length];
                      return (
                        <div
                          key={rev._id || idx}
                          style={{
                            border: "1px solid #e1edf5",
                            borderRadius: 12,
                            padding: "0.72rem 0.95rem",
                            background: "#ffffff",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                              <div style={{ width: 32, height: 32, borderRadius: "50%", background: pal.bg, color: pal.color, display: "grid", placeItems: "center", fontWeight: 700, fontSize: "0.78rem" }}>
                                {getInitials(rev.patientName)}
                              </div>
                              <div>
                                <div style={{ fontWeight: 700, fontSize: "0.86rem", color: "#0C2454" }}>{rev.patientName}</div>
                                <div style={{ fontSize: "0.72rem", color: "#526a88" }}>
                                  {rev.consultationMode || "Consultation"}
                                </div>
                              </div>
                            </div>
                            <span style={{ fontSize: "0.74rem", color: "#64748b" }}>
                              {formatRelativeDate(rev.createdAt)}
                            </span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 2, marginBottom: "0.2rem" }}>
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                size={12}
                                fill={s <= (rev.rating || 5) ? "#f59e0b" : "none"}
                                color="#f59e0b"
                              />
                            ))}
                          </div>
                          {rev.title && (
                            <div style={{ fontWeight: 700, fontSize: "0.84rem", color: "#0C2454", marginBottom: 2 }}>
                              {rev.title}
                            </div>
                          )}
                          <p style={{ fontSize: "0.82rem", color: "#334155", lineHeight: 1.4 }}>{rev.comment}</p>
                        </div>
                      );
                    })
                  )}
                  </div>
                  <PaginationControls
                    page={safeRevPage}
                    totalPages={totalRevPages}
                    totalItems={reviews.length}
                    pageSize={REVIEWS_PER_PAGE}
                    itemLabel={reviews.length === 1 ? "review" : "reviews"}
                    onPageChange={setReviewsPage}
                  />
                </>
              )}
            </div>
            );
          })()}

          {activeTab === "clinic" && (
            <div className="vb-card" style={{ flex: 1, minHeight: 0, overflow: "hidden", padding: "1rem 1.25rem", display: "flex", flexDirection: "column", gap: "0.7rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Building2 size={18} color="#0b848c" />
                  <h3 style={{ fontSize: "1.04rem", color: "#0C2454" }}>{doctor.clinic}</h3>
                </div>
                <a
                  href={osmMapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="vb-btn-outline-rect"
                  style={{ fontSize: "0.78rem", padding: "0.35rem 0.72rem" }}
                >
                  Open in OpenStreetMap <ExternalLink size={12} />
                </a>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "0.84rem", color: "#274166" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <MapPin size={15} color="#0b848c" /> {fullClinicAddr}
                </span>
                {doctor.phone && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <Phone size={15} color="#0b848c" /> {doctor.phone}
                  </span>
                )}
              </div>

              <ClinicMapTracker
                doctors={[doctor]}
                selectedDoctor={doctor}
                showDirections
                height={220}
              />
            </div>
          )}

          {activeTab === "availability" && (
            <div className="vb-card" style={{ padding: "1.25rem 1.35rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Clock size={18} color="#0b848c" />
                <h3 style={{ fontSize: "1.08rem", color: "#0C2454" }}>Schedule &amp; Consultation Fees</h3>
              </div>

              <div style={{ background: "#eef8fc", border: "1px solid #cce7ee", borderRadius: 12, padding: "0.85rem 1rem", fontSize: "0.88rem", color: "#0C2454" }}>
                <strong>Consultation Hours:</strong> {doctor.consultationHours || "Mon–Sat · 9:30 AM – 6:30 PM"} ·{" "}
                <strong style={{ color: "#0b848c" }}>Next Available: {doctor.availability || "Today"}</strong>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "0.8rem" }}>
                {[
                  { label: "Physical Consultation", price: fees.physical, note: "In-person clinic visit" },
                  { label: "Video Consultation", price: fees.video, note: "Live HD WebRTC session" },
                  { label: "Chat Consultation", price: fees.chat, note: "Real-time clinical chat" },
                ].map((tier) => (
                  <div key={tier.label} style={{ background: "#f8fcff", border: "1px solid #dcebf5", borderRadius: 12, padding: "0.9rem" }}>
                    <div style={{ fontWeight: 700, fontSize: "0.88rem", color: "#0C2454" }}>{tier.label}</div>
                    <div style={{ fontSize: "1.35rem", fontWeight: 800, color: "#0b848c", margin: "0.25rem 0" }}>
                      ₹{tier.price}
                    </div>
                    <div style={{ fontSize: "0.76rem", color: "#526a88" }}>{tier.note}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
      </div>
    </PortalLayout>
  );
}
