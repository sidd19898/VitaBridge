import mongoose from "mongoose";

const teleconsultMessageSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, index: true },
    patientCode: { type: String, default: "" },
    doctorName: { type: String, default: "" },
    senderRole: { type: String, enum: ["patient", "doctor"], required: true },
    senderName: { type: String, required: true },
    text: { type: String, required: true, trim: true },
    timeLabel: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("TeleconsultMessage", teleconsultMessageSchema);
