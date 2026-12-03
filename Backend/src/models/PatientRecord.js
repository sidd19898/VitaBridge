import mongoose from "mongoose";

const patientRecordSchema = new mongoose.Schema(
  {
    patientCode: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    age: { type: Number, required: true },
    gender: { type: String, required: true },
    lastVisit: { type: String, required: true },
    vitals: {
      heartRate: { type: String, default: "72 bpm" },
      spo2: { type: String, default: "98%" },
      temperature: { type: String, default: "36.6°C" },
      steps: { type: String, default: "5,240" },
    },
    medicalHistory: [
      {
        title: String,
        doctor: String,
        date: String,
        summary: String,
        category: { type: String, default: "checkup" },
      },
    ],
    prescriptions: [
      {
        medicine: String,
        dosage: String,
        frequency: String,
        duration: String,
        doctor: String,
        date: String,
      },
    ],
    labReports: [
      {
        title: String,
        date: String,
        summary: String,
        status: { type: String, default: "Normal" },
      },
    ],
    allergies: [
      {
        name: String,
        severity: String,
        notes: String,
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("PatientRecord", patientRecordSchema);
