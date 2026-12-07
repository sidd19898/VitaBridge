import mongoose from "mongoose";

const patientRecordSchema = new mongoose.Schema(
  {
    patientCode: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    age: { type: Number, required: true },
    gender: { type: String, required: true },
    email: { type: String, default: "siddhant.angane@example.com" },
    phone: { type: String, default: "+91 98765 43210" },
    dateOfBirth: { type: String, default: "Apr 15, 2001 (24 years)" },
    address: { type: String, default: "123 Wellness Street, Pune, Maharashtra – 411001" },
    bloodGroup: { type: String, default: "O+" },
    heightCm: { type: String, default: "176 cm" },
    weightKg: { type: String, default: "70 kg" },
    primaryPhysician: { type: String, default: "Dr. Meera Sharma" },
    emergencyContact: {
      name: { type: String, default: "Priya Angane" },
      relation: { type: String, default: "Mother" },
      phone: { type: String, default: "+91 98765 43211" },
      address: { type: String, default: "" },
    },
    preferences: {
      emailNotifications: { type: Boolean, default: true },
      smsReminders: { type: Boolean, default: true },
      twoFactorEnabled: { type: Boolean, default: true },
      shareEhrInConsult: { type: Boolean, default: true },
    },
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
        rxId: { type: String, default: "" },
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
        rxId: { type: String, default: "" },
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
        doctor: { type: String, default: "Dr. Meera Sharma" },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("PatientRecord", patientRecordSchema);
