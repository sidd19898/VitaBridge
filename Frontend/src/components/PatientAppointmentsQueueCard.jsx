"use client";

// Technology: React & Live Clinic Queue Management UI
import { useEffect, useState } from "react";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Hash,
  MapPin,
  MessageSquare,
  Sparkles,
  Users,
  Video,
  XCircle,
} from "lucide-react";
import { api } from "../services/api";
import { DoctorAvatar } from "./DoctorAvatar";
import { AppointmentQueueSkeleton } from "./Skeleton";

// Selects the matching Lucide icon for Physical, Video, or Chat mode.
function getModeIcon(mode = "") {
  const lower = mode.toLowerCase();
  if (lower.includes("physical") || lower.includes("person")) return Building2;
  if (lower.includes("chat")) return MessageSquare;
  return Video;
}

// React UI component (PatientAppointmentsQueueCard) rendering part of PatientAppointmentsQueueCard.
export function PatientAppointmentsQueueCard({
  patientCode = "P00128",
  patientName = "",
  refreshKey = 0,
  onCancelled,
}) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Fetches the current patient's appointments from the Express API.
  async function loadAppointments() {
    try {
      const res = await api.getAppointments({ patientCode });
      const all = res.data || [];
      const currentName = (patientName || "").toLowerCase().trim();
      const mine = currentName
        ? all.filter((a) => (a.patientName || "").toLowerCase().trim() === currentName)
        : all;
      setAppointments(mine);
    } catch {
      // Ignore transient errors
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAppointments();
  }, [patientCode, patientName, refreshKey]);

  const activeAppointments = appointments.filter((a) =>
    ["Pending", "Confirmed"].includes(a.status)
  );
  const completedAppointments = appointments.filter((a) => a.status === "Completed");
  const recentRefunded = appointments
    .filter((a) => a.status === "Cancelled" && a.paymentStatus === "Refunded")
    .slice(0, 2);

  // Cancels an upcoming appointment, processes full refund, and updates queue status.
  async function handleCancel(appt) {
    setBusyId(appt._id);
    setErrorMsg("");
    try {
      const res = await api.cancelAppointment(appt._id, { patientCode });
      await loadAppointments();
      const refundAmt = res.refundAmount ?? appt.paymentAmount ?? 500;
      const refundNote = `Full refund of ₹${refundAmt} has been processed.`;
      if (res.promotedAppointment) {
        setFeedback(
          `Cancelled Appt #${appt.appointmentNumber || 1}. ${refundNote} Slot (${appt.timeSlot}) was automatically assigned to ${res.promotedAppointment.patientName} (next in queue).`
        );
      } else {
        setFeedback(`Cancelled your ${appt.mode} appointment with ${appt.doctorName}. ${refundNote}`);
      }
      onCancelled?.(res);
      setTimeout(() => setFeedback(""), 7500);
    } catch (err) {
      setErrorMsg(err.message || "Could not cancel appointment.");
    } finally {
      setBusyId("");
    }
  }

  if (loading && appointments.length === 0) {
    return (
      <div className="vb-card" style={{ padding: "1.15rem 1.25rem", marginBottom: "1.15rem" }}>
        <AppointmentQueueSkeleton count={2} />
      </div>
    );
  }

  if (
    activeAppointments.length === 0 &&
    completedAppointments.length === 0 &&
    recentRefunded.length === 0 &&
    !feedback
  ) {
    return null;
  }

  return (
    <div className="vb-card" style={{ padding: "1.15rem 1.25rem", marginBottom: "1.15rem" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.75rem",
          marginBottom: "0.85rem",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
          <Users size={19} color="#0b848c" />
          <div>
            <h3 style={{ fontSize: "1.04rem" }}>My Appointments &amp; Clinic Queue</h3>
            <p style={{ fontSize: "0.8rem", color: "#526a88" }}>
              Track your appointment number, queue position, and clinic reach time.
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
          <span
            style={{
              background: "#e1f5f6",
              color: "#0b848c",
              fontSize: "0.78rem",
              fontWeight: 700,
              padding: "0.28rem 0.72rem",
              borderRadius: 9999,
            }}
          >
            {activeAppointments.length} Active
          </span>
          {completedAppointments.length > 0 && (
            <span
              style={{
                background: "#dcfce7",
                color: "#15803d",
                fontSize: "0.78rem",
                fontWeight: 700,
                padding: "0.28rem 0.72rem",
                borderRadius: 9999,
              }}
            >
              {completedAppointments.length} Completed
            </span>
          )}
        </div>
      </div>

      {feedback && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #86efac",
            color: "#166534",
            padding: "0.6rem 0.85rem",
            borderRadius: 10,
            fontSize: "0.84rem",
            fontWeight: 600,
            marginBottom: activeAppointments.length ? "0.85rem" : 0,
            display: "flex",
            alignItems: "center",
            gap: "0.45rem",
          }}
        >
          <CheckCircle2 size={16} /> {feedback}
        </div>
      )}

      {errorMsg && (
        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#b91c1c",
            padding: "0.55rem 0.85rem",
            borderRadius: 10,
            fontSize: "0.84rem",
            marginBottom: "0.75rem",
          }}
        >
          {errorMsg}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        {activeAppointments.map((appt) => {
          const ModeIcon = getModeIcon(appt.mode);
          const isPhysical =
            (appt.mode || "").toLowerCase().includes("physical") ||
            (appt.mode || "").toLowerCase().includes("person");
          const queuePos = appt.queuePosition || 1;
          const isQueued = Boolean(appt.isWaitlisted) || queuePos > 1;

          return (
            <div
              key={appt._id}
              style={{
                border: appt.promotedFromWaitlist
                  ? "1.5px solid #10b981"
                  : "1px solid #dcebf5",
                background: "#f8fcff",
                borderRadius: 14,
                padding: "0.9rem 1rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.65rem",
              }}
            >
              {appt.promotedFromWaitlist && !isQueued && (
                <div
                  style={{
                    background: "#dcfce7",
                    color: "#166534",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    padding: "0.35rem 0.65rem",
                    borderRadius: 8,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    alignSelf: "flex-start",
                  }}
                >
                  <Sparkles size={14} /> Slot Assigned! You moved up to #1 in the queue.
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "0.85rem",
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                  <DoctorAvatar
                    id={appt.avatarId}
                    name={appt.doctorName}
                    size={50}
                    rounded="12px"
                  />
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.45rem",
                        flexWrap: "wrap",
                      }}
                    >
                      <strong style={{ fontSize: "0.98rem", color: "#0C2454" }}>
                        {appt.doctorName}
                      </strong>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 3,
                          background: "#075b67",
                          color: "#ffffff",
                          fontSize: "0.74rem",
                          fontWeight: 700,
                          padding: "0.16rem 0.55rem",
                          borderRadius: 9999,
                        }}
                      >
                        <Hash size={12} /> Appt #{appt.appointmentNumber || 1}
                      </span>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          background: isPhysical ? "#e0f2fe" : "#eef4f8",
                          color: isPhysical ? "#0369a1" : "#0C2454",
                          fontSize: "0.74rem",
                          fontWeight: 700,
                          padding: "0.16rem 0.55rem",
                          borderRadius: 9999,
                        }}
                      >
                        <ModeIcon size={12} /> {appt.mode}
                      </span>
                    </div>

                    <div
                      style={{
                        fontSize: "0.82rem",
                        color: "#526a88",
                        marginTop: 3,
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "0.85rem",
                      }}
                    >
                      <span>{appt.doctorSpecialty}</span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Calendar size={13} color="#0b848c" /> {appt.dateLabel}
                      </span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Clock size={13} color="#0b848c" /> {appt.timeSlot}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                  <span
                    style={{
                      background: isQueued ? "#fef3c7" : "#dcfce7",
                      color: isQueued ? "#b45309" : "#15803d",
                      fontSize: "0.76rem",
                      fontWeight: 700,
                      padding: "0.24rem 0.65rem",
                      borderRadius: 9999,
                    }}
                  >
                    {isQueued
                      ? `Queue #${queuePos} (${queuePos - 1} ahead)`
                      : "Queue #1 · Slot Assigned"}
                  </span>
                  <span
                    style={{
                      background: appt.status === "Confirmed" ? "#dcf4f2" : "#fef9c3",
                      color: appt.status === "Confirmed" ? "#0a7d77" : "#a16207",
                      fontSize: "0.76rem",
                      fontWeight: 700,
                      padding: "0.24rem 0.65rem",
                      borderRadius: 9999,
                    }}
                  >
                    {appt.status === "Pending" ? "Pending Doctor Approval" : appt.status}
                  </span>
                  <span
                    style={{
                      background:
                        appt.paymentStatus === "Accepted"
                          ? "#dcfce7"
                          : appt.paymentStatus === "Refunded"
                          ? "#fee2e2"
                          : "#e0f2fe",
                      color:
                        appt.paymentStatus === "Accepted"
                          ? "#166534"
                          : appt.paymentStatus === "Refunded"
                          ? "#b91c1c"
                          : "#0369a1",
                      fontSize: "0.74rem",
                      fontWeight: 700,
                      padding: "0.24rem 0.65rem",
                      borderRadius: 9999,
                    }}
                  >
                    {appt.paymentStatus === "Accepted"
                      ? `Payment Accepted (₹${appt.paymentAmount || 500})`
                      : appt.paymentStatus === "Refunded"
                      ? `Refunded (₹${appt.refundAmount || appt.paymentAmount || 500})`
                      : `Paid ₹${appt.paymentAmount || 500}`}
                  </span>
                  <button
                    type="button"
                    disabled={busyId === appt._id}
                    onClick={() => handleCancel(appt)}
                    className="vb-btn-outline-rect"
                    style={{
                      color: "#dc2626",
                      borderColor: "#fecaca",
                      padding: "0.35rem 0.72rem",
                      fontSize: "0.78rem",
                    }}
                  >
                    <XCircle size={14} />
                    {busyId === appt._id ? "Cancelling..." : "Cancel"}
                  </button>
                </div>
              </div>

              {/* Clinic Reach Time & Location Box */}
              <div
                style={{
                  background: isPhysical ? "#eef8fc" : "#ffffff",
                  border: "1px solid #d9eaf4",
                  borderRadius: 10,
                  padding: "0.58rem 0.8rem",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.75rem",
                  fontSize: "0.81rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "#0C2454" }}>
                  <MapPin size={14} color="#0b848c" />
                  <span>
                    <strong>Clinic:</strong> {appt.clinicAddress || appt.clinicName || "Apollo Clinic, Andheri, Mumbai"}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "#075b67" }}>
                  <Clock size={14} color="#0b848c" />
                  <span>
                    <strong>Time to Reach Clinic:</strong>{" "}
                    {appt.estimatedReachTime || "15 min before slot"}
                    {!isQueued && " (Arrive 15 min early)"}
                  </span>
                </div>
              </div>

              {isQueued && (
                <div style={{ fontSize: "0.78rem", color: "#92400e" }}>
                  You are #{queuePos} in the queue for {appt.timeSlot}. If the patient ahead cancels
                  or is rejected, this slot will be automatically transferred to you.
                </div>
              )}
            </div>
          );
        })}
      </div>

      {completedAppointments.length > 0 && (
        <div
          style={{
            marginTop: activeAppointments.length ? "0.85rem" : 0,
            display: "flex",
            flexDirection: "column",
            gap: "0.5rem",
          }}
        >
          <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#15803d", display: "flex", alignItems: "center", gap: 5 }}>
            <CheckCircle2 size={15} /> Completed Appointments &amp; Consultations
          </div>
          {completedAppointments.map((c) => {
            const ModeIcon = getModeIcon(c.mode);
            return (
              <div
                key={c._id}
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: 12,
                  padding: "0.65rem 0.85rem",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.6rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
                  <DoctorAvatar id={c.avatarId} name={c.doctorName} size={38} rounded="10px" />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0C2454" }}>
                      {c.doctorName}{" "}
                      <span style={{ fontSize: "0.76rem", color: "#526a88", fontWeight: 600 }}>
                        · Appt #{c.appointmentNumber || 1}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "#334155", display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <span>{c.dateLabel} · {c.timeSlot}</span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 3, color: "#0b848c", fontWeight: 600 }}>
                        <ModeIcon size={12} /> {c.mode}
                      </span>
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      background: "#dcfce7",
                      color: "#15803d",
                      fontSize: "0.76rem",
                      fontWeight: 700,
                      padding: "0.24rem 0.65rem",
                      borderRadius: 9999,
                    }}
                  >
                    <CheckCircle2 size={13} /> Appointment &amp; Consultation Completed
                  </span>
                  <span style={{ fontSize: "0.74rem", fontWeight: 600, color: "#475569" }}>
                    Paid ₹{c.paymentAmount || 500} (Finalized)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {recentRefunded.length > 0 && (
        <div style={{ marginTop: activeAppointments.length ? "0.8rem" : 0, display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          {recentRefunded.map((c) => (
            <div
              key={c._id}
              style={{
                background: "#fff7ed",
                border: "1px solid #fed7aa",
                color: "#9a3412",
                borderRadius: 10,
                padding: "0.52rem 0.8rem",
                fontSize: "0.79rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.5rem",
              }}
            >
              <span>
                <strong>Cancelled:</strong> {c.doctorName} ({c.dateLabel} · {c.timeSlot}) —{" "}
                <strong>Full refund of ₹{c.refundAmount || c.paymentAmount || 500} issued</strong>
              </span>
              <span style={{ fontWeight: 700, fontSize: "0.74rem", background: "#ffedd5", padding: "0.15rem 0.5rem", borderRadius: 9999 }}>
                Refunded
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
