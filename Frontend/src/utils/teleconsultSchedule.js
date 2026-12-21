/**
 * Helpers for Telemedicine schedule locking, live countdown timers, and real device checks.
 */

function parseTime12h(timeStr = "", baseDate = new Date()) {
  const match = String(timeStr).trim().match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridian = match[3].toUpperCase();
  if (meridian === "PM" && hours !== 12) hours += 12;
  if (meridian === "AM" && hours === 12) hours = 0;

  const d = new Date(baseDate.getTime());
  d.setHours(hours, minutes, 0, 0);
  return d;
}

// Parses an appointment's ISO date or label into a local midnight Date object.
function parseAppointmentBaseDate(appt) {
  if (!appt) return null;
  if (appt.dateIso && /^\d{4}-\d{2}-\d{2}$/.test(appt.dateIso)) {
    const [y, m, day] = appt.dateIso.split("-").map(Number);
    return new Date(y, m - 1, day, 0, 0, 0, 0);
  }
  if (appt.dateLabel) {
    const clean = String(appt.dateLabel)
      .replace(/^Today,\s*/i, "")
      .replace(/^Tomorrow,\s*/i, "");
    const parsed = new Date(clean);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return null;
}

// Calculates the exact consultation start and end timestamps from date and time slot.
export function parseAppointmentWindow(appt) {
  const baseDate = parseAppointmentBaseDate(appt);
  if (!baseDate) return { startMs: null, endMs: null };

  const slotStr = String(appt?.timeSlot || "");
  const parts = slotStr.split(/[-–]/).map((s) => s.trim());
  const startDate = parts[0] ? parseTime12h(parts[0], baseDate) : null;
  const endDate = parts[1]
    ? parseTime12h(parts[1], baseDate)
    : startDate
    ? new Date(startDate.getTime() + 30 * 60 * 1000)
    : null;

  return {
    startMs: startDate ? startDate.getTime() : null,
    endMs: endDate ? endDate.getTime() : null,
    startTimeLabel: parts[0] || "",
  };
}

// Formats remaining wait milliseconds into HH:MM:SS countdown text.
export function formatCountdownHms(totalSeconds = 0) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = String(Math.floor(safe / 3600)).padStart(2, "0");
  const mins = String(Math.floor((safe % 3600) / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${hrs}:${mins}:${secs}`;
}

// Formats active consultation elapsed milliseconds into MM:SS timer text.
export function formatDurationMmSs(totalSeconds = 0) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = String(Math.floor((safe % 3600) / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${mins}:${secs}`;
  }
  return `${mins}:${secs}`;
}

// Evaluates whether an appointment is locked, open for joining, or past its window.
export function getConsultationAvailability(appt, nowMs = Date.now(), forceOverride = false) {
  if (!appt) {
    return {
      isLocked: false,
      reason: "none",
      secondsUntilStart: 0,
      countdownHms: "00:00:00",
      startTimeLabel: "",
    };
  }

  const { startMs, startTimeLabel } = parseAppointmentWindow(appt);

  // Doctor explicitly overrode the waiting lock -> open anytime immediately
  if (forceOverride || appt.lockOverridden) {
    return {
      isLocked: false,
      reason: "overridden",
      secondsUntilStart: 0,
      countdownHms: "00:00:00",
      startTimeLabel,
    };
  }

  // Future scheduled start or Pending approval -> Consultation Locked
  if (appt.status === "Pending") {
    const diffSec = startMs && startMs > nowMs ? Math.ceil((startMs - nowMs) / 1000) : 0;
    return {
      isLocked: true,
      reason: "pending",
      secondsUntilStart: diffSec,
      countdownHms: formatCountdownHms(diffSec),
      startTimeLabel,
    };
  }

  if (appt.status === "Confirmed" && startMs && nowMs < startMs) {
    const diffSec = Math.ceil((startMs - nowMs) / 1000);
    return {
      isLocked: true,
      reason: "scheduled",
      secondsUntilStart: diffSec,
      countdownHms: formatCountdownHms(diffSec),
      startTimeLabel,
    };
  }

  return {
    isLocked: false,
    reason: "ready",
    secondsUntilStart: 0,
    countdownHms: "00:00:00",
    startTimeLabel,
  };
}

// Determines consultation UI mode (physical, chat, audio, or video) from appointment data.
export function normalizePreferredTeleMode(apptMode = "", override = "") {
  const raw = String(override || apptMode || "").toLowerCase();
  if (raw.includes("physical") || raw.includes("person") || raw.includes("clinic")) {
    return "physical";
  }
  if (raw.includes("chat") || raw.includes("text")) {
    return "chat";
  }
  if (raw.includes("audio") || raw.includes("voice")) {
    return "audio";
  }
  return "video";
}
