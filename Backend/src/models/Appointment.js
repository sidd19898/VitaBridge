import mongoose from "mongoose";

// Technology: MongoDB Mongoose Schema (Appointments, Queue Slots, Payments, Refunds & Notes)
const appointmentSchema = new mongoose.Schema(
  {
    patientCode: { type: String, default: "P00128" },
    patientName: { type: String, required: true },
    doctorName: { type: String, required: true },
    doctorEmail: { type: String, default: "" },
    doctorSpecialty: { type: String, default: "General Physician" },
    doctorRating: { type: Number, default: 4.8 },
    doctorReviews: { type: String, default: "1.2k reviews" },
    avatarId: { type: String, default: "meera" },
    clinicName: { type: String, default: "" },
    clinicAddress: { type: String, default: "" },
    dateIso: { type: String, default: "" },
    dateLabel: { type: String, required: true },
    timeSlot: { type: String, required: true },
    mode: {
      type: String,
      enum: [
        "Video Consultation",
        "Audio Consultation",
        "Chat Consultation",
        "Physical Consultation",
        "In-Person",
      ],
      default: "Video Consultation",
    },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Rejected", "Completed", "Rescheduled", "Cancelled"],
      default: "Pending",
    },
    appointmentNumber: { type: Number, default: null },
    queuePosition: { type: Number, default: null },
    isWaitlisted: { type: Boolean, default: false },
    estimatedReachTime: { type: String, default: "" },
    promotedFromWaitlist: { type: Boolean, default: false },
    promotedAt: { type: Date, default: null },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Accepted", "Refunded"],
      default: "Paid",
    },
    paymentAmount: { type: Number, default: 0 },
    paymentMethod: { type: String, default: "UPI" },
    paymentId: { type: String, default: "" },
    paidAt: { type: Date, default: null },
    paymentAcceptedAt: { type: Date, default: null },
    refundAmount: { type: Number, default: 0 },
    refundedAt: { type: Date, default: null },
    cancelledBy: {
      type: String,
      enum: ["", "patient", "doctor"],
      default: "",
    },
    cancelledAt: { type: Date, default: null },
    cancellationMessage: { type: String, default: "" },
    completedBy: {
      type: String,
      enum: ["", "patient", "doctor"],
      default: "",
    },
    completedAt: { type: Date, default: null },
    lockOverridden: { type: Boolean, default: false },
    lockOverriddenAt: { type: Date, default: null },
    lockOverriddenBy: { type: String, default: "" },
    rescheduledReason: { type: String, default: "" },
    rescheduledAt: { type: Date, default: null },
    previousSchedule: { type: String, default: "" },
    rescheduledNotice: { type: String, default: "" },
    consultationNotes: [
      {
        authorRole: { type: String, enum: ["patient", "doctor"], default: "patient" },
        authorName: { type: String, default: "" },
        text: { type: String, required: true },
        mode: { type: String, default: "" },
        savedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("Appointment", appointmentSchema);
