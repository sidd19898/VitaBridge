import Appointment from "../models/Appointment.js";

function escapeRegex(value = "") {
  return value.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Parse the start time of a slot string like "11:00 AM – 11:30 AM" into minutes since midnight.
 */
export function parseSlotStartMinutes(timeSlot = "") {
  const match = String(timeSlot).match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return 10 * 60; // fallback 10:00 AM
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3].toUpperCase();

  if (meridiem === "PM" && hours !== 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;

  return hours * 60 + minutes;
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

/**
 * Compute recommended time to reach the clinic (or be ready) for a given slot and queue position.
 * Position 1 arrives 15 minutes early for check-in; queued positions get staggered standby times.
 */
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

/**
 * Recalculate FIFO queue positions for active appointments in a (doctorName, dateLabel, timeSlot) bucket.
 * Automatically promotes the next queued patient to Position #1 when the current holder cancels or is rejected.
 */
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
