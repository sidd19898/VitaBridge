import User from "../models/User.js";
import PatientProfile from "../models/PatientProfile.js";
import DoctorProfile from "../models/DoctorProfile.js";
import DoctorClinic from "../models/DoctorClinic.js";
import PatientRecord from "../models/PatientRecord.js";
import Doctor from "../models/Doctor.js";
import { deriveDoctorFees, validateModeFees } from "../utils/doctorFees.js";

// Calculates profile completion percentage based on filled patient contact and health fields.
export function computePatientCompletion(user, profile) {
  const checks = [
    user?.name,
    user?.email,
    user?.phone,
    profile?.dateOfBirth,
    profile?.gender,
    profile?.address?.street || profile?.address?.city,
    profile?.bloodGroup,
    profile?.emergencyContact?.name,
    profile?.emergencyContact?.phone,
    profile?.emergencyContact?.address,
  ];
  const filled = checks.filter((v) => v && String(v).trim() !== "").length;
  return Math.min(100, Math.max(50, Math.round((filled / checks.length) * 100)));
}

// Formats a structured address object into a clean comma-separated location string.
export function formatAddressString(addr) {
  if (!addr) return "";
  if (typeof addr === "string") return addr;
  return [addr.houseNo, addr.street, addr.area, addr.city, addr.state, addr.pincode]
    .filter(Boolean)
    .join(", ");
}

