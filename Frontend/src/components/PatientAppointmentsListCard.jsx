"use client";

// Technology: Next.js App Router, React & Patient Appointment Queue API
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "../utils/appNavigation";
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Filter,
  Hash,
  MapPin,
  MessageSquare,
  RefreshCw,
  Search,
  Stethoscope,
  Video,
  X,
  XCircle,
} from "lucide-react";
import { api } from "../services/api";
import { DoctorAvatar } from "./DoctorAvatar";
import { PaginationControls } from "./PaginationControls";
import { AppointmentListSkeleton } from "./Skeleton";

const PAGE_SIZE = 5;

const INITIALS_PALETTES = [
  { bg: "#dff3f6", color: "#0b7b84" },
  { bg: "#e0f5ea", color: "#0f766e" },
  { bg: "#fce7f3", color: "#be185d" },
  { bg: "#e2f6ec", color: "#15803d" },
  { bg: "#e0edff", color: "#1d4ed8" },
  { bg: "#ecfdf5", color: "#047857" },
];

const STATUS_OPTIONS = [
  "Confirmed",
  "Pending",
  "Rescheduled",
  "Completed",
  "Cancelled",
  "Rejected",
];

// Extracts up to two uppercase initials for placeholder avatar badges.
function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

// Returns consistent pastel badge colors for a patient's name.
function getInitialsStyle(name = "") {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return INITIALS_PALETTES[Math.abs(hash) % INITIALS_PALETTES.length];
}

// Maps appointment status into readable badge text and color styles.
function getStatusBadgeConfig(status = "Pending") {
  switch (status) {
    case "Confirmed":
      return {
        bg: "#dcfce7",
        color: "#15803d",
        type: "dot",
        dotColor: "#22c55e",
      };
    case "Rescheduled":
      return {
        bg: "#f3e8ff",
        color: "#7e22ce",
        Icon: RefreshCw,
      };
    case "Cancelled":
    case "Rejected":
      return {
        bg: "#fee2e2",
        color: "#dc2626",
        Icon: X,
      };
    case "Completed":
      return {
        bg: "#d1fae5",
        color: "#065f46",
        Icon: CheckCircle2,
      };
    case "Pending":
    default:
      return {
        bg: "#e0f2fe",
        color: "#0369a1",
        Icon: Clock,
      };
  }
}

// Selects the matching Lucide icon for Physical, Video, or Chat mode.
function getModeIcon(mode = "") {
  const lower = String(mode).toLowerCase();
  if (lower.includes("physical") || lower.includes("person")) return Building2;
  if (lower.includes("chat")) return MessageSquare;
  return Video;
}

