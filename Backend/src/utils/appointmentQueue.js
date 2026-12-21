import Appointment from "../models/Appointment.js";

// Escapes special regex characters for exact doctor name matching in queue queries.
function escapeRegex(value = "") {
  return value.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Parses a 12-hour or 24-hour time token into minutes since midnight.
export function parseTimeTokenToMinutes(token = "") {
  const clean = String(token || "").trim();
  const match12 = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let hours = Number(match12[1]);
    const minutes = Number(match12[2]);
    const meridiem = match12[3].toUpperCase();
    if (meridiem === "PM" && hours !== 12) hours += 12;
    if (meridiem === "AM" && hours === 12) hours = 0;
    if (hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60) {
      return hours * 60 + minutes;
    }
    return null;
  }
  const match24 = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hours = Number(match24[1]);
    const minutes = Number(match24[2]);
    if (hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60) {
      return hours * 60 + minutes;
    }
  }
  return null;
}

// Technology: JavaScript Time Parser & MongoDB Appointment Queue Helper
export function parseSlotStartMinutes(timeSlot = "") {
  const parts = String(timeSlot || "").split(/[-–—]/).map((s) => s.trim());
  const parsed = parts[0] ? parseTimeTokenToMinutes(parts[0]) : null;
  return parsed !== null ? parsed : 10 * 60; // fallback 10:00 AM
}

// Parses "11:00 AM – 11:30 AM" into { startMinutes, endMinutes }.
export function parseSlotRange(timeSlot = "") {
  const clean = String(timeSlot || "").trim();
  if (!clean) return null;
  const parts = clean.split(/[-–—]/).map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return null;
  const startMinutes = parseTimeTokenToMinutes(parts[0]);
  if (startMinutes === null) return null;
  const parsedEnd = parts[1] ? parseTimeTokenToMinutes(parts[1]) : null;
  const endMinutes =
    parsedEnd !== null && parsedEnd > startMinutes ? parsedEnd : startMinutes + 30;
  return { startMinutes, endMinutes };
}

// Returns true when two slot strings overlap in time or match verbatim.
export function slotsOverlap(slotA = "", slotB = "") {
  const aClean = String(slotA || "").trim();
  const bClean = String(slotB || "").trim();
  if (!aClean || !bClean) return false;
  if (aClean.toLowerCase() === bClean.toLowerCase()) return true;
  const rangeA = parseSlotRange(aClean);
  const rangeB = parseSlotRange(bClean);
  if (!rangeA || !rangeB) return false;
  return rangeA.startMinutes < rangeB.endMinutes && rangeA.endMinutes > rangeB.startMinutes;
}

// Finds the first booked slot overlapping candidateSlot, or null.
export function findConflictingSlot(candidateSlot = "", bookedSlots = []) {
  if (!candidateSlot || !Array.isArray(bookedSlots)) return null;
  return bookedSlots.find((booked) => slotsOverlap(candidateSlot, booked)) || null;
}

/**
 * Format minutes since midnight into "hh:mm AM/PM".
 */
