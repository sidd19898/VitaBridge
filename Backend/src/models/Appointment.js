import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    patientName: { type: String, required: true },
    doctorName: { type: String, required: true },
    doctorSpecialty: { type: String, default: "General Physician" },
    doctorRating: { type: Number, default: 4.8 },
    doctorReviews: { type: String, default: "1.2k reviews" },
    avatarId: { type: String, default: "meera" },
    dateLabel: { type: String, required: true },
    timeSlot: { type: String, required: true },
    mode: {
      type: String,
      enum: ["Video Consultation", "Audio Consultation", "Chat Consultation", "In-Person"],
      default: "Video Consultation",
    },
    status: {
      type: String,
      enum: ["Confirmed", "Completed", "Rescheduled"],
      default: "Confirmed",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Appointment", appointmentSchema);