// React UI component (PatientAppointmentsListCard) rendering part of PatientAppointmentsListCard.
export function PatientAppointmentsListCard({
  patientCode = "P00128",
  patientName = "",
}) {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("ALL");
  const [doctorFilter, setDoctorFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [busyId, setBusyId] = useState("");
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Fetches the current patient's appointments from the Express API.
  async function loadAppointments() {
    setLoading(true);
    try {
      const res = await api.getAppointments({ patientCode });
      const all = res.data || [];
      const currentName = (patientName || "").toLowerCase().trim();
      const mine = currentName
        ? all.filter((a) => (a.patientName || "").toLowerCase().trim() === currentName)
        : all;
      setAppointments(mine);
    } catch (err) {
      setErrorMsg(err.message || "Could not load appointments right now.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAppointments();
  }, [patientCode, patientName]);

  const dateOptions = useMemo(() => {
    const seen = new Set();
    appointments.forEach((a) => {
      if (a.dateLabel) seen.add(a.dateLabel);
    });
    return Array.from(seen);
  }, [appointments]);

  const doctorOptions = useMemo(() => {
    const seen = new Set();
    appointments.forEach((a) => {
      if (a.doctorName) seen.add(a.doctorName);
    });
    return Array.from(seen);
  }, [appointments]);

  const filteredAppointments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments.filter((appt) => {
      if (dateFilter !== "ALL" && appt.dateLabel !== dateFilter) return false;
      if (doctorFilter !== "ALL" && appt.doctorName !== doctorFilter) return false;
      if (statusFilter !== "ALL" && appt.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        appt.patientName,
        appt.patientCode,
        appt.doctorName,
        appt.doctorSpecialty,
        appt.mode,
        appt.dateLabel,
        appt.timeSlot,
        appt.appointmentNumber ? `#${appt.appointmentNumber}` : "",
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [appointments, search, dateFilter, doctorFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredAppointments.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageItems = filteredAppointments.slice(startIdx, startIdx + PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [search, dateFilter, doctorFilter, statusFilter]);

  // Resets search and filter controls back to their default state.
  function handleClearFilters() {
    setSearch("");
    setDateFilter("ALL");
    setDoctorFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  }

  // Cancels an upcoming appointment, processes full refund, and updates queue status.
  async function handleCancel(appt) {
    setBusyId(appt._id);
    setErrorMsg("");
    try {
      const res = await api.cancelAppointment(appt._id, { patientCode });
      await loadAppointments();
      setSelectedAppt(null);
      const refundAmt = res.refundAmount ?? appt.paymentAmount ?? 500;
      const refundNote = `Full refund of ₹${refundAmt} has been processed.`;
      if (res.promotedAppointment) {
        setFeedback(
          `Cancelled Appt #${appt.appointmentNumber || 1}. ${refundNote} Slot (${appt.timeSlot}) was assigned to ${res.promotedAppointment.patientName}.`
        );
      } else {
        setFeedback(`Cancelled your ${appt.mode} appointment with ${appt.doctorName}. ${refundNote}`);
      }
      setTimeout(() => setFeedback(""), 7500);
    } catch (err) {
      setErrorMsg(err.message || "Could not cancel appointment.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div
      className="vb-card"
      style={{
        flex: 1,
        minHeight: 0,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        padding: "1.05rem 1.15rem",
        background: "#f8fbfd",
        border: "1px solid #dfeaf3",
      }}
    >
      {/* Filter & Search Bar */}
      <div className="vb-appt-filter-bar">
        <div className="vb-appt-search-box">
          <Search size={16} color="#64748b" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by patient or doctor name..."
            aria-label="Search appointments"
          />
        </div>

        <label className="vb-appt-select-pill">
          <Calendar size={15} color="#0b848c" />
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
          >
            <option value="ALL">All Dates</option>
            {dateOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            color="#64748b"
            style={{ position: "absolute", right: 12, pointerEvents: "none" }}
          />
        </label>

        <label className="vb-appt-select-pill">
          <Stethoscope size={15} color="#0b848c" />
          <select
            value={doctorFilter}
            onChange={(e) => setDoctorFilter(e.target.value)}
            aria-label="Filter by doctor"
          >
            <option value="ALL">All Doctors</option>
            {doctorOptions.map((doc) => (
              <option key={doc} value={doc}>
                {doc}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            color="#64748b"
            style={{ position: "absolute", right: 12, pointerEvents: "none" }}
          />
        </label>

        <label className="vb-appt-select-pill">
          <CheckCircle2 size={15} color="#16a34a" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="ALL">All Status</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            color="#64748b"
            style={{ position: "absolute", right: 12, pointerEvents: "none" }}
          />
        </label>

        <button
          type="button"
          className="vb-appt-clear-btn"
          onClick={handleClearFilters}
        >
          <Filter size={14} color="#0b848c" />
          Clear Filters
        </button>
      </div>

      {feedback && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #86efac",
            color: "#166534",
            padding: "0.65rem 0.9rem",
            borderRadius: 12,
            fontSize: "0.84rem",
            fontWeight: 600,
            marginBottom: "0.85rem",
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
            padding: "0.6rem 0.9rem",
            borderRadius: 12,
            fontSize: "0.84rem",
            marginBottom: "0.85rem",
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Appointments List */}
      <div style={{ flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column", gap: "0.58rem" }}>
        {loading && appointments.length === 0 ? (
          <AppointmentListSkeleton count={4} />
        ) : pageItems.length === 0 ? (
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e1edf5",
              borderRadius: 16,
              padding: "2.1rem 1.25rem",
              textAlign: "center",
              color: "#526a88",
            }}
          >
            <div style={{ fontWeight: 700, color: "#0C2454", marginBottom: 4 }}>
              No appointments match your filters
            </div>
            <div style={{ fontSize: "0.86rem", marginBottom: "0.85rem" }}>
              Try clearing your filters or book a new consultation from Find Doctors.
            </div>
            <div style={{ display: "flex", gap: "0.6rem", justifyContent: "center", flexWrap: "wrap" }}>
              {(search || dateFilter !== "ALL" || doctorFilter !== "ALL" || statusFilter !== "ALL") && (
                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  onClick={handleClearFilters}
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                className="vb-btn-primary-rect"
                onClick={() => navigate("/patient/find-doctors")}
              >
                Book Appointment →
              </button>
            </div>
          </div>
        ) : (
          pageItems.map((appt) => {
            const pName = appt.patientName || patientName || "Patient";
            const pid = String(appt.patientCode || patientCode || "P00128").replace(/^#/, "");
            const palette = getInitialsStyle(pName);
            const badge = getStatusBadgeConfig(appt.status);
            const BadgeIcon = badge.Icon;

            return (
              <div key={appt._id} className="vb-appt-row">
                {/* Patient Column */}
                <div className="vb-appt-patient-cell">
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: "50%",
                      background: palette.bg,
                      color: palette.color,
                      display: "grid",
                      placeItems: "center",
                      fontWeight: 700,
                      fontSize: "0.92rem",
                      flexShrink: 0,
                    }}
                  >
                    {getInitials(pName)}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: "0.94rem",
                        color: "#0C2454",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {pName}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "#526a88" }}>
                      PID: #{pid}
                    </div>
                  </div>
                </div>

                {/* Doctor Column */}
                <div style={{ display: "flex", alignItems: "center", gap: "0.72rem", minWidth: 0 }}>
                  <DoctorAvatar
                    id={appt.avatarId}
                    name={appt.doctorName}
                    size={42}
                    rounded="50%"
                  />
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: "0.94rem",
                        color: "#0C2454",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {appt.doctorName}
                    </div>
                    <div style={{ fontSize: "0.79rem", color: "#526a88" }}>
                      {appt.doctorSpecialty || "General Physician"}
                    </div>
                  </div>
                </div>

                {/* Date Column */}
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.42rem",
                    fontSize: "0.84rem",
                    color: "#274166",
                    fontWeight: 500,
                  }}
                >
                  <Calendar size={15} color="#4e6785" />
                  <span>{appt.dateLabel}</span>
                </div>

                {/* Time Column */}
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.42rem",
                    fontSize: "0.84rem",
                    color: "#274166",
                    fontWeight: 500,
                  }}
                >
                  <Clock size={15} color="#4e6785" />
                  <span>{appt.timeSlot}</span>
                </div>

                {/* Status Badge Column */}
                <div>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.38rem",
                      background: badge.bg,
                      color: badge.color,
                      fontSize: "0.79rem",
                      fontWeight: 700,
                      padding: "0.32rem 0.78rem",
                      borderRadius: 9999,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {badge.type === "dot" ? (
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: badge.dotColor,
                        }}
                      />
                    ) : (
                      <BadgeIcon size={13} />
                    )}
                    {appt.status}
                  </span>
                </div>

                {/* Action Column */}
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    onClick={() => setSelectedAppt(appt)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                      background: "#ffffff",
                      border: "1px solid #cfe0ed",
                      borderRadius: 9999,
                      padding: "0.45rem 0.9rem",
                      fontSize: "0.83rem",
                      fontWeight: 600,
                      color: "#0b6e78",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    View Details <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination Footer */}
      <PaginationControls
        page={safePage}
        totalPages={totalPages}
        totalItems={filteredAppointments.length}
        pageSize={PAGE_SIZE}
        itemLabel={filteredAppointments.length === 1 ? "appointment" : "appointments"}
        onPageChange={setPage}
      />

      {/* Appointment Details Modal */}
      {selectedAppt && (() => {
        const ModeIcon = getModeIcon(selectedAppt.mode);
        const badge = getStatusBadgeConfig(selectedAppt.status);
        const isActive = ["Pending", "Confirmed"].includes(selectedAppt.status);
        const isPhysical =
          (selectedAppt.mode || "").toLowerCase().includes("physical") ||
          (selectedAppt.mode || "").toLowerCase().includes("person");
        const isOnline = !isPhysical;
        const queuePos = selectedAppt.queuePosition || 1;

        return (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(12,36,84,0.38)",
              display: "grid",
              placeItems: "center",
              zIndex: 100,
              padding: "1rem",
            }}
            onClick={() => setSelectedAppt(null)}
          >
            <div
              className="vb-card"
              style={{ width: "min(560px, 94vw)", padding: "1.45rem" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "0.75rem",
                  marginBottom: "0.9rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <DoctorAvatar
                    id={selectedAppt.avatarId}
                    name={selectedAppt.doctorName}
                    size={52}
                    rounded="14px"
                  />
                  <div>
                    <div
                      style={{
                        fontSize: "0.74rem",
                        fontWeight: 700,
                        color: "#0b848c",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      Appointment Details
                    </div>
                    <h3 style={{ fontSize: "1.18rem", color: "#0C2454" }}>
                      {selectedAppt.doctorName}
                    </h3>
                    <div style={{ fontSize: "0.84rem", color: "#526a88" }}>
                      {selectedAppt.doctorSpecialty || "General Physician"}
                    </div>
                  </div>
                </div>

                <span
                  style={{
                    background: badge.bg,
                    color: badge.color,
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    padding: "0.28rem 0.72rem",
                    borderRadius: 9999,
                  }}
                >
                  {selectedAppt.status}
                </span>
              </div>

              <div
                style={{
                  background: "#f8fcff",
                  border: "1px solid #dcebf5",
                  borderRadius: 12,
                  padding: "0.85rem 1rem",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "0.65rem 1rem",
                  fontSize: "0.83rem",
                  marginBottom: "0.9rem",
                }}
              >
                <div>
                  <div style={{ color: "#64748b", fontSize: "0.73rem", fontWeight: 600 }}>Patient &amp; PID</div>
                  <div style={{ color: "#0C2454", fontWeight: 700 }}>
                    {selectedAppt.patientName} (#{String(selectedAppt.patientCode || patientCode).replace(/^#/, "")})
                  </div>
                </div>
                <div>
                  <div style={{ color: "#64748b", fontSize: "0.73rem", fontWeight: 600 }}>Consultation Type</div>
                  <div style={{ color: "#0C2454", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <ModeIcon size={13} color="#0b848c" /> {selectedAppt.mode}
                  </div>
                </div>
                <div>
                  <div style={{ color: "#64748b", fontSize: "0.73rem", fontWeight: 600 }}>Scheduled Date &amp; Time</div>
                  <div style={{ color: "#0C2454", fontWeight: 700 }}>
                    {selectedAppt.dateLabel} · {selectedAppt.timeSlot}
                  </div>
                </div>
                <div>
                  <div style={{ color: "#64748b", fontSize: "0.73rem", fontWeight: 600 }}>Queue &amp; Token</div>
                  <div style={{ color: "#075b67", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Hash size={13} /> Appt #{selectedAppt.appointmentNumber || 1} ·{" "}
                    {queuePos > 1 ? `Queue #${queuePos}` : "Slot Assigned"}
                  </div>
                </div>
                <div>
                  <div style={{ color: "#64748b", fontSize: "0.73rem", fontWeight: 600 }}>Payment Status</div>
                  <div style={{ color: "#0C2454", fontWeight: 700 }}>
                    {selectedAppt.paymentStatus || "Paid"}{" "}
                    {selectedAppt.paymentAmount ? `(₹${selectedAppt.paymentAmount})` : ""}
                  </div>
                </div>
                <div>
                  <div style={{ color: "#64748b", fontSize: "0.73rem", fontWeight: 600 }}>Estimated Reach Time</div>
                  <div style={{ color: "#0C2454", fontWeight: 700 }}>
                    {selectedAppt.estimatedReachTime || "15 min before slot"}
                  </div>
                </div>
              </div>

              {(selectedAppt.clinicAddress || selectedAppt.clinicName) && (
                <div
                  style={{
                    background: "#eef8fc",
                    border: "1px solid #cce7ee",
                    borderRadius: 10,
                    padding: "0.65rem 0.85rem",
                    fontSize: "0.82rem",
                    color: "#0C2454",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    marginBottom: "0.85rem",
                  }}
                >
                  <MapPin size={15} color="#0b848c" />
                  <span>
                    <strong>Clinic:</strong> {selectedAppt.clinicAddress || selectedAppt.clinicName}
                  </span>
                </div>
              )}

              {selectedAppt.rescheduledNotice && (
                <div
                  style={{
                    background: "#f3e8ff",
                    border: "1px solid #d8b4fe",
                    borderRadius: 10,
                    padding: "0.62rem 0.85rem",
                    fontSize: "0.81rem",
                    color: "#6b21a8",
                    marginBottom: "0.85rem",
                  }}
                >
                  <strong>Reschedule Note:</strong> {selectedAppt.rescheduledNotice}
                </div>
              )}

              {selectedAppt.cancellationMessage && (
                <div
                  style={{
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    borderRadius: 10,
                    padding: "0.62rem 0.85rem",
                    fontSize: "0.81rem",
                    color: "#b91c1c",
                    marginBottom: "0.85rem",
                  }}
                >
                  <strong>Cancellation Note:</strong> {selectedAppt.cancellationMessage}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
                {isActive && isOnline && (
                  <button
                    type="button"
                    className="vb-btn-primary-rect"
                    onClick={() => {
                      const preferredMode = (selectedAppt.mode || "").toLowerCase().includes("chat")
                        ? "chat"
                        : "video";
                      setSelectedAppt(null);
                      navigate("/patient/telemedicine", {
                        state: {
                          appointmentId: selectedAppt._id,
                          doctorName: selectedAppt.doctorName,
                          preferredMode,
                        },
                      });
                    }}
                  >
                    <Video size={15} /> Open Consultation
                  </button>
                )}

                {isActive && (
                  <button
                    type="button"
                    disabled={busyId === selectedAppt._id}
                    onClick={() => handleCancel(selectedAppt)}
                    className="vb-btn-outline-rect"
                    style={{ color: "#dc2626", borderColor: "#fecaca" }}
                  >
                    <XCircle size={15} />
                    {busyId === selectedAppt._id ? "Cancelling..." : "Cancel Appointment"}
                  </button>
                )}

                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  onClick={() => setSelectedAppt(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
