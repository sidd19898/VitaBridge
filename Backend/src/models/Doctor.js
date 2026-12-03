import mongoose from "mongoose";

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
    languages: [{ type: String }],
    availability: { type: String, default: "Today" },
    facilityType: { type: String, enum: ["Clinic", "Hospital"], default: "Clinic" },
    insuranceAccepted: { type: Boolean, default: true },
    mapPin: {
      x: { type: Number, default: 50 },
      y: { type: Number, default: 50 },
    },
    avatarId: { type: String, default: "meera" },
  },
  { timestamps: true }
);

export default mongoose.model("Doctor", doctorSchema);
