import mongoose from "mongoose";

const prescriptionSchema = new mongoose.Schema(
  {
    rxId: { type: String, default: "" },
    consultationDateTime: { type: String, default: "" },
    patientCode: { type: String, required: true },
    patientName: { type: String, required: true },
    patientAge: { type: Number, default: 28 },
    patientGender: { type: String, default: "Female" },
    patientPhone: { type: String, default: "" },
    patientCity: { type: String, default: "" },
    doctorName: { type: String, default: "Dr. Meera Sharma" },
    doctorRegNo: { type: String, default: "" },
    doctorQualifications: { type: String, default: "" },
    doctorContact: { type: String, default: "" },
    clinicAddress: { type: String, default: "" },
    digitalSignatureUrl: { type: String, default: "" },
    consultationMode: { type: String, default: "Video" },
    consultationType: { type: String, default: "First" },
    lastVisitDate: { type: String, default: "" },
    patientConsent: { type: String, default: "Implied" },
    knownAllergies: { type: String, default: "" },
    chiefComplaints: { type: String, default: "" },
    clinicalFindings: { type: String, default: "" },
    diagnosis: { type: String, default: "" },
    medicines: [
      {
        name: { type: String, default: "" },
        dosage: { type: String, default: "" },
        frequency: { type: String, default: "Twice Daily" },
        duration: { type: String, default: "1 Month" },
        route: { type: String, default: "Oral" },
        instructions: { type: String, default: "" },
      },
    ],
    instructions: { type: String, default: "" },
    lifestyleAdvice: { type: String, default: "" },
    recommendedTests: { type: String, default: "None" },
    redFlagWarning: {
      type: String,
      default: "Difficulty breathing, persistent high fever, chest pain, or worsening symptoms",
    },
    followUpSchedule: { type: String, default: "Tele-review on VitaBridge after 5 days or earlier if symptoms worsen" },
    status: { type: String, enum: ["Draft", "Issued"], default: "Issued" },
    issuedDate: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("Prescription", prescriptionSchema);
