"use client";

// Technology: React & VitaBridge REST API (Doctor Request Approval & Queue Management)
import { useEffect, useState } from "react";
import { Building2, Calendar, CheckCircle2, Clock, Hash, UserCheck, XCircle } from "lucide-react";
import { api } from "../services/api";
import { DoubleConfirmModal } from "./DoubleConfirmModal";
import { AppointmentRequestsSkeleton } from "./Skeleton";

// React UI component (AppointmentRequestsCard) rendering part of AppointmentRequestsCard.
export function AppointmentRequestsCard({
  doctorName,
  onAccepted,
  onDecision,
  compactWhenEmpty = false,
  compact = false,
}) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pendingAction, setPendingAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  // Fetches pending booking requests addressed to the active doctor.
  async function loadRequests() {
    if (!doctorName) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.getAppointments({ doctorName });
      setRequests(res.data || []);
    } catch {
      // Ignore transient fetch errors
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
  }, [doctorName]);

  const pendingList = requests.filter((r) => r.status === "Pending");

  if (loading && requests.length === 0) {
    if (compactWhenEmpty) return null;
    return (
      <div className="vb-card" style={{ padding: compact ? "0.85rem 1rem" : "1.1rem 1.25rem", marginBottom: compact ? 0 : "1.15rem", flexShrink: 0 }}>
        <AppointmentRequestsSkeleton count={compact ? 1 : 2} />
      </div>
    );
  }

  if (compactWhenEmpty && pendingList.length === 0) {
    return null;
  }

  // Opens a two-step confirmation dialog before accepting or rejecting a booking request.
  function promptDecision(req, decision) {
    const isAccept = decision === "Confirmed";
    setPendingAction({
      req,
      status: decision,
      tone: isAccept ? "primary" : "danger",
      title: isAccept ? "Accept Appointment Request?" : "Reject Appointment Request?",
      message: isAccept
        ? `Confirm accepting appointment request from ${req.patientName} (${req.patientCode || "P00128"}) for ${req.dateLabel} · ${req.timeSlot}?`
        : `Confirm rejecting appointment request from ${req.patientName} (${req.patientCode || "P00128"}) for ${req.dateLabel} · ${req.timeSlot}?`,
      finalMessage: isAccept
        ? `Final confirmation: Accepting unlocks read access to ${req.patientName}'s previous EHR (if any) and lets you manage your own EHR notes for this patient.`
        : `Final confirmation: Rejecting notifies ${req.patientName} and keeps their EHR inaccessible to you.`,
      stepOneLabel: isAccept ? "Accept" : "Reject",
      finalLabel: isAccept ? "Yes, Accept & Unlock EHR" : "Yes, Reject Request",
    });
  }

  // Submits confirmed approval or rejection for a pending appointment request.
  async function handleFinalDecision() {
    if (!pendingAction) return;
    setBusy(true);
    try {
      const res = await api.updateAppointment(pendingAction.req._id, {
        status: pendingAction.status,
        doctorName,
      });
      await loadRequests();
      const amt = res.data?.paymentAmount || pendingAction.req.paymentAmount || 500;
      if (pendingAction.status === "Confirmed") {
        setFeedback(`Accepted ${pendingAction.req.patientName}. Payment of ₹${amt} is accepted and previous EHR access is now unlocked.`);
        onAccepted?.(res.data);
      } else if (res.promotedAppointment) {
        setFeedback(
          `Rejected ${pendingAction.req.patientName} (₹${amt} refunded to patient). Slot (${pendingAction.req.timeSlot}) was automatically assigned to ${res.promotedAppointment.patientName} (next in queue).`
        );
        onAccepted?.(res.promotedAppointment);
      } else {
        setFeedback(`Rejected appointment request from ${pendingAction.req.patientName}. Full refund of ₹${amt} issued.`);
      }
      onDecision?.(res.data || pendingAction.req, pendingAction.status, res);
      setPendingAction(null);
      setTimeout(() => setFeedback(""), 5000);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="vb-card"
      style={{
        padding: compact ? "0.85rem 1.05rem" : "1.1rem 1.25rem",
        marginBottom: compact ? 0 : "1.15rem",
        flexShrink: 0,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: pendingList.length || feedback ? "0.85rem" : 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <UserCheck size={19} color="#0b848c" />
          <div>
            <h3 style={{ fontSize: "1.03rem" }}>Incoming Appointment Requests</h3>
            <p style={{ fontSize: "0.8rem", color: "#526a88" }}>
              {pendingList.length > 0
                ? "Review patient requests with double confirmation before unlocking EHR access."
                : "No pending patient requests right now."}
            </p>
          </div>
        </div>
        <span
          style={{
            background: pendingList.length ? "#fef3c7" : "#eef5fb",
            color: pendingList.length ? "#b45309" : "#526a88",
            fontSize: "0.78rem",
            fontWeight: 700,
            padding: "0.28rem 0.7rem",
            borderRadius: 9999,
          }}
        >
          {pendingList.length} Pending
        </span>
      </div>

      {feedback && (
        <div
          style={{
            background: "#dcfce7",
            border: "1px solid #86efac",
            color: "#166534",
            padding: "0.6rem 0.85rem",
            borderRadius: 10,
            fontSize: "0.85rem",
            fontWeight: 600,
            marginBottom: pendingList.length ? "0.85rem" : 0,
            display: "flex",
            alignItems: "center",
            gap: "0.45rem",
          }}
        >
          <CheckCircle2 size={16} /> {feedback}
        </div>
      )}

      {pendingList.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.7rem" }}>
          {pendingList.map((req) => (
            <div
              key={req._id}
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.85rem",
                padding: "0.8rem 0.95rem",
                borderRadius: 12,
                border: "1px solid #dcebf5",
                background: "#f8fcff",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.22rem", flexWrap: "wrap" }}>
                  <strong style={{ fontSize: "0.96rem", color: "#0C2454" }}>{req.patientName}</strong>
                  <span style={{ fontSize: "0.76rem", fontWeight: 700, color: "#0b848c", background: "#dff4f6", padding: "0.14rem 0.5rem", borderRadius: 9999 }}>
                    {req.patientCode || "P00128"}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: "0.74rem", fontWeight: 700, color: "#fff", background: "#075b67", padding: "0.14rem 0.5rem", borderRadius: 9999 }}>
                    <Hash size={11} /> Appt #{req.appointmentNumber || 1}
                  </span>
                  <span
                    style={{
                      fontSize: "0.74rem",
                      fontWeight: 700,
                      color: req.isWaitlisted ? "#b45309" : "#15803d",
                      background: req.isWaitlisted ? "#fef3c7" : "#dcfce7",
                      padding: "0.14rem 0.5rem",
                      borderRadius: 9999,
                    }}
                  >
                    {req.isWaitlisted ? `Queue #${req.queuePosition}` : "Queue #1 · Slot Holder"}
                  </span>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.85rem", fontSize: "0.82rem", color: "#526a88" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Calendar size={13} color="#0b848c" /> {req.dateLabel}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Clock size={13} color="#0b848c" /> {req.timeSlot}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 600, color: "#0C2454" }}>
                    {(req.mode || "").toLowerCase().includes("physical") && <Building2 size={13} color="#0b848c" />}
                    {req.mode}
                  </span>
                  {req.estimatedReachTime && (
                    <span style={{ color: "#075b67", fontWeight: 600 }}>
                      Clinic Reach: {req.estimatedReachTime}
                    </span>
                  )}
                  <span style={{ background: "#e0f2fe", color: "#0369a1", padding: "0.1rem 0.5rem", borderRadius: 9999, fontWeight: 700, fontSize: "0.75rem" }}>
                    Paid ₹{req.paymentAmount || 500} ({req.paymentMethod || "UPI"})
                  </span>
                </div>
              </div>

              <div style={{ display: "flex", gap: "0.55rem" }}>
                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  style={{ color: "#dc2626", borderColor: "#fecaca", padding: "0.45rem 0.85rem", fontSize: "0.84rem" }}
                  onClick={() => promptDecision(req, "Rejected")}
                >
                  <XCircle size={15} /> Reject
                </button>
                <button
                  type="button"
                  className="vb-btn-primary-rect"
                  style={{ padding: "0.45rem 0.9rem", fontSize: "0.84rem" }}
                  onClick={() => promptDecision(req, "Confirmed")}
                >
                  <CheckCircle2 size={15} /> Accept
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <DoubleConfirmModal
        action={pendingAction}
        busy={busy}
        onCancel={() => setPendingAction(null)}
        onConfirm={handleFinalDecision}
      />
    </div>
  );
}
