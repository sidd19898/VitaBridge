import mongoose from "mongoose";

// Technology: MongoDB Mongoose Schema (Doctor Directory, Clinic Location & 3-Tier Fees)
const doctorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    specialty: { type: String, required: true },
    rating: { type: Number, default: 4.8 },
    reviewsLabel: { type: String, default: "1.2k reviews" },
    distanceKm: { type: Number, required: true },
    clinic: { type: String, required: true },
    city: { type: String, default: "Mumbai, Maharashtra" },
    fee: { type: Number, required: true },
    fees: {
      physical: { type: Number, default: 700 },
      video: { type: Number, default: 500 },
      chat: { type: Number, default: 300 },
    },
    languages: [{ type: String }],
    availability: { type: String, default: "Today" },
    facilityType: { type: String, enum: ["Clinic", "Hospital"], default: "Clinic" },
    insuranceAccepted: { type: Boolean, default: true },
    mapPin: {
      x: { type: Number, default: 50 },
      y: { type: Number, default: 50 },
    },
    coordinates: {
      lat: { type: Number, default: 19.1364 },
      lng: { type: Number, default: 72.8362 },
    },
    fullAddress: { type: String, default: "" },
    avatarId: { type: String, default: "meera" },
    email: { type: String, default: "meera.sharma@vitabridge.in" },
    phone: { type: String, default: "+91 98201 11223" },
    licenseNumber: { type: String, default: "MH-MMC-2016-48291" },
    experienceYears: { type: String, default: "9 Years" },
    qualifications: { type: String, default: "MBBS, MD (General Medicine)" },
    digitalSignatureUrl: { type: String, default: "/images/signature-meera.svg" },
    consultationHours: { type: String, default: "Mon–Sat · 9:30 AM – 6:30 PM" },
    bio: {
      type: String,
      default:
        "Dedicated General Physician focused on preventive care, chronic condition management, and seamless telemedicine consultations.",
    },
    preferences: {
      emailNotifications: { type: Boolean, default: true },
      teleconsultAlerts: { type: Boolean, default: true },
      twoFactorEnabled: { type: Boolean, default: true },
      autoSignPrescriptions: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export default mongoose.model("Doctor", doctorSchema);