// Technology: MongoDB Mongoose (Fetches Combined Patient User, Profile & EHR Record)
export async function getFullPatientProfile({ userId, patientCode }) {
  const query = userId ? { userId } : { patientCode };
  const profile = await PatientProfile.findOne(query).populate("userId");
  if (!profile) return null;

  const user = profile.userId;
  const legacyRecord = await PatientRecord.findOne({ patientCode: profile.patientCode });

  return {
    id: profile._id,
    userId: user?._id,
    patientCode: profile.patientCode,
    name: user?.name || legacyRecord?.name || "Siddhant Angane",
    email: user?.email || legacyRecord?.email || "",
    username: user?.username || "",
    phone: user?.phone || legacyRecord?.phone || "",
    profilePhoto: user?.profilePhoto || { url: "" },
    dateOfBirth: profile.dateOfBirth,
    gender: profile.gender || "male",
    bloodGroup: profile.bloodGroup || legacyRecord?.bloodGroup || "O+",
    heightCm: profile.heightCm || legacyRecord?.heightCm || "176 cm",
    weightKg: profile.weightKg || legacyRecord?.weightKg || "70 kg",
    primaryPhysician: profile.primaryPhysician || legacyRecord?.primaryPhysician || "Dr. Meera Sharma",
    address: profile.address,
    addressDisplay: formatAddressString(profile.address) || legacyRecord?.address || "",
    location: profile.location,
    emergencyContact: profile.emergencyContact,
    profileCompletion: profile.profileCompletion || computePatientCompletion(user, profile),
    preferences: profile.preferences,
    allergies: legacyRecord?.allergies || [],
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}

// Technology: MongoDB Mongoose (Updates Patient Details, Emergency Contact & Known Allergies)
export async function updateFullPatientProfile({ userId, patientCode }, payload) {
  const query = userId ? { userId } : { patientCode };
  const profile = await PatientProfile.findOne(query);
  if (!profile) return null;

  const user = await User.findById(profile.userId);
  if (user) {
    if (payload.name !== undefined) user.name = payload.name.trim();
    if (payload.email !== undefined) user.email = payload.email.toLowerCase().trim();
    if (payload.phone !== undefined) user.phone = payload.phone.trim();
    if (payload.profilePhoto !== undefined) user.profilePhoto = payload.profilePhoto;
    await user.save();
  }

  if (payload.dateOfBirth !== undefined) {
    const parsed = new Date(payload.dateOfBirth);
    if (!Number.isNaN(parsed.getTime())) profile.dateOfBirth = parsed;
  }
  if (payload.gender !== undefined) profile.gender = payload.gender.toLowerCase();
  if (payload.bloodGroup !== undefined) profile.bloodGroup = payload.bloodGroup;
  if (payload.heightCm !== undefined) profile.heightCm = payload.heightCm;
  if (payload.weightKg !== undefined) profile.weightKg = payload.weightKg;
  if (payload.primaryPhysician !== undefined) profile.primaryPhysician = payload.primaryPhysician;
  if (payload.address !== undefined) {
    profile.address =
      typeof payload.address === "string"
        ? { ...profile.address?.toObject?.(), street: payload.address }
        : { ...profile.address?.toObject?.(), ...payload.address };
  }
  if (payload.emergencyContact !== undefined) {
    profile.emergencyContact = {
      name: payload.emergencyContact.name ?? profile.emergencyContact?.name ?? "",
      relationship:
        payload.emergencyContact.relationship ??
        payload.emergencyContact.relation ??
        profile.emergencyContact?.relationship ??
        "",
      phone: payload.emergencyContact.phone ?? profile.emergencyContact?.phone ?? "",
      address: payload.emergencyContact.address ?? profile.emergencyContact?.address ?? "",
    };
  }
  if (payload.preferences !== undefined) {
    profile.preferences = { ...profile.preferences?.toObject?.(), ...payload.preferences };
  }

  profile.profileCompletion = computePatientCompletion(user, profile);
  await profile.save();

  // Keep legacy PatientRecord synchronized
  const recordUpdates = {
    name: user?.name,
    email: user?.email,
    phone: user?.phone,
    bloodGroup: profile.bloodGroup,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    primaryPhysician: profile.primaryPhysician,
    address: formatAddressString(profile.address),
    emergencyContact: {
      name: profile.emergencyContact?.name || "",
      relation: profile.emergencyContact?.relationship || "",
      phone: profile.emergencyContact?.phone || "",
      address: profile.emergencyContact?.address || "",
    },
    preferences: profile.preferences,
  };
  if (Array.isArray(payload.allergies)) {
    recordUpdates.allergies = payload.allergies
      .filter((a) => a && String(a.name || "").trim())
      .map((a) => ({
        name: String(a.name).trim(),
        severity: a.severity || "Moderate",
        notes: String(a.notes || "").trim(),
      }));
  }

  await PatientRecord.updateOne(
    { patientCode: profile.patientCode },
    { $set: recordUpdates }
  );

  return getFullPatientProfile({ userId: profile.userId });
}

// Technology: MongoDB Mongoose (Fetches Combined Doctor User, Clinic & 3-Tier Fees)
export async function getFullDoctorProfile({ userId, email }) {
  let targetUser = userId ? await User.findById(userId) : null;
  if (!targetUser && email) {
    targetUser = await User.findOne({ email: email.toLowerCase().trim() });
  }
  if (!targetUser) {
    targetUser = await User.findOne({ roles: "doctor" });
  }
  if (!targetUser) return null;

  const profile = await DoctorProfile.findOne({ userId: targetUser._id });
  if (!profile) return null;

  const [associations, legacyDoctor] = await Promise.all([
    DoctorClinic.find({ doctorId: profile._id }).populate("clinicId"),
    Doctor.findOne({ email: targetUser.email }).lean(),
  ]);
  const clinics = associations.map((a) => ({
    id: a.clinicId?._id,
    name: a.clinicId?.name,
    type: a.clinicId?.type,
    address: a.clinicId?.address,
    designation: a.designation,
    consultationDays: a.consultationDays,
  }));

  const primaryClinic = clinics[0];
  const derived = deriveDoctorFees({
    fee: legacyDoctor?.fee,
    fees: legacyDoctor?.fees,
  });
  const physicalFee =
    profile.consultationFees?.find((f) => f.consultationType === "physical")?.amount ??
    profile.consultationFees?.find((f) => f.consultationType === "clinic")?.amount ??
    derived.physical;
  const videoFee =
    profile.consultationFees?.find((f) => f.consultationType === "video")?.amount ??
    derived.video;
  const chatFee =
    profile.consultationFees?.find((f) => f.consultationType === "chat")?.amount ??
    derived.chat;
  const homeVisitFee =
    profile.consultationFees?.find((f) => f.consultationType === "home_visit")?.amount ?? 1000;

  return {
    id: profile._id,
    userId: targetUser._id,
    name: targetUser.name,
    email: targetUser.email,
    username: targetUser.username || "",
    phone: targetUser.phone || "",
    profilePhoto: targetUser.profilePhoto,
    registrationAuthority: profile.registrationAuthority,
    registrationNumber: profile.registrationNumber,
    digitalSignatureUrl: profile.digitalSignatureUrl || legacyDoctor?.digitalSignatureUrl || "",
    specializations: profile.specializations,
    specialty: profile.specializations?.[0] || "General Physician",
    qualifications: profile.qualifications,
    qualificationsText: profile.qualifications
      .map((q) => (q.institution ? `${q.degree} (${q.institution})` : q.degree))
      .filter(Boolean)
      .join(", "),
    experienceYears: profile.experienceYears,
    certificates: profile.certificates,
    consultationFees: profile.consultationFees,
    fee: videoFee,
    physicalFee,
    videoFee,
    chatFee,
    fees: {
      physical: physicalFee,
      video: videoFee,
      chat: chatFee,
    },
    onlineFee: videoFee,
    homeVisitFee,
    services: profile.services,
    homeVisitAreas: profile.homeVisitAreas,
    consultationHours: profile.consultationHours,
    languages: profile.languages,
    bio: profile.bio,
    verification: profile.verification,
    preferences: profile.preferences,
    clinics,
    clinic: primaryClinic?.name || "Apollo Clinic, Andheri",
    city: primaryClinic?.address?.city || "Mumbai, Maharashtra",
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}

// Technology: MongoDB Mongoose & Fee Validation Helper (Updates Doctor Details & Clinic Info)
export async function updateFullDoctorProfile({ userId, email }, payload) {
  let targetUser = userId ? await User.findById(userId) : null;
  if (!targetUser && email) {
    targetUser = await User.findOne({ email: email.toLowerCase().trim() });
  }
  if (!targetUser) {
    targetUser = await User.findOne({ roles: "doctor" });
  }
  if (!targetUser) return null;

  const profile = await DoctorProfile.findOne({ userId: targetUser._id });
  if (!profile) return null;

  if (payload.name !== undefined) targetUser.name = payload.name.trim();
  if (payload.email !== undefined) targetUser.email = payload.email.toLowerCase().trim();
  if (payload.phone !== undefined) targetUser.phone = payload.phone.trim();
  if (payload.profilePhoto !== undefined) targetUser.profilePhoto = payload.profilePhoto;
  await targetUser.save();

  if (payload.registrationNumber !== undefined) {
    profile.registrationNumber = payload.registrationNumber.trim();
  }
  if (payload.digitalSignatureUrl !== undefined) {
    profile.digitalSignatureUrl = String(payload.digitalSignatureUrl || "").trim();
  }
  if (payload.specializations !== undefined) {
    profile.specializations = Array.isArray(payload.specializations)
      ? payload.specializations
      : String(payload.specializations)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
  } else if (payload.specialty !== undefined) {
    profile.specializations = [payload.specialty.trim()];
  }
  if (payload.qualifications !== undefined) {
    profile.qualifications = Array.isArray(payload.qualifications)
      ? payload.qualifications
      : String(payload.qualifications)
          .split(",")
          .map((deg) => ({ degree: deg.trim() }))
          .filter((q) => q.degree);
  }
  if (payload.experienceYears !== undefined) {
    profile.experienceYears = Number(payload.experienceYears) || 0;
  }
  let syncedFees = null;
  if (payload.consultationFees !== undefined) {
    profile.consultationFees = payload.consultationFees;
  } else if (
    payload.physicalFee !== undefined ||
    payload.videoFee !== undefined ||
    payload.chatFee !== undefined ||
    payload.fee !== undefined ||
    payload.onlineFee !== undefined ||
    payload.homeVisitFee !== undefined
  ) {
    const feeMap = new Map((profile.consultationFees || []).map((f) => [f.consultationType, f]));
    if (
      payload.physicalFee !== undefined ||
      payload.videoFee !== undefined ||
      payload.chatFee !== undefined
    ) {
      const currentPhysical = feeMap.get("physical")?.amount ?? feeMap.get("clinic")?.amount ?? 700;
      const currentVideo = feeMap.get("video")?.amount ?? 500;
      const currentChat = feeMap.get("chat")?.amount ?? 300;

      syncedFees = validateModeFees({
        physicalFee: payload.physicalFee ?? currentPhysical,
        videoFee: payload.videoFee ?? currentVideo,
        chatFee: payload.chatFee ?? currentChat,
      });

      feeMap.set("physical", { consultationType: "physical", amount: syncedFees.physical, currency: "INR" });
      feeMap.set("video", { consultationType: "video", amount: syncedFees.video, currency: "INR" });
      feeMap.set("chat", { consultationType: "chat", amount: syncedFees.chat, currency: "INR" });
      feeMap.set("clinic", { consultationType: "clinic", amount: syncedFees.physical, currency: "INR" });
      feeMap.set("online", { consultationType: "online", amount: syncedFees.video, currency: "INR" });
    } else {
      if (payload.fee !== undefined) {
        feeMap.set("clinic", { consultationType: "clinic", amount: Number(payload.fee) || 0, currency: "INR" });
      }
      if (payload.onlineFee !== undefined) {
        feeMap.set("online", { consultationType: "online", amount: Number(payload.onlineFee) || 0, currency: "INR" });
      }
    }
    if (payload.homeVisitFee !== undefined) {
      feeMap.set("home_visit", { consultationType: "home_visit", amount: Number(payload.homeVisitFee) || 0, currency: "INR" });
    }
    profile.consultationFees = Array.from(feeMap.values());
  }
  if (payload.services !== undefined) {
    profile.services = { ...profile.services?.toObject?.(), ...payload.services };
  }
  if (payload.consultationHours !== undefined) profile.consultationHours = payload.consultationHours;
  if (payload.languages !== undefined) profile.languages = payload.languages;
  if (payload.bio !== undefined) profile.bio = payload.bio;
  if (payload.preferences !== undefined) {
    profile.preferences = { ...profile.preferences?.toObject?.(), ...payload.preferences };
  }

  await profile.save();

  // Keep Find Doctors catalog synced
  await Doctor.updateOne(
    { email: targetUser.email },
    {
      $set: {
        name: targetUser.name,
        phone: targetUser.phone,
        specialty: profile.specializations?.[0] || "General Physician",
        licenseNumber: profile.registrationNumber,
        digitalSignatureUrl: profile.digitalSignatureUrl,
        languages: profile.languages,
        consultationHours: profile.consultationHours,
        bio: profile.bio,
        experienceYears: profile.experienceYears ? `${profile.experienceYears} Years` : undefined,
        qualifications: profile.qualifications?.map((q) => q.degree).filter(Boolean).join(", "),
        ...(syncedFees
          ? {
              fee: syncedFees.video,
              fees: syncedFees,
            }
          : {}),
      },
    }
  );

  return getFullDoctorProfile({ userId: targetUser._id });
}
