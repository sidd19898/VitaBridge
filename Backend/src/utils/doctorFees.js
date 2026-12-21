/**
 * Shared fee hierarchy helpers for VitaBridge:
 *   Physical Consultation (highest) > Video Consultation (mid) > Chat Consultation (lowest)
 */

// Technology: JavaScript Fee Validation Helper (Physical > Video > Chat Pricing Rules)
export function deriveDoctorFees(doc = {}) {
  const baseVideo = Number(doc?.fees?.video || doc?.fee || 500) || 500;
  const physical = Number(doc?.fees?.physical) || baseVideo + 200;
  const video = Number(doc?.fees?.video) || baseVideo;
  const chat = Number(doc?.fees?.chat) || Math.max(150, baseVideo - 200);

  // Guarantee Physical > Video > Chat even on legacy records
  const safeVideo = video;
  const safePhysical = physical > safeVideo ? physical : safeVideo + 200;
  const safeChat = chat > 0 && chat < safeVideo ? chat : Math.max(100, safeVideo - 150);

  return {
    physical: safePhysical,
    video: safeVideo,
    chat: safeChat,
  };
}

// Technology: JavaScript Input Validator (Checks fee hierarchy on signup/profile save)
export function validateModeFees({ physicalFee, videoFee, chatFee }) {
  const physical = Number(physicalFee);
  const video = Number(videoFee);
  const chat = Number(chatFee);

  if (!Number.isFinite(physical) || !Number.isFinite(video) || !Number.isFinite(chat)) {
    const err = new Error("Physical, Video, and Chat fees must all be valid numbers.");
    err.statusCode = 400;
    throw err;
  }

  if (chat <= 0 || video <= 0 || physical <= 0) {
    const err = new Error("All consultation fees must be greater than ₹0.");
    err.statusCode = 400;
    throw err;
  }

  if (!(physical > video && video > chat)) {
    const err = new Error(
      "Fee hierarchy required: Physical Consultation fee must be greater than Video Call fee, and Video Call fee must be greater than Chat fee (Physical > Video > Chat)."
    );
    err.statusCode = 400;
    throw err;
  }

  return { physical, video, chat };
}

// Returns the matching doctor fee based on Physical, Video, or Chat consultation mode.
export function getFeeForMode(doc = {}, mode = "Video Consultation") {
  const fees = deriveDoctorFees(doc);
  const lower = String(mode || "").toLowerCase();
  if (lower.includes("physical") || lower.includes("person") || lower.includes("clinic")) {
    return fees.physical;
  }
  if (lower.includes("chat")) {
    return fees.chat;
  }
  return fees.video;
}
