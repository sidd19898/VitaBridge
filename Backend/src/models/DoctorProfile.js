import mongoose from "mongoose";

const doctorProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    registrationAuthority: {
      type: String,
      trim: true,
      default: "NMC/State Medical Council",
    },
    registrationNumber: {
      type: String,
      required: [true, "Medical registration number is required"],
      trim: true,
    },
    digitalSignatureUrl: {
      type: String,
      trim: true,
      default: "",
    },
    specializations: [
      {
        type: String,
        trim: true,
      },
    ],
    qualifications: [
      {
        degree: String,
        institution: String,
        passingYear: Number,
      },
    ],
    experienceYears: {
      type: Number,
      min: 0,
      default: 0,
    },
    certificates: [
      {
        title: String,
        documentUrl: String,
        publicId: String,
        issuedBy: String,
        issuedAt: Date,
      },
    ],
    consultationFees: [
      {
        consultationType: {
          type: String,
          enum: ["physical", "video", "chat", "clinic", "online", "home_visit"],
        },
        amount: {
          type: Number,
          min: 0,
        },
        currency: {
          type: String,
          default: "INR",
        },
      },
    ],
    services: {
      onlineConsultation: { type: Boolean, default: false },
      clinicConsultation: { type: Boolean, default: true },
      homeVisit: { type: Boolean, default: false },
    },
    homeVisitAreas: [
      {
        city: String,
        area: String,
        pincode: String,
      },
    ],
    consultationHours: {
      type: String,
      default: "Mon–Sat · 9:30 AM – 6:30 PM",
    },
    languages: [{ type: String }],
    bio: {
      type: String,
      maxlength: 1000,
      default: "",
    },
    verification: {
      status: {
        type: String,
        enum: ["pending", "verified", "rejected"],
        default: "pending",
      },
      verifiedAt: Date,
      verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      rejectionReason: String,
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

doctorProfileSchema.index(
  { registrationAuthority: 1, registrationNumber: 1 },
  { unique: true }
);

export default mongoose.model("DoctorProfile", doctorProfileSchema);
