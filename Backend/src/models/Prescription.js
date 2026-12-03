import mongoose from "mongoose";

const prescriptionSchema = new mongoose.Schema(
  {
    patientCode: { type: String, required: true },
    patientName: { type: String, required: true },
    patientAge: { type: Number, default: 28 },
    patientGender: { type: String, default: "Female" },
    doctorName: { type: String, default: "Dr. Meera Sharma" },
    diagnosis: { type: String, required: true },
    medicines: [
      {
        name: { type: String, required: true },
        frequency: { type: String, default: "Twice Daily" },
        duration: { type: String, default: "1 Month" },
      },
    ],
    instructions: { type: String, default: "" },
    status: { type: String, default: "Issued" },
    issuedDate: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model("Prescription", prescriptionSchema);
