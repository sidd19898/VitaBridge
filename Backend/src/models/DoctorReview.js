import mongoose from "mongoose";

const doctorReviewSchema = new mongoose.Schema(
  {
    doctorName: { type: String, required: true, trim: true },
    doctorEmail: { type: String, default: "", trim: true },
    patientCode: { type: String, default: "P00128" },
    patientName: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, default: "", trim: true },
    comment: { type: String, required: true, trim: true, maxlength: 1000 },
    consultationMode: { type: String, default: "Video Consultation" },
  },
  { timestamps: true }
);

doctorReviewSchema.index({ doctorName: 1, createdAt: -1 });

export default mongoose.model("DoctorReview", doctorReviewSchema);
