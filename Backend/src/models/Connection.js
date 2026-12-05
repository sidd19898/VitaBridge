import mongoose from "mongoose";

const connectionSchema = new mongoose.Schema(
  {
    patientCode: { type: String, required: true, trim: true },
    patientName: { type: String, required: true, trim: true },
    doctorName: { type: String, required: true, trim: true },
    doctorEmail: { type: String, default: "", lowercase: true, trim: true },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "accepted",
    },
  },
  { timestamps: true }
);

connectionSchema.index({ patientCode: 1, doctorName: 1 }, { unique: true });

export default mongoose.model("Connection", connectionSchema);
