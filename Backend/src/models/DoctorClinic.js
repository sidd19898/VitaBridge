import mongoose from "mongoose";

const doctorClinicSchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DoctorProfile",
      required: true,
    },
    clinicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Clinic",
      required: true,
    },
    designation: {
      type: String,
      trim: true,
      default: "Consultant",
    },
    consultationDays: [
      {
        type: String,
      },
    ],
    isCurrentlyAssociated: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

doctorClinicSchema.index({ doctorId: 1, clinicId: 1 }, { unique: true });

export default mongoose.model("DoctorClinic", doctorClinicSchema);
