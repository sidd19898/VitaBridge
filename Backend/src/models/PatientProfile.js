import mongoose from "mongoose";

const patientProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    patientCode: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    dateOfBirth: {
      type: Date,
    },
    gender: {
      type: String,
      enum: ["male", "female", "other", "prefer_not_to_say"],
    },
    bloodGroup: {
      type: String,
      trim: true,
      default: "",
    },
    heightCm: {
      type: String,
      default: "",
    },
    weightKg: {
      type: String,
      default: "",
    },
    primaryPhysician: {
      type: String,
      default: "",
    },
    address: {
      houseNo: { type: String, default: "" },
      street: { type: String, default: "" },
      area: { type: String, default: "" },
      city: { type: String, default: "" },
      state: { type: String, default: "" },
      pincode: { type: String, default: "" },
      country: { type: String, default: "India" },
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
      },
    },
    emergencyContact: {
      name: { type: String, default: "" },
      relationship: { type: String, default: "" },
      phone: { type: String, default: "" },
      address: { type: String, default: "" },
    },
    profileCompletion: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    preferences: {
      preferredLanguage: { type: String, default: "English" },
      notificationsEnabled: { type: Boolean, default: true },
      emailNotifications: { type: Boolean, default: true },
      smsReminders: { type: Boolean, default: true },
      twoFactorEnabled: { type: Boolean, default: true },
      shareEhrInConsult: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

patientProfileSchema.index({ location: "2dsphere" });

export default mongoose.model("PatientProfile", patientProfileSchema);
