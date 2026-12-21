"use client";

// Technology: React & Express REST API (Doctor Ratings & Patient Reviews)
import { useEffect, useState } from "react";
import { CheckCircle2, MessageSquarePlus, Star, X } from "lucide-react";
import { api } from "../services/api";
import { DoctorAvatar } from "./DoctorAvatar";
import { ReviewsSkeleton } from "./Skeleton";

// React UI component (DoctorReviewsModal) rendering part of DoctorReviewsModal.
export function DoctorReviewsModal({ doctor, user, onClose, onReviewSubmitted }) {
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(doctor?.rating || 4.8);
  const [loading, setLoading] = useState(true);

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [mode, setMode] = useState("Video Consultation");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Loads verified patient ratings and written reviews for the targeted doctor.
  async function loadReviews() {
    if (!doctor?.name) return;
    setLoading(true);
    try {
      const res = await api.getDoctorReviews(doctor.name);
      setReviews(res.data?.reviews || []);
      if (res.data?.averageRating) {
        setAverageRating(res.data.averageRating);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReviews();
  }, [doctor?.name]);

  if (!doctor) return null;

  // Submits the patient's star rating and review comment to the backend API.
  async function handleSubmitReview(e) {
    e.preventDefault();
    if (!comment.trim()) {
      setError("Please share your review comment.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await api.createDoctorReview({
        doctorName: doctor.name,
        doctorEmail: doctor.email || "",
        patientCode: user?.patientCode || "P00128",
        patientName: user?.name || "Siddhant Angane",
        rating,
        title,
        comment,
        consultationMode: mode,
      });
      setTitle("");
      setComment("");
      setRating(5);
      setSuccessMsg("Your review has been uploaded and is now visible to the doctor and all patients!");
      await loadReviews();
      onReviewSubmitted?.({
        doctorName: doctor.name,
        averageRating: res.averageRating,
        totalCount: res.totalCount,
      });
      setTimeout(() => setSuccessMsg(""), 5000);
    } catch (err) {
      setError(err.message || "Could not submit review.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(12,36,84,0.46)",
        display: "grid",
        placeItems: "center",
        padding: "1rem",
        zIndex: 110,
      }}
      onClick={onClose}
    >
      <div
        className="vb-card"
        style={{
          width: "min(620px, 95vw)",
          maxHeight: "90vh",
          overflowY: "auto",
          padding: "1.4rem 1.5rem",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <DoctorAvatar id={doctor.avatarId} name={doctor.name} size={52} rounded="14px" />
            <div>
              <h3 style={{ fontSize: "1.15rem", marginBottom: 2 }}>{doctor.name} · Patient Reviews</h3>
              <div style={{ fontSize: "0.84rem", color: "#526a88", display: "flex", alignItems: "center", gap: 6 }}>
                <span>{doctor.specialty}</span>
                <span>•</span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 700, color: "#b45309" }}>
                  <Star size={14} fill="#f59e0b" color="#f59e0b" /> {Number(averageRating).toFixed(1)}
                </span>
                <span>({reviews.length} review{reviews.length === 1 ? "" : "s"})</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ border: "none", background: "#f1f5f9", borderRadius: 8, width: 32, height: 32, display: "grid", placeItems: "center", cursor: "pointer" }}
          >
            <X size={16} color="#0C2454" />
          </button>
        </div>

        {/* Write a Review Form */}
        <form
          onSubmit={handleSubmitReview}
          style={{
            background: "#f4fafd",
            border: "1px solid #d5e6f2",
            borderRadius: 14,
            padding: "1rem",
            marginBottom: "1.1rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, color: "#0C2454", marginBottom: "0.65rem", fontSize: "0.94rem" }}>
            <MessageSquarePlus size={17} color="#0b848c" />
            <span>Rate &amp; Review {doctor.name}</span>
          </div>

          {error && (
            <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", padding: "0.45rem 0.7rem", borderRadius: 8, fontSize: "0.8rem", marginBottom: "0.6rem" }}>
              {error}
            </div>
          )}
          {successMsg && (
            <div style={{ background: "#dcfce7", border: "1px solid #86efac", color: "#166534", padding: "0.5rem 0.75rem", borderRadius: 8, fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.6rem", display: "flex", alignItems: "center", gap: 6 }}>
              <CheckCircle2 size={15} /> {successMsg}
            </div>
          )}

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.65rem", marginBottom: "0.65rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
              <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#334155", marginRight: 4 }}>Rating:</span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  style={{ border: "none", background: "transparent", cursor: "pointer", padding: 2 }}
                >
                  <Star
                    size={20}
                    fill={star <= rating ? "#f59e0b" : "none"}
                    color={star <= rating ? "#f59e0b" : "#cbd5e1"}
                  />
                </button>
              ))}
            </div>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              style={{
                border: "1px solid #cbdbe8",
                borderRadius: 8,
                padding: "0.35rem 0.6rem",
                fontSize: "0.8rem",
                background: "#fff",
              }}
            >
              <option>Video Consultation</option>
              <option>Chat Consultation</option>
              <option>Physical Consultation</option>
            </select>
          </div>

          <input
            type="text"
            placeholder="Review headline (optional, e.g. Great bedside manner)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{
              width: "100%",
              border: "1px solid #cbdbe8",
              borderRadius: 9,
              padding: "0.5rem 0.75rem",
              fontSize: "0.84rem",
              marginBottom: "0.55rem",
              background: "#fff",
            }}
          />

          <textarea
            rows={2}
            placeholder="Describe your experience with this doctor's consultation and treatment..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            required
            style={{
              width: "100%",
              border: "1px solid #cbdbe8",
              borderRadius: 9,
              padding: "0.55rem 0.75rem",
              fontSize: "0.84rem",
              marginBottom: "0.65rem",
              background: "#fff",
              resize: "vertical",
            }}
          />

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" disabled={submitting} className="vb-btn-primary-rect" style={{ fontSize: "0.83rem" }}>
              {submitting ? "Uploading Review..." : "Submit Review"}
            </button>
          </div>
        </form>

        {/* All Patient Reviews List */}
        <h4 style={{ fontSize: "0.95rem", color: "#0C2454", marginBottom: "0.65rem" }}>
          All Patient Reviews ({reviews.length})
        </h4>
        {loading ? (
          <ReviewsSkeleton count={3} />
        ) : reviews.length === 0 ? (
          <div style={{ color: "#526a88", fontSize: "0.85rem" }}>
            No reviews yet. Be the first patient to review {doctor.name}!
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
            {reviews.map((r) => (
              <div
                key={r._id}
                style={{
                  border: "1px solid #e1edf5",
                  background: "#ffffff",
                  borderRadius: 12,
                  padding: "0.8rem 0.95rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <div>
                    <strong style={{ fontSize: "0.88rem", color: "#0C2454" }}>{r.patientName}</strong>
                    <span style={{ fontSize: "0.75rem", color: "#64748b", marginLeft: 8 }}>
                      {r.consultationMode}
                    </span>
                  </div>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 700, fontSize: "0.82rem", color: "#b45309" }}>
                    <Star size={13} fill="#f59e0b" color="#f59e0b" /> {r.rating}.0
                  </span>
                </div>
                {r.title && (
                  <div style={{ fontSize: "0.83rem", fontWeight: 700, color: "#075b67", marginBottom: 2 }}>
                    {r.title}
                  </div>
                )}
                <p style={{ fontSize: "0.83rem", color: "#364f70", lineHeight: 1.45 }}>{r.comment}</p>
                <div style={{ fontSize: "0.72rem", color: "#64748b", marginTop: 4 }}>
                  {new Date(r.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