export function formatMinutesToTime(totalMinutes) {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const mins = wrapped % 60;
  const meridiem = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, "0")} ${meridiem}`;
}

export function formatSlotRange(startMinutes, durationMinutes = 30) {
  return `${formatMinutesToTime(startMinutes)} – ${formatMinutesToTime(startMinutes + durationMinutes)}`;
}

// Computes local YYYY-MM-DD and current minute-of-day using client tzOffsetMinutes (or server local).
export function getLocalClock(tzOffsetMinutes = null) {
  const offset =
    Number.isFinite(Number(tzOffsetMinutes)) && Math.abs(Number(tzOffsetMinutes)) <= 840
      ? Number(tzOffsetMinutes)
      : new Date().getTimezoneOffset();
  const shifted = new Date(Date.now() - offset * 60_000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return {
    todayIso: `${y}-${m}-${d}`,
    nowMinutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}

// Returns true when timeSlot's start time has already passed for dateIso.
export function isSlotInPastForDate(timeSlot = "", dateIso = "", tzOffsetMinutes = null) {
  if (!dateIso) return false;
  const { todayIso, nowMinutes } = getLocalClock(tzOffsetMinutes);
  if (dateIso < todayIso) return true;
  if (dateIso > todayIso) return false;
  const range = parseSlotRange(timeSlot);
  if (!range) return true;
  return range.startMinutes <= nowMinutes || range.startMinutes + 30 > 24 * 60;
}

// Finds the next non-overlapping, future 30-min slot after preferredSlot.
export function findNextAvailableSlot(preferredSlot = "", bookedSlots = [], dateIso = "", tzOffsetMinutes = null) {
  const { todayIso, nowMinutes } = getLocalClock(tzOffsetMinutes);
  const isToday = dateIso === todayIso;
  const minFutureStart = isToday ? Math.ceil((nowMinutes + 1) / 30) * 30 : 0;

  const parsedPref = parseSlotRange(preferredSlot);
  const rawStart = parsedPref ? parsedPref.startMinutes : 11 * 60;
  let cursor = Math.max(rawStart, minFutureStart);
  const duration = 30;

  for (let i = 0; i < 48 && cursor + duration <= 24 * 60; i += 1) {
    const candidate = formatSlotRange(cursor, duration);
    const conflict = findConflictingSlot(candidate, bookedSlots);
    const past = isSlotInPastForDate(candidate, dateIso, tzOffsetMinutes);
    if (!conflict && !past) {
      return candidate;
    }
    const conflictRange = conflict ? parseSlotRange(conflict) : null;
    cursor =
      conflictRange && conflictRange.endMinutes > cursor
        ? conflictRange.endMinutes
        : cursor + 30;
  }

  cursor = Math.max(9 * 60, minFutureStart);
  const scanEnd = isToday ? 24 * 60 : 21 * 60 + 30;
  while (cursor + duration <= scanEnd) {
    const candidate = formatSlotRange(cursor, duration);
    const conflict = findConflictingSlot(candidate, bookedSlots);
    const past = isSlotInPastForDate(candidate, dateIso, tzOffsetMinutes);
    if (!conflict && !past) {
      return candidate;
    }
    const conflictRange = conflict ? parseSlotRange(conflict) : null;
    cursor =
      conflictRange && conflictRange.endMinutes > cursor
        ? conflictRange.endMinutes
        : cursor + 30;
  }

  return "";
}

// Technology: JavaScript Queue Helper (Computes clinic arrival/standby time)
export function computeEstimatedReachTime(timeSlot = "", queuePosition = 1) {
  const startMinutes = parseSlotStartMinutes(timeSlot);
  if (!queuePosition || queuePosition <= 1) {
    return formatMinutesToTime(startMinutes - 15);
  }
  const standbyMinutes = startMinutes + (queuePosition - 1) * 15;
  return `${formatMinutesToTime(standbyMinutes)} (Standby · Queue #${queuePosition})`;
}

/**
 * Compute the next sequential appointment number for a doctor on a specific date.
 */
export async function getNextAppointmentNumber(doctorName, dateLabel) {
  const regex = new RegExp(`^${escapeRegex(doctorName)}$`, "i");
  const latest = await Appointment.findOne({ doctorName: regex, dateLabel })
    .sort({ appointmentNumber: -1 })
    .select("appointmentNumber")
    .lean();

  if (latest?.appointmentNumber) {
    return latest.appointmentNumber + 1;
  }

  const existingCount = await Appointment.countDocuments({ doctorName: regex, dateLabel });
  return existingCount + 1;
}

// Technology: MongoDB Mongoose FIFO Queue Engine (Promotes next waiting patient automatically)
export async function recalculateSlotQueue(doctorName, dateLabel, timeSlot) {
  const regex = new RegExp(`^${escapeRegex(doctorName)}$`, "i");
  const activeList = await Appointment.find({
    doctorName: regex,
    dateLabel,
    timeSlot,
    status: { $in: ["Pending", "Confirmed"] },
  }).sort({ appointmentNumber: 1, createdAt: 1 });

  let promotedAppointment = null;

  for (let i = 0; i < activeList.length; i += 1) {
    const appt = activeList[i];
    const nextPos = i + 1;
    const nextWaitlisted = i > 0;
    const wasWaitlisted = Boolean(appt.isWaitlisted);
    const nextReachTime = computeEstimatedReachTime(timeSlot, nextPos);

    let changed = false;
    if (!appt.appointmentNumber) {
      appt.appointmentNumber = nextPos;
      changed = true;
    }
    if (appt.queuePosition !== nextPos) {
      appt.queuePosition = nextPos;
      changed = true;
    }
    if (Boolean(appt.isWaitlisted) !== nextWaitlisted) {
      appt.isWaitlisted = nextWaitlisted;
      changed = true;
    }
    if (appt.estimatedReachTime !== nextReachTime) {
      appt.estimatedReachTime = nextReachTime;
      changed = true;
    }

    // Automatically hand the slot to the right next person in queue
    if (wasWaitlisted && !nextWaitlisted) {
      appt.promotedFromWaitlist = true;
      appt.promotedAt = new Date();
      promotedAppointment = appt;
      changed = true;
    }

    if (changed) {
      await appt.save();
    }
  }

  return { activeCount: activeList.length, promotedAppointment };
}
