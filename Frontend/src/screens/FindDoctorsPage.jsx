"use client";

// Technology: Next.js App Router, React, OpenStreetMap Distance Tracking & Booking
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "../utils/appNavigation";
import {
  Search,
  MapPin,
  Star,
  Calendar,
  CheckCircle2,
  Building2,
  Clock,
  Users,
  CreditCard,
  Award,
  Phone,
  ArrowLeft,
  Lock,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { DoctorAvatar } from "../components/DoctorAvatar";
import { ClinicMapTracker } from "../components/ClinicMapTracker";
import { PaginationControls } from "../components/PaginationControls";
import { DoctorCardListSkeleton } from "../components/Skeleton";
import {
  BookingCalendar,
  formatAppointmentDateLabel,
  toLocalIsoDate,
} from "../components/BookingCalendar";
import {
  BOOKING_TIME_SLOTS,
  CUSTOM_SLOT_OPTION,
  buildCustomSlotLabel,
  findConflictingBooking,
  findNextAvailableSlot,
  formatMinutes24h,
  getCurrentLocalMinutes,
  getTomorrowIso,
  isSlotInPast,
  parseSlotRange,
} from "../utils/bookingSlots";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

// Extracts Physical, Video, and Chat consultation fees with safe defaults.
function getDoctorModeFees(doc = {}) {
  const video = Number(doc?.fees?.video || doc?.fee || 500) || 500;
  const physical = Number(doc?.fees?.physical) > video ? Number(doc.fees.physical) : video + 200;
  const chat =
    Number(doc?.fees?.chat) > 0 && Number(doc?.fees?.chat) < video
      ? Number(doc.fees.chat)
      : Math.max(100, video - 150);
  return { physical, video, chat };
}

// Returns the matching fee amount for the selected consultation mode.
function getSelectedModeFee(doc, mode = "Video Consultation") {
  const fees = getDoctorModeFees(doc);
  const lower = String(mode || "").toLowerCase();
  if (lower.includes("physical") || lower.includes("person")) return fees.physical;
  if (lower.includes("chat")) return fees.chat;
  return fees.video;
}

// Extracts numeric review count from labels like '1.2k reviews' for AI ranking.
function parseReviewsCount(doc = {}) {
  const dbCount = Number(doc.reviewCount || 0) || 0;
  const label = String(doc.reviewsLabel || "").trim().toLowerCase();
  let labelCount = 0;
  const match = label.match(/([\d.]+)\s*(k)?/);
  if (match) {
    const num = Number(match[1]);
    if (Number.isFinite(num)) {
      labelCount = match[2] === "k" ? Math.round(num * 1000) : Math.round(num);
    }
  }
  return Math.max(dbCount, labelCount);
}

// React UI component (FindDoctorsPage) rendering part of FindDoctorsPage.
export function FindDoctorsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [nearbyBanner, setNearbyBanner] = useState("");
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("All Specialties");
  const [maxFee, setMaxFee] = useState("");
  const [availability, setAvailability] = useState("Availability");
  const [ratingFilter, setRatingFilter] = useState("");
  const [reviewsFilter, setReviewsFilter] = useState("");
  const [docPage, setDocPage] = useState(1);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [bookingDoc, setBookingDoc] = useState(null);
  const [bookingStep, setBookingStep] = useState("details"); // "details" | "payment"
  const [bookingDateIso, setBookingDateIso] = useState(() => toLocalIsoDate(new Date()));
  const [bookingSlot, setBookingSlot] = useState(BOOKING_TIME_SLOTS[0]);
  const [slotMode, setSlotMode] = useState("preset"); // "preset" | "custom"
  const [customStartTime, setCustomStartTime] = useState("10:00");
  const [nextSlotOffer, setNextSlotOffer] = useState("");
  const [bookingMode, setBookingMode] = useState("Video Consultation");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [paymentInput, setPaymentInput] = useState("siddhant@okaxis");
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [showModalMap, setShowModalMap] = useState(true);
  const [patientSavedAddress, setPatientSavedAddress] = useState("Andheri East, Mumbai");
  const [queueSummary, setQueueSummary] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState("");
  const [apptRefreshKey, setApptRefreshKey] = useState(0);
  const [patientAppointments, setPatientAppointments] = useState([]);
  const [nowTick, setNowTick] = useState(() => new Date());

  const bookingDate = formatAppointmentDateLabel(bookingDateIso);
  const isTodaySelected = bookingDateIso === toLocalIsoDate(nowTick);
  const tomorrowIso = getTomorrowIso(nowTick);
  const tomorrowLabel = formatAppointmentDateLabel(tomorrowIso);

  useEffect(() => {
    if (!bookingDoc) return undefined;
    setNowTick(new Date());
    const id = setInterval(() => setNowTick(new Date()), 30000);
    return () => clearInterval(id);
  }, [bookingDoc]);

  // Fetches filtered doctors from the Express backend based on search, specialty, and fee.
  async function fetchDoctors(overrides = {}) {
    setLoadingDoctors(true);
    const params = {
      search: overrides.search ?? search,
      specialty: overrides.specialty ?? specialty,
      maxFee: overrides.maxFee ?? maxFee,
      availability: overrides.availability ?? availability,
    };
    try {
      const res = await api.getDoctors(params);
      const list = res.data || [];
      setDoctors(list);
      setNearbyBanner("");

      const preselect = location.state?.preselectDoctorName;
      if (preselect) {
        const matched = list.find((d) => d.name.toLowerCase() === preselect.toLowerCase());
        if (matched) {
          setSelectedDoctor(matched);
          if (location.state?.openBooking) {
            openBookingModal(matched);
          }
          return;
        }
      }
      if (list.length && !selectedDoctor) {
        setSelectedDoctor(list[0]);
      }
    } finally {
      setLoadingDoctors(false);
    }
  }

  // Fetches the signed-in patient's appointments to display queue and completion badges.
  function loadPatientAppointments() {
    const pCode = user?.patientCode || "P00128";
    api
      .getAppointments({ patientCode: pCode })
      .then((res) => {
        const all = res.data || [];
        const currentName = (user?.name || "").toLowerCase().trim();
        const mine = currentName
          ? all.filter((a) => (a.patientName || "").toLowerCase().trim() === currentName)
          : all;
        setPatientAppointments(mine);
      })
      .catch(() => {});
  }

  useEffect(() => {
    fetchDoctors();
    loadPatientAppointments();
    const pCode = user?.patientCode || "P00128";
    api
      .getRecordByCode(pCode)
      .then((res) => {
        if (res.data?.address) {
          setPatientSavedAddress(res.data.address);
        }
      })
      .catch(() => {});
  }, [apptRefreshKey]);

  function applySlotChoice(slotLabel, { advanceToPayment = false } = {}) {
    if (!slotLabel) return;
    setBookingError("");
    setNextSlotOffer("");
    if (BOOKING_TIME_SLOTS.includes(slotLabel)) {
      setSlotMode("preset");
      setBookingSlot(slotLabel);
    } else {
      const range = parseSlotRange(slotLabel);
      setSlotMode("custom");
      if (range) {
        setCustomStartTime(formatMinutes24h(range.startMinutes));
      }
      setBookingSlot(slotLabel);
    }
    if (advanceToPayment) {
      setBookingStep("payment");
    }
  }

  useEffect(() => {
    if (!bookingDoc) {
      setQueueSummary(null);
      return;
    }
    const now = new Date();
    api
      .getAppointmentQueueSummary({
        doctorName: bookingDoc.name,
        dateIso: bookingDateIso,
        dateLabel: bookingDate,
        timeSlot: bookingSlot,
      })
      .then((res) => {
        const data = res.data || null;
        setQueueSummary(data);
        const booked = data?.bookedSlots || [];
        if (
          slotMode === "preset" &&
          (!bookingSlot ||
            findConflictingBooking(bookingSlot, booked) ||
            isSlotInPast(bookingSlot, bookingDateIso, now))
        ) {
          const firstPreset = BOOKING_TIME_SLOTS.find(
            (s) => !findConflictingBooking(s, booked) && !isSlotInPast(s, bookingDateIso, now)
          );
          if (firstPreset) {
            setBookingSlot(firstPreset);
          } else {
            const nextCustom = findNextAvailableSlot(
              BOOKING_TIME_SLOTS[0],
              booked,
              bookingDateIso,
              now
            );
            if (nextCustom) {
              const range = parseSlotRange(nextCustom);
              setSlotMode("custom");
              if (range) setCustomStartTime(formatMinutes24h(range.startMinutes));
              setBookingSlot(nextCustom);
            } else {
              setBookingSlot("");
            }
          }
        }
      })
      .catch(() => setQueueSummary(null));
  }, [bookingDoc, bookingDateIso, bookingDate, bookingSlot, slotMode]);

  // Opens the appointment booking modal with calendar, fee options, and map tracker.
  function openBookingModal(doc) {
    const now = new Date();
    setNowTick(now);
    setBookingDoc(doc);
    setBookingStep("details");
    setBookingDateIso(toLocalIsoDate(now));
    setSlotMode("preset");
    setCustomStartTime(formatMinutes24h(Math.ceil((getCurrentLocalMinutes(now) + 1) / 30) * 30));
    setBookingSlot(BOOKING_TIME_SLOTS[0]);
    setBookingError("");
    setNextSlotOffer("");
    setShowModalMap(true);
  }

  // Handles the 2-step booking & payment flow and creates the patient's appointment.
  async function handleConfirmBooking(e) {
    e.preventDefault();
    if (!bookingDoc) return;
    if (bookingStep === "details") {
      const now = new Date();
      setNowTick(now);
      const todayIso = toLocalIsoDate(now);
      if (bookingDateIso < todayIso) {
        setBookingError("Past dates cannot be selected. Please pick today or a future date.");
        return;
      }
      const booked = queueSummary?.bookedSlots || [];
      if (!bookingSlot || isSlotInPast(bookingSlot, bookingDateIso, now)) {
        const nextOpen = findNextAvailableSlot(
          bookingSlot || BOOKING_TIME_SLOTS[0],
          booked,
          bookingDateIso,
          now
        );
        setNextSlotOffer(nextOpen);
        setBookingError(
          nextOpen
            ? `${bookingSlot || "Selected time"} has already passed. Next available upcoming slot: ${nextOpen}.`
            : "This time has already passed and no upcoming slots remain today. Please pick another date."
        );
        return;
      }
      const conflict = findConflictingBooking(bookingSlot, booked);
      if (conflict) {
        const nextOpen = findNextAvailableSlot(
          bookingSlot || BOOKING_TIME_SLOTS[0],
          booked,
          bookingDateIso,
          now
        );
        if (nextOpen) {
          setNextSlotOffer(nextOpen);
          setBookingError(
            `${bookingSlot} overlaps an existing booking (${conflict}). Next available slot: ${nextOpen}.`
          );
        } else {
          setBookingError("No available time slot left for this date. Please pick another date.");
        }
        return;
      }
      setBookingError("");
      setNextSlotOffer("");
      setBookingStep("payment");
      return;
    }

    setPaymentBusy(true);
    setBookingError("");
    try {
      const clinicAddress =
        bookingDoc.fullAddress || [bookingDoc.clinic, bookingDoc.city].filter(Boolean).join(", ");
      const selectedFee = getSelectedModeFee(bookingDoc, bookingMode);
      const res = await api.createAppointment({
        patientCode: user?.patientCode || "P00128",
        patientName: user?.name || "Siddhant Angane",
        doctorName: bookingDoc.name,
        doctorEmail: bookingDoc.email || "",
        doctorSpecialty: bookingDoc.specialty,
        doctorRating: bookingDoc.rating,
        doctorReviews: bookingDoc.reviewsLabel,
        avatarId: bookingDoc.avatarId,
        clinicName: bookingDoc.clinic || "",
        clinicAddress,
        dateIso: bookingDateIso,
        dateLabel: bookingDate,
        timeSlot: bookingSlot,
        mode: bookingMode,
        paymentAmount: selectedFee,
        paymentMethod,
      });
      const created = res.data;
      const queueNote = created?.isWaitlisted
        ? `Queue #${created.queuePosition} (Auto-assigned if ahead patient cancels)`
        : `Queue #1 (Slot Assigned)`;
      const reachNote = created?.estimatedReachTime
        ? ` · Reach clinic by ${created.estimatedReachTime}`
        : "";
      setBookingSuccess(
        `Payment of ₹${created?.paymentAmount || selectedFee} successful (${paymentMethod})! ${bookingMode} request sent to ${bookingDoc.name} for ${bookingDate} · Appt #${created?.appointmentNumber || 1} · ${queueNote}${reachNote}`
      );
      setApptRefreshKey((k) => k + 1);
      setBookingDoc(null);
      setBookingStep("details");
      setNextSlotOffer("");
      setTimeout(() => setBookingSuccess(""), 7500);
    } catch (err) {
      if (err.data?.nextAvailableSlot) {
        setNextSlotOffer(err.data.nextAvailableSlot);
      }
      setBookingError(err.message || "Could not complete booking.");
    } finally {
      setPaymentBusy(false);
    }
  }

  const visibleDoctors = useMemo(() => {
    let list = [...doctors];

    if (ratingFilter && ratingFilter !== "highest") {
      const minRating = Number(ratingFilter);
      if (Number.isFinite(minRating)) {
        list = list.filter((d) => Number(d.rating || 0) >= minRating);
      }
    }

    if (reviewsFilter === "hasReviews") {
      list = list.filter((d) => parseReviewsCount(d) > 0);
    } else if (reviewsFilter && reviewsFilter !== "most") {
      const minReviews = Number(reviewsFilter);
      if (Number.isFinite(minReviews)) {
        list = list.filter((d) => parseReviewsCount(d) >= minReviews);
      }
    }

    if (ratingFilter === "highest" && reviewsFilter === "most") {
      list.sort(
        (a, b) =>
          Number(b.rating || 0) - Number(a.rating || 0) ||
          parseReviewsCount(b) - parseReviewsCount(a)
      );
    } else if (ratingFilter === "highest") {
      list.sort(
        (a, b) =>
          Number(b.rating || 0) - Number(a.rating || 0) ||
          parseReviewsCount(b) - parseReviewsCount(a)
      );
    } else if (reviewsFilter === "most") {
      list.sort(
        (a, b) =>
          parseReviewsCount(b) - parseReviewsCount(a) ||
          Number(b.rating || 0) - Number(a.rating || 0)
      );
    }

    return list;
  }, [doctors, ratingFilter, reviewsFilter]);

  const DOCTORS_PER_PAGE = 3;
  const totalDocPages = Math.max(1, Math.ceil(visibleDoctors.length / DOCTORS_PER_PAGE));
  const safeDocPage = Math.min(docPage, totalDocPages);
  const pagedDoctors = visibleDoctors.slice(
    (safeDocPage - 1) * DOCTORS_PER_PAGE,
    safeDocPage * DOCTORS_PER_PAGE
  );

  useEffect(() => {
    setDocPage(1);
  }, [search, specialty, maxFee, availability, ratingFilter, reviewsFilter, doctors.length]);

  const activePinDoc =
    visibleDoctors.find((d) => d._id === selectedDoctor?._id) || pagedDoctors[0] || visibleDoctors[0];

  return (
    <PortalLayout mode="patient" fitViewport>
      <div className="vb-page-header">
        <div>
          <h1 className="vb-page-title">Find Doctors</h1>
          <p className="vb-page-subtitle">
            Search, filter and book appointments with the best doctors near you.
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchDoctors();
        }}
        style={{
          display: "grid",
          gridTemplateColumns: "1fr auto auto",
          gap: "0.75rem",
          marginBottom: "0.85rem",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.6rem",
            background: "#ffffff",
            border: "1px solid #d5e3ef",
            borderRadius: 12,
            padding: "0.65rem 1rem",
          }}
        >
          <Search size={18} color="#4e6785" />
          <input
            type="text"
            placeholder="Search by doctor name, specialty or clinic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ border: "none", outline: "none", flex: 1, fontSize: "0.92rem" }}
          />
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            background: "#ffffff",
            border: "1px solid #d5e3ef",
            borderRadius: 12,
            padding: "0.65rem 1rem",
            fontWeight: 600,
            fontSize: "0.9rem",
            color: "#0C2454",
          }}
        >
          <MapPin size={17} color="#0b848c" />
          <span>Mumbai, Maharashtra ▾</span>
        </div>

        <button type="submit" className="vb-btn-primary-rect" style={{ padding: "0 1.6rem" }}>
          Search
        </button>
      </form>

      {/* Filter Pills */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem", marginBottom: "1.1rem" }}>
        <select
          value={specialty}
          onChange={(e) => {
            setSpecialty(e.target.value);
            fetchDoctors({ specialty: e.target.value });
          }}
          style={{
            background: "#e1f4f6",
            border: "1px solid #9ad7dd",
            borderRadius: 9999,
            padding: "0.42rem 0.9rem",
            fontWeight: 600,
            fontSize: "0.84rem",
            color: "#0C2454",
          }}
        >
          <option>All Specialties</option>
          <option>General Physician</option>
          <option>Cardiologist</option>
          <option>Dermatologist</option>
        </select>

        <select
          value={maxFee}
          onChange={(e) => {
            setMaxFee(e.target.value);
            fetchDoctors({ maxFee: e.target.value });
          }}
          style={{
            background: "#ffffff",
            border: "1px solid #d5e3ef",
            borderRadius: 9999,
            padding: "0.42rem 0.9rem",
            fontSize: "0.84rem",
            color: "#0C2454",
          }}
        >
          <option value="">Consultation Fee</option>
          <option value="500">Up to ₹500</option>
          <option value="600">Up to ₹600</option>
          <option value="700">Up to ₹700</option>
        </select>

        <select
          value={availability}
          onChange={(e) => {
            setAvailability(e.target.value);
            fetchDoctors({ availability: e.target.value });
          }}
          style={{
            background: "#ffffff",
            border: "1px solid #d5e3ef",
            borderRadius: 9999,
            padding: "0.42rem 0.9rem",
            fontSize: "0.84rem",
            color: "#0C2454",
          }}
        >
          <option>Availability</option>
          <option>Today</option>
          <option>Tomorrow</option>
        </select>

        <select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value)}
          aria-label="Filter by ratings"
          style={{
            background: ratingFilter ? "#e1f4f6" : "#ffffff",
            border: ratingFilter ? "1px solid #9ad7dd" : "1px solid #d5e3ef",
            borderRadius: 9999,
            padding: "0.42rem 0.9rem",
            fontWeight: ratingFilter ? 600 : 400,
            fontSize: "0.84rem",
            color: "#0C2454",
          }}
        >
          <option value="">Ratings</option>
          <option value="highest">Highest Rated</option>
          <option value="4.8">★ 4.8 &amp; above</option>
          <option value="4.7">★ 4.7 &amp; above</option>
          <option value="4.5">★ 4.5 &amp; above</option>
        </select>

        <select
          value={reviewsFilter}
          onChange={(e) => setReviewsFilter(e.target.value)}
          aria-label="Filter by reviews"
          style={{
            background: reviewsFilter ? "#e1f4f6" : "#ffffff",
            border: reviewsFilter ? "1px solid #9ad7dd" : "1px solid #d5e3ef",
            borderRadius: 9999,
            padding: "0.42rem 0.9rem",
            fontWeight: reviewsFilter ? 600 : 400,
            fontSize: "0.84rem",
            color: "#0C2454",
          }}
        >
          <option value="">Reviews</option>
          <option value="most">Most Reviewed</option>
          <option value="1000">1,000+ Reviews</option>
          <option value="800">800+ Reviews</option>
          <option value="500">500+ Reviews</option>
          <option value="hasReviews">With Patient Reviews</option>
        </select>
      </div>

      {bookingSuccess && (
        <div
          style={{
            background: "#dcfce7",
            border: "1px solid #86efac",
            color: "#166534",
            padding: "0.75rem 1rem",
            borderRadius: 12,
            marginBottom: "1rem",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} /> {bookingSuccess}
        </div>
      )}

      {/* Map + Doctors Split View */}
      <div className="vb-split-find-docs">
        {/* Left Interactive OpenStreetMap + Distance Tracker Panel */}
        <div className="vb-card" style={{ padding: "0.75rem", display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}>
          <ClinicMapTracker
            doctors={visibleDoctors}
            selectedDoctor={activePinDoc}
            onSelectDoctor={(doc) => setSelectedDoctor(doc)}
            onNearbyDoctorsFound={(nearbyList, origin) => {
              setDoctors(nearbyList);
              setNearbyBanner(
                `Showing ${nearbyList.length} nearby doctor${nearbyList.length === 1 ? "" : "s"} sorted by distance from ${origin?.label || "your location"}`
              );
            }}
            patientAddressDefault={patientSavedAddress}
            showDirections
            height={265}
          />
        </div>

        {/* Right Doctor List (Paginated for fixed 100vh) */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", minHeight: 0, overflow: "hidden" }}>
          {nearbyBanner && (
            <div
              style={{
                background: "#eef8fc",
                border: "1px solid #bfe4ea",
                color: "#075b67",
                padding: "0.45rem 0.85rem",
                borderRadius: 10,
                fontSize: "0.8rem",
                fontWeight: 700,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexShrink: 0,
              }}
            >
              <span>{nearbyBanner}</span>
              <button
                type="button"
                onClick={() => fetchDoctors()}
                style={{ border: "none", background: "transparent", color: "#0b848c", fontWeight: 700, cursor: "pointer", fontSize: "0.78rem" }}
              >
                Reset
              </button>
            </div>
          )}
          <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: "0.62rem", overflow: "hidden" }}>
          {loadingDoctors && doctors.length === 0 ? (
            <DoctorCardListSkeleton count={3} />
          ) : visibleDoctors.length === 0 ? (
            <div className="vb-card" style={{ padding: "2rem", textAlign: "center", color: "#526a88" }}>
              No doctors match your current filters.
            </div>
          ) : (
            pagedDoctors.map((doc) => {
              const isSelected = activePinDoc?._id === doc._id;
              const docAppts = patientAppointments.filter(
                (a) => (a.doctorName || "").toLowerCase() === (doc.name || "").toLowerCase()
              );
              const activeDocAppt = docAppts.find((a) => ["Confirmed", "Pending"].includes(a.status));
              const completedDocAppt = docAppts.find((a) => a.status === "Completed");
              return (
                <div
                  key={doc._id}
                  className="vb-card"
                  onClick={() => {
                    setSelectedDoctor(doc);
                    navigate(`/patient/doctors/${doc._id}`, { state: { doctor: doc } });
                  }}
                  title={`View ${doc.name} details`}
                  style={{
                    padding: "0.78rem 1.05rem",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.85rem",
                    borderColor: isSelected ? "#6ec7cd" : "#e1edf5",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
                    <DoctorAvatar id={doc.avatarId} name={doc.name} size={68} rounded="14px" />
                    <div>
                      <h3 style={{ fontSize: "1.18rem", marginBottom: 2, color: "#0C2454" }}>
                        {doc.name}
                      </h3>
                      <div style={{ color: "#3d5575", fontSize: "0.92rem", marginBottom: 4 }}>
                        {doc.specialty}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.86rem", marginBottom: 4 }}>
                        <Star size={15} fill="#f59e0b" color="#f59e0b" />
                        <strong>{doc.rating}</strong>
                        <span style={{ color: "#526a88" }}>({doc.reviewsLabel})</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.84rem", color: "#3d5575", marginBottom: 6 }}>
                        <MapPin size={14} color="#0b848c" />
                        <span>{doc.distanceKm} km &nbsp;|&nbsp; {doc.clinic}</span>
                      </div>
                      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                        {completedDocAppt && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              background: "#dcfce7",
                              color: "#15803d",
                              padding: "0.2rem 0.65rem",
                              borderRadius: 9999,
                              fontSize: "0.75rem",
                              fontWeight: 700,
                            }}
                          >
                            <CheckCircle2 size={13} /> Appointment &amp; Consultation Completed ({completedDocAppt.dateLabel})
                          </span>
                        )}
                        {activeDocAppt && (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              background: activeDocAppt.status === "Confirmed" ? "#dff4f6" : "#fef3c7",
                              color: activeDocAppt.status === "Confirmed" ? "#075b67" : "#b45309",
                              padding: "0.2rem 0.65rem",
                              borderRadius: 9999,
                              fontSize: "0.75rem",
                              fontWeight: 700,
                            }}
                          >
                            {activeDocAppt.status === "Confirmed"
                              ? `Confirmed (${activeDocAppt.dateLabel})`
                              : `Pending Approval (${activeDocAppt.dateLabel})`}
                          </span>
                        )}
                        {(doc.languages || []).map((lang) => (
                          <span
                            key={lang}
                            style={{
                              background: "#eef6fc",
                              color: "#274166",
                              padding: "0.18rem 0.65rem",
                              borderRadius: 9999,
                              fontSize: "0.76rem",
                              fontWeight: 500,
                            }}
                          >
                            {lang}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    {(() => {
                      const modeFees = getDoctorModeFees(doc);
                      return (
                        <>
                          <div style={{ fontSize: "1.22rem", fontWeight: 800, color: "#0C2454" }}>
                            ₹{modeFees.chat} – ₹{modeFees.physical}
                          </div>
                          <div style={{ fontSize: "0.73rem", color: "#526a88", marginBottom: "0.55rem" }}>
                            Physical ₹{modeFees.physical} · Video ₹{modeFees.video} · Chat ₹{modeFees.chat}
                          </div>
                        </>
                      );
                    })()}
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", alignItems: "flex-end" }}>
                      <button
                        type="button"
                        className="vb-btn-primary-rect"
                        onClick={(e) => {
                          e.stopPropagation();
                          openBookingModal(doc);
                        }}
                      >
                        <Calendar size={15} /> Book Appointment
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          </div>
          <PaginationControls
            page={safeDocPage}
            totalPages={totalDocPages}
            totalItems={visibleDoctors.length}
            pageSize={DOCTORS_PER_PAGE}
            itemLabel={visibleDoctors.length === 1 ? "doctor" : "doctors"}
            onPageChange={setDocPage}
          />
        </div>
      </div>

      {/* Booking & Payment Modal */}
      {bookingDoc && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(12,36,84,0.46)",
            display: "grid",
            placeItems: "center",
            padding: "1rem",
            zIndex: 100,
          }}
          onClick={() => setBookingDoc(null)}
        >
          <form
            className="vb-card"
            style={{
              width: "min(680px, 95vw)",
              maxHeight: "92vh",
              overflowY: "auto",
              padding: "1.4rem 1.5rem",
            }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleConfirmBooking}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <div>
                <h3 style={{ marginBottom: 2 }}>
                  {bookingStep === "details" ? "Book Appointment" : "Complete Appointment Payment"}
                </h3>
                <p style={{ color: "#526a88", fontSize: "0.84rem" }}>
                  Step {bookingStep === "details" ? "1 of 2 · Schedule & Clinic Details" : "2 of 2 · Payment & Confirmation"}
                </p>
              </div>
              <span
                style={{
                  background: "#e1f5f6",
                  color: "#0b848c",
                  fontWeight: 800,
                  fontSize: "0.95rem",
                  padding: "0.35rem 0.85rem",
                  borderRadius: 9999,
                }}
              >
                ₹{getSelectedModeFee(bookingDoc, bookingMode)}
              </span>
            </div>

            {/* Targeted Doctor Info & Address Card */}
            <div
              style={{
                background: "#f8fcff",
                border: "1px solid #d9eaf4",
                borderRadius: 14,
                padding: "0.9rem 1rem",
                marginBottom: "1rem",
              }}
            >
              <div style={{ display: "flex", gap: "0.85rem", alignItems: "flex-start", flexWrap: "wrap" }}>
                <DoctorAvatar id={bookingDoc.avatarId} name={bookingDoc.name} size={62} rounded="14px" />
                <div style={{ flex: 1, minWidth: 210 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    <strong style={{ fontSize: "1.04rem", color: "#0C2454" }}>{bookingDoc.name}</strong>
                    <span style={{ fontSize: "0.75rem", fontWeight: 700, background: "#dff4f6", color: "#075b67", padding: "0.14rem 0.55rem", borderRadius: 9999 }}>
                      {bookingDoc.specialty}
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: "0.8rem", fontWeight: 600 }}>
                      <Star size={13} fill="#f59e0b" color="#f59e0b" /> {bookingDoc.rating} ({bookingDoc.reviewsLabel})
                    </span>
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "#4a6482", marginTop: 4, display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Award size={13} color="#0b848c" /> {bookingDoc.qualifications || "MBBS, MD"} · {bookingDoc.experienceYears || "8+ Years"}
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Clock size={13} color="#0b848c" /> {bookingDoc.consultationHours || "Mon–Sat · 9:30 AM – 6:30 PM"}
                    </span>
                    {bookingDoc.phone && (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Phone size={13} color="#0b848c" /> {bookingDoc.phone}
                      </span>
                    )}
                  </div>
                  {bookingDoc.bio && (
                    <p style={{ fontSize: "0.78rem", color: "#526a88", marginTop: 5, lineHeight: 1.45 }}>
                      {bookingDoc.bio}
                    </p>
                  )}
                  <div style={{ fontSize: "0.8rem", color: "#0C2454", marginTop: 6, display: "flex", alignItems: "center", gap: 5 }}>
                    <MapPin size={14} color="#0b848c" />
                    <span>
                      <strong>Clinic Address:</strong>{" "}
                      {bookingDoc.fullAddress || `${bookingDoc.clinic}, ${bookingDoc.city}`}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {bookingError && (
              <div
                style={{
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#b91c1c",
                  padding: "0.65rem 0.85rem",
                  borderRadius: 10,
                  fontSize: "0.83rem",
                  fontWeight: 600,
                  marginBottom: "0.85rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.45rem",
                }}
              >
                <div>{bookingError}</div>
                {nextSlotOffer && (
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => applySlotChoice(nextSlotOffer)}
                      style={{
                        border: "1px solid #0a8d86",
                        background: "#e5f6f4",
                        color: "#07635e",
                        borderRadius: 8,
                        padding: "0.32rem 0.7rem",
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Switch to Next Available ({nextSlotOffer})
                    </button>
                  </div>
                )}
              </div>
            )}

            {bookingStep === "details" ? (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "1.15fr 0.85fr", gap: "0.9rem", marginBottom: "0.95rem" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "0.84rem", fontWeight: 700, marginBottom: 6, color: "#0C2454" }}>
                      Select Appointment Date (Past dates disabled)
                    </label>
                    <BookingCalendar
                      selectedIso={bookingDateIso}
                      onSelect={(iso) => {
                        setBookingDateIso(iso);
                        setSlotMode("preset");
                        setBookingSlot(BOOKING_TIME_SLOTS[0]);
                        setBookingError("");
                        setNextSlotOffer("");
                      }}
                    />
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "0.84rem", fontWeight: 700, marginBottom: 6, color: "#0C2454" }}>
                        Selected Date
                      </label>
                      <div
                        style={{
                          padding: "0.55rem 0.75rem",
                          borderRadius: 10,
                          background: "#eef8fc",
                          border: "1px solid #cce6f0",
                          fontWeight: 700,
                          fontSize: "0.86rem",
                          color: "#075b67",
                        }}
                      >
                        {bookingDate}
                      </div>
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "0.84rem", fontWeight: 700, marginBottom: 6, color: "#0C2454" }}>
                        Select Time Slot
                      </label>
                      {(() => {
                        const bookedSlots = queueSummary?.bookedSlots || [];
                        const conflictingSlot = findConflictingBooking(bookingSlot, bookedSlots);
                        const pastSlot = Boolean(
                          bookingSlot && isSlotInPast(bookingSlot, bookingDateIso, nowTick)
                        );
                        const nextOpenAfterSelected = findNextAvailableSlot(
                          bookingSlot || BOOKING_TIME_SLOTS[0],
                          bookedSlots,
                          bookingDateIso,
                          nowTick
                        );
                        const firstBookedPreset = BOOKING_TIME_SLOTS.find(
                          (s) =>
                            Boolean(findConflictingBooking(s, bookedSlots)) &&
                            !isSlotInPast(s, bookingDateIso, nowTick)
                        );
                        const nextAfterBookedPreset = firstBookedPreset
                          ? findNextAvailableSlot(firstBookedPreset, bookedSlots, bookingDateIso, nowTick)
                          : "";
                        const minTime24 = isTodaySelected
                          ? formatMinutes24h(Math.min(23 * 60 + 59, getCurrentLocalMinutes(nowTick) + 1))
                          : undefined;

                        return (
                          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                            <select
                              value={slotMode === "custom" ? CUSTOM_SLOT_OPTION : bookingSlot}
                              onChange={(e) => {
                                const val = e.target.value;
                                setBookingError("");
                                setNextSlotOffer("");
                                if (val === CUSTOM_SLOT_OPTION) {
                                  setSlotMode("custom");
                                  const candidate = buildCustomSlotLabel(customStartTime, 30);
                                  if (
                                    candidate &&
                                    !findConflictingBooking(candidate, bookedSlots) &&
                                    !isSlotInPast(candidate, bookingDateIso, nowTick)
                                  ) {
                                    setBookingSlot(candidate);
                                  } else {
                                    const openNext = findNextAvailableSlot(
                                      candidate || BOOKING_TIME_SLOTS[0],
                                      bookedSlots,
                                      bookingDateIso,
                                      nowTick
                                    );
                                    if (openNext) {
                                      const range = parseSlotRange(openNext);
                                      if (range) setCustomStartTime(formatMinutes24h(range.startMinutes));
                                      setBookingSlot(openNext);
                                    } else {
                                      setBookingSlot(candidate);
                                    }
                                  }
                                } else {
                                  setSlotMode("preset");
                                  setBookingSlot(val);
                                }
                              }}
                              style={{
                                width: "100%",
                                padding: "0.62rem 0.75rem",
                                borderRadius: 10,
                                border: "1px solid #cbdbe8",
                              }}
                            >
                              {BOOKING_TIME_SLOTS.map((slot) => {
                                const isBooked = Boolean(findConflictingBooking(slot, bookedSlots));
                                const isPassed = isSlotInPast(slot, bookingDateIso, nowTick);
                                return (
                                  <option key={slot} value={slot} disabled={isBooked || isPassed}>
                                    {isBooked
                                      ? `${slot} (Already Booked)`
                                      : isPassed
                                      ? `${slot} (Time Passed)`
                                      : slot}
                                  </option>
                                );
                              })}
                              <option value={CUSTOM_SLOT_OPTION}>+ Custom Time Slot...</option>
                            </select>

                            {slotMode === "custom" && (
                              <div
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "0.4rem",
                                  background: "#f8fcff",
                                  border: "1px solid #d5e6f2",
                                  borderRadius: 10,
                                  padding: "0.55rem 0.65rem",
                                }}
                              >
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
                                  <label style={{ fontSize: "0.75rem", fontWeight: 700, color: "#0C2454" }}>
                                    Start Time (30 min session)
                                  </label>
                                  <span style={{ fontSize: "0.74rem", fontWeight: 700, color: pastSlot || conflictingSlot ? "#b91c1c" : "#0b848c" }}>
                                    {bookingSlot || "Pick time"}
                                  </span>
                                </div>
                                <input
                                  type="time"
                                  min={minTime24}
                                  value={customStartTime}
                                  onChange={(e) => {
                                    const nextTime = e.target.value;
                                    setCustomStartTime(nextTime);
                                    setBookingError("");
                                    setNextSlotOffer("");
                                    setBookingSlot(buildCustomSlotLabel(nextTime, 30));
                                  }}
                                  style={{
                                    width: "100%",
                                    boxSizing: "border-box",
                                    padding: "0.45rem 0.6rem",
                                    borderRadius: 8,
                                    border: pastSlot || conflictingSlot ? "1.5px solid #dc2626" : "1px solid #cbdbe8",
                                    fontSize: "0.84rem",
                                    background: "#fff",
                                  }}
                                />
                              </div>
                            )}

                            {pastSlot && (
                              <div
                                style={{
                                  background: "#fef2f2",
                                  border: "1px solid #fecaca",
                                  color: "#b91c1c",
                                  borderRadius: 10,
                                  padding: "0.5rem 0.65rem",
                                  fontSize: "0.76rem",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "0.38rem",
                                }}
                              >
                                <div style={{ fontWeight: 700 }}>
                                  {bookingSlot} has already passed for {bookingDate}. Past times cannot be selected.
                                </div>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
                                  {nextOpenAfterSelected ? (
                                    <button
                                      type="button"
                                      onClick={() => applySlotChoice(nextOpenAfterSelected)}
                                      style={{
                                        border: "none",
                                        background: "#0a8d86",
                                        color: "#fff",
                                        borderRadius: 7,
                                        padding: "0.28rem 0.62rem",
                                        fontSize: "0.74rem",
                                        fontWeight: 700,
                                        cursor: "pointer",
                                      }}
                                    >
                                      Use Upcoming ({nextOpenAfterSelected})
                                    </button>
                                  ) : null}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setBookingDateIso(tomorrowIso);
                                      setSlotMode("preset");
                                      setBookingSlot(BOOKING_TIME_SLOTS[0]);
                                      setBookingError("");
                                    }}
                                    style={{
                                      border: "1px solid #0a8d86",
                                      background: "#ffffff",
                                      color: "#07635e",
                                      borderRadius: 7,
                                      padding: "0.25rem 0.58rem",
                                      fontSize: "0.74rem",
                                      fontWeight: 700,
                                      cursor: "pointer",
                                    }}
                                  >
                                    Switch to Tomorrow ({tomorrowLabel})
                                  </button>
                                </div>
                              </div>
                            )}

                            {!pastSlot && conflictingSlot && (
                              <div
                                style={{
                                  background: "#fff7ed",
                                  border: "1px solid #fed7aa",
                                  color: "#9a3412",
                                  borderRadius: 10,
                                  padding: "0.5rem 0.65rem",
                                  fontSize: "0.76rem",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "0.38rem",
                                }}
                              >
                                <div style={{ fontWeight: 700 }}>
                                  {bookingSlot} conflicts with an already booked slot ({conflictingSlot}).
                                </div>
                                {nextOpenAfterSelected ? (
                                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
                                    <span>Next available slot: <strong>{nextOpenAfterSelected}</strong></span>
                                    <button
                                      type="button"
                                      onClick={() => applySlotChoice(nextOpenAfterSelected, { advanceToPayment: true })}
                                      style={{
                                        border: "none",
                                        background: "#0a8d86",
                                        color: "#fff",
                                        borderRadius: 7,
                                        padding: "0.28rem 0.62rem",
                                        fontSize: "0.74rem",
                                        fontWeight: 700,
                                        cursor: "pointer",
                                      }}
                                    >
                                      Book {nextOpenAfterSelected} →
                                    </button>
                                  </div>
                                ) : (
                                  <span>No open slots left on {bookingDate}. Please choose another date.</span>
                                )}
                              </div>
                            )}

                            {!pastSlot && !conflictingSlot && slotMode === "preset" && firstBookedPreset && nextAfterBookedPreset && (
                              <div
                                style={{
                                  background: "#f0fdfa",
                                  border: "1px solid #ccfbf1",
                                  color: "#115e59",
                                  borderRadius: 9,
                                  padding: "0.42rem 0.6rem",
                                  fontSize: "0.74rem",
                                  display: "flex",
                                  flexWrap: "wrap",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  gap: "0.35rem",
                                }}
                              >
                                <span>
                                  {firstBookedPreset} is booked. Next open slot: <strong>{nextAfterBookedPreset}</strong>
                                </span>
                                {bookingSlot !== nextAfterBookedPreset && (
                                  <button
                                    type="button"
                                    onClick={() => applySlotChoice(nextAfterBookedPreset)}
                                    style={{
                                      border: "1px solid #0d9488",
                                      background: "#ffffff",
                                      color: "#0f766e",
                                      borderRadius: 6,
                                      padding: "0.18rem 0.48rem",
                                      fontSize: "0.72rem",
                                      fontWeight: 700,
                                      cursor: "pointer",
                                    }}
                                  >
                                    Select {nextAfterBookedPreset}
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "0.84rem", fontWeight: 700, marginBottom: 6, color: "#0C2454" }}>
                        Select Session Type
                      </label>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                        {(() => {
                          const modeFees = getDoctorModeFees(bookingDoc);
                          return [
                            { value: "Physical Consultation", label: "Physical Consultant", fee: modeFees.physical },
                            { value: "Video Consultation", label: "Video Call", fee: modeFees.video },
                            { value: "Chat Consultation", label: "Chat Session", fee: modeFees.chat },
                          ].map((opt) => {
                            const active = bookingMode === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => setBookingMode(opt.value)}
                                style={{
                                  padding: "0.55rem 0.75rem",
                                  borderRadius: 10,
                                  border: active ? "1.5px solid #0a8d86" : "1px solid #cbdbe8",
                                  background: active ? "#e5f6f4" : "#ffffff",
                                  color: active ? "#07635e" : "#334155",
                                  fontWeight: active ? 700 : 500,
                                  fontSize: "0.82rem",
                                  cursor: "pointer",
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                }}
                              >
                                <span>{opt.label}</span>
                                <strong>₹{opt.fee}</strong>
                              </button>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Slot Availability & Clinic Reach Time Preview */}
                {(() => {
                  const bookedSlots = queueSummary?.bookedSlots || [];
                  const conflictingSlot = findConflictingBooking(bookingSlot, bookedSlots);
                  const pastSlot = Boolean(
                    bookingSlot && isSlotInPast(bookingSlot, bookingDateIso, nowTick)
                  );
                  const nextOpenForChoice = findNextAvailableSlot(
                    bookingSlot || BOOKING_TIME_SLOTS[0],
                    bookedSlots,
                    bookingDateIso,
                    nowTick
                  );
                  const unavailable = !bookingSlot || Boolean(conflictingSlot) || pastSlot;
                  return (
                <div
                  style={{
                    background: unavailable ? "#fef2f2" : bookingMode === "Physical Consultation" ? "#eef8fc" : "#f8fcff",
                    border: unavailable ? "1px solid #fecaca" : "1px solid #d5e6f2",
                    borderRadius: 12,
                    padding: "0.75rem 0.9rem",
                    marginBottom: "0.95rem",
                    fontSize: "0.81rem",
                    color: "#274166",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.35rem",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontWeight: 700, color: unavailable ? "#b91c1c" : "#0C2454" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <Users size={14} color={unavailable ? "#dc2626" : "#0b848c"} />
                      {pastSlot
                        ? `Time Already Passed (${bookingSlot})`
                        : conflictingSlot
                        ? `Slot Already Booked (${conflictingSlot})`
                        : !bookingSlot
                        ? "No open time slot selected"
                        : `Slot Available (${bookingSlot})`}
                    </span>
                    {!unavailable && (
                      <span style={{ color: "#0b848c" }}>
                        Appt #{queueSummary?.nextAppointmentNumber || 1}
                      </span>
                    )}
                  </div>
                  {unavailable ? (
                    <div style={{ color: "#b91c1c", fontSize: "0.77rem", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
                      <span>
                        {pastSlot
                          ? nextOpenForChoice
                            ? `Cannot book a past time. Next upcoming slot: ${nextOpenForChoice}.`
                            : `All slots for ${bookingDate} have passed. Please switch to tomorrow or a future date.`
                          : nextOpenForChoice
                          ? `Cannot book this slot. Next available slot: ${nextOpenForChoice}.`
                          : `Every consultation slot for ${bookingDoc.name} on ${bookingDate} is already booked. Please choose another date.`}
                      </span>
                      {nextOpenForChoice && (
                        <button
                          type="button"
                          onClick={() => applySlotChoice(nextOpenForChoice)}
                          style={{
                            border: "1px solid #0a8d86",
                            background: "#ecfdf5",
                            color: "#065f46",
                            borderRadius: 7,
                            padding: "0.22rem 0.55rem",
                            fontSize: "0.74rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Use {nextOpenForChoice}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                      <Clock size={14} color="#0b848c" />
                      <span>
                        <strong>Time to Reach Clinic:</strong>{" "}
                        {queueSummary?.estimatedReachTime || "15 min prior to slot"}
                      </span>
                    </div>
                  )}
                </div>
                  );
                })()}

                {/* Clinic Map & Distance Tracker inside Booking Modal */}
                <div style={{ marginBottom: "1rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <span style={{ fontSize: "0.84rem", fontWeight: 700, color: "#0C2454" }}>
                      Clinic Location Map &amp; Patient Distance Tracker
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowModalMap((v) => !v)}
                      style={{
                        border: "none",
                        background: "transparent",
                        color: "#0b848c",
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {showModalMap ? "Hide Map" : "Show Map"}
                    </button>
                  </div>
                  {showModalMap && (
                    <ClinicMapTracker
                      doctors={[bookingDoc]}
                      selectedDoctor={bookingDoc}
                      patientAddressDefault={patientSavedAddress}
                      compact
                      showDirections={false}
                      height={195}
                    />
                  )}
                </div>

                <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
                  <button type="button" className="vb-btn-outline-rect" onClick={() => setBookingDoc(null)}>
                    Cancel
                  </button>
                  {(() => {
                    const bookedSlots = queueSummary?.bookedSlots || [];
                    const hasConflict = Boolean(findConflictingBooking(bookingSlot, bookedSlots));
                    const pastSlot = Boolean(
                      bookingSlot && isSlotInPast(bookingSlot, bookingDateIso, nowTick)
                    );
                    const canProceed = Boolean(bookingSlot) && !hasConflict && !pastSlot;
                    return (
                      <button
                        type="submit"
                        disabled={!canProceed}
                        className="vb-btn-primary-rect"
                        style={{ opacity: canProceed ? 1 : 0.55 }}
                      >
                        <CreditCard size={15} /> Proceed to Payment (₹{getSelectedModeFee(bookingDoc, bookingMode)})
                      </button>
                    );
                  })()}
                </div>
              </>
            ) : (
              <>
                {/* Payment Step */}
                <div
                  style={{
                    background: "#f4fafd",
                    border: "1px solid #d5e6f2",
                    borderRadius: 12,
                    padding: "0.9rem 1rem",
                    marginBottom: "1rem",
                    fontSize: "0.84rem",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.35rem",
                  }}
                >
                  <div style={{ fontWeight: 700, color: "#0C2454", marginBottom: 2 }}>
                    Appointment Payment Summary
                  </div>
                  <div><strong>Date &amp; Slot:</strong> {bookingDate} · {bookingSlot}</div>
                  <div><strong>Session Type:</strong> {bookingMode}</div>
                  <div>
                    <strong>Clinic:</strong>{" "}
                    {bookingDoc.fullAddress || `${bookingDoc.clinic}, ${bookingDoc.city}`}
                  </div>
                  <div style={{ borderTop: "1px solid #dcebf5", paddingTop: "0.45rem", marginTop: "0.25rem", display: "flex", justifyContent: "space-between", fontWeight: 800, color: "#0C2454", fontSize: "0.95rem" }}>
                    <span>Total Consultation Fee</span>
                    <span style={{ color: "#0b848c" }}>₹{getSelectedModeFee(bookingDoc, bookingMode)}</span>
                  </div>
                </div>

                <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, marginBottom: 6, color: "#0C2454" }}>
                  Select Payment Method
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.55rem", marginBottom: "0.85rem" }}>
                  {["UPI", "Card", "Net Banking"].map((method) => {
                    const active = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(method);
                          setPaymentInput(
                            method === "UPI"
                              ? "siddhant@okaxis"
                              : method === "Card"
                              ? "4242 •••• •••• 4242"
                              : "HDFC Bank"
                          );
                        }}
                        style={{
                          padding: "0.6rem 0.65rem",
                          borderRadius: 10,
                          border: active ? "1.5px solid #0a8d86" : "1px solid #cbdbe8",
                          background: active ? "#e5f6f4" : "#ffffff",
                          color: active ? "#07635e" : "#334155",
                          fontWeight: active ? 700 : 500,
                          fontSize: "0.84rem",
                          cursor: "pointer",
                        }}
                      >
                        {method}
                      </button>
                    );
                  })}
                </div>

                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: 5, color: "#334155" }}>
                  {paymentMethod === "UPI"
                    ? "Enter UPI ID"
                    : paymentMethod === "Card"
                    ? "Card Number"
                    : "Select Bank"}
                </label>
                <input
                  type="text"
                  value={paymentInput}
                  onChange={(e) => setPaymentInput(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "0.62rem 0.85rem",
                    borderRadius: 10,
                    border: "1px solid #cbdbe8",
                    marginBottom: "0.85rem",
                    fontSize: "0.88rem",
                  }}
                />

                <div
                  style={{
                    background: "#ecfdf5",
                    border: "1px solid #bbf7d0",
                    color: "#166534",
                    borderRadius: 10,
                    padding: "0.55rem 0.8rem",
                    fontSize: "0.79rem",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    marginBottom: "1rem",
                  }}
                >
                  <Lock size={14} />
                  <span>
                    100% refundable: If you cancel or the doctor declines, the full ₹{getSelectedModeFee(bookingDoc, bookingMode)} is automatically refunded.
                  </span>
                </div>

                <div style={{ display: "flex", gap: "0.75rem", justifyContent: "space-between" }}>
                  <button
                    type="button"
                    className="vb-btn-outline-rect"
                    onClick={() => setBookingStep("details")}
                  >
                    <ArrowLeft size={14} /> Back
                  </button>
                  <div style={{ display: "flex", gap: "0.65rem" }}>
                    <button type="button" className="vb-btn-outline-rect" onClick={() => setBookingDoc(null)}>
                      Cancel
                    </button>
                    <button type="submit" disabled={paymentBusy} className="vb-btn-primary-rect">
                      <CreditCard size={15} />
                      {paymentBusy
                        ? "Processing Payment..."
                        : `Pay ₹${getSelectedModeFee(bookingDoc, bookingMode)} & Send Request`}
                    </button>
                  </div>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </PortalLayout>
  );
}
