// Shared appointment slot parsing, overlap detection, custom formatting, and next-slot resolution.

export const BOOKING_TIME_SLOTS = [
  "11:00 AM – 11:30 AM",
  "4:00 PM – 4:30 PM",
  "6:30 PM – 7:00 PM",
];

export const CUSTOM_SLOT_OPTION = "__custom__";

// Parses either "11:00 AM" (12h) or "14:30" (24h) into minutes since midnight.
export function parseTimeTokenToMinutes(token = "") {
  const clean = String(token || "").trim();
  const match12 = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let hours = Number(match12[1]);
    const mins = Number(match12[2]);
    const meridiem = match12[3].toUpperCase();
    if (meridiem === "PM" && hours !== 12) hours += 12;
    if (meridiem === "AM" && hours === 12) hours = 0;
    if (hours >= 0 && hours < 24 && mins >= 0 && mins < 60) {
      return hours * 60 + mins;
    }
    return null;
  }

  const match24 = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hours = Number(match24[1]);
    const mins = Number(match24[2]);
    if (hours >= 0 && hours < 24 && mins >= 0 && mins < 60) {
      return hours * 60 + mins;
    }
  }
  return null;
}

// Formats minutes since midnight into "h:mm AM/PM".
export function formatMinutes12h(totalMinutes) {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const mins = wrapped % 60;
  const meridiem = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, "0")} ${meridiem}`;
}

// Formats minutes since midnight into HTML <input type="time"> "HH:MM".
export function formatMinutes24h(totalMinutes) {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const mins = wrapped % 60;
  return `${String(h24).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

// Converts an HTML time input ("14:15") into "2:15 PM – 2:45 PM".
export function buildCustomSlotLabel(startTime24 = "", durationMinutes = 30) {
  const startMins = parseTimeTokenToMinutes(startTime24);
  if (startMins === null) return "";
  return formatSlotRange(startMins, durationMinutes);
}

// Formats local YYYY-MM-DD from a Date instance.
export function getLocalIsoFromDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// Returns tomorrow's local calendar date formatted as YYYY-MM-DD.
export function getTomorrowIso(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return getLocalIsoFromDate(d);
}

// Returns current local minutes since midnight.
export function getCurrentLocalMinutes(now = new Date()) {
  return now.getHours() * 60 + now.getMinutes();
}

// Returns true when the slot start time is already in the past for dateIso.
export function isSlotInPast(slotStr = "", dateIso = "", now = new Date()) {
  if (!dateIso) return false;
  const todayIso = getLocalIsoFromDate(now);
  if (dateIso < todayIso) return true;
  if (dateIso > todayIso) return false;
  const range = parseSlotRange(slotStr);
  if (!range) return true;
  return range.startMinutes <= getCurrentLocalMinutes(now) || range.startMinutes + 30 > 24 * 60;
}

// Formats [startMinutes, startMinutes + duration] into "h:mm AM/PM – h:mm AM/PM".
export function formatSlotRange(startMinutes, durationMinutes = 30) {
  const endMinutes = startMinutes + durationMinutes;
  return `${formatMinutes12h(startMinutes)} – ${formatMinutes12h(endMinutes)}`;
}

// Parses a slot label such as "11:00 AM – 11:30 AM" into { startMinutes, endMinutes }.
export function parseSlotRange(slotStr = "") {
  const clean = String(slotStr || "").trim();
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

// Checks whether two booking slots represent the same or overlapping time windows.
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

// Returns the first booked slot overlapping candidateSlot, or "".
export function findConflictingBooking(candidateSlot = "", bookedSlots = []) {
  if (!candidateSlot || !Array.isArray(bookedSlots)) return "";
  const match = bookedSlots.find((booked) => slotsOverlap(candidateSlot, booked));
  return match || "";
}

// Finds the next open 30-minute slot after preferredSlot that is neither past nor booked.
export function findNextAvailableSlot(preferredSlot = "", bookedSlots = [], dateIso = "", now = new Date()) {
  const todayIso = getLocalIsoFromDate(now);
  const isToday = dateIso === todayIso;
  const nowMinutes = getCurrentLocalMinutes(now);
  const minFutureStart = isToday ? Math.ceil((nowMinutes + 1) / 30) * 30 : 0;

  const parsedPref = parseSlotRange(preferredSlot);
  const rawStart = parsedPref ? parsedPref.startMinutes : 11 * 60;
  const duration = 30;
  const clinicOpen = 9 * 60; // 9:00 AM
  const clinicClose = 21 * 60 + 30; // 9:30 PM

  let cursor = Math.max(rawStart, minFutureStart);
  for (let i = 0; i < 48 && cursor + duration <= 24 * 60; i += 1) {
    const candidate = formatSlotRange(cursor, duration);
    const conflict = findConflictingBooking(candidate, bookedSlots);
    const past = isSlotInPast(candidate, dateIso, now);
    if (!conflict && !past) {
      return candidate;
    }
    const conflictRange = conflict ? parseSlotRange(conflict) : null;
    cursor =
      conflictRange && conflictRange.endMinutes > cursor
        ? conflictRange.endMinutes
        : cursor + 30;
  }

  // Fallback: scan clinic hours from max(9:00 AM, minFutureStart) upward
  cursor = Math.max(clinicOpen, minFutureStart);
  const scanEnd = isToday ? 24 * 60 : clinicClose;
  while (cursor + duration <= scanEnd) {
    const candidate = formatSlotRange(cursor, duration);
    const conflict = findConflictingBooking(candidate, bookedSlots);
    const past = isSlotInPast(candidate, dateIso, now);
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
