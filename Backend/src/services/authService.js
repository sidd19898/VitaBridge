import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import PatientProfile from "../models/PatientProfile.js";
import DoctorProfile from "../models/DoctorProfile.js";
import Clinic from "../models/Clinic.js";
import DoctorClinic from "../models/DoctorClinic.js";
import PatientRecord from "../models/PatientRecord.js";
import Doctor from "../models/Doctor.js";
import { generateToken } from "../utils/generateToken.js";
import { computePatientCompletion } from "./profileService.js";
import { validateModeFees } from "../utils/doctorFees.js";

/**
 * Run a callback inside a MongoDB transaction when supported (replica set),
 * falling back cleanly on standalone local MongoDB instances.
 */
async function runWithOptionalTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    try {
      await session.withTransaction(async () => {
        result = await work(session);
      });
      return result;
    } catch (err) {
      const msg = err?.message || "";
      if (
        msg.includes("Transaction numbers are only allowed on a replica set") ||
        msg.includes("Transaction is not supported")
      ) {
        return await work(null);
      }
      throw err;
    }
  } finally {
    await session.endSession();
  }
}

// Returns a Mongoose session options object when a transaction session is active.
function buildSessionOpt(session) {
  return session ? { session } : {};
}

// Technology: MongoDB Mongoose & bcryptjs (Registers Patient or Doctor Account + Profile)
export async function registerUserWithProfile(payload) {
  const {
    role = "patient",
    name,
    email,
    username,
    phone = "",
    password,
    profilePhotoUrl = "",
    // Patient fields
    dateOfBirth,
    gender,
    address = {},
    bloodGroup = "",
    emergencyContact = {},
    // Doctor fields
    registrationAuthority = "NMC/State Medical Council",
    registrationNumber,
    specializations = [],
    qualifications = [],
    experienceYears = 0,
    certificates = [],
    consultationFees = [],
    physicalFee,
    videoFee,
    chatFee,
    services = {},
    clinicName = "",
    clinicAddress = {},
    homeVisit = false,
  } = payload;

  if (!name?.trim() || !email?.trim() || !password) {
    const err = new Error("Full name, email, and password are required.");
    err.statusCode = 400;
    throw err;
  }

  const normalizedEmail = email.toLowerCase().trim();
  const normalizedUsername = username?.trim() ? username.toLowerCase().trim() : undefined;

  const existingEmail = await User.findOne({ email: normalizedEmail });
  if (existingEmail) {
    const err = new Error("An account with this email already exists.");
    err.statusCode = 409;
    throw err;
  }

  if (normalizedUsername) {
    const existingUsername = await User.findOne({ username: normalizedUsername });
    if (existingUsername) {
      const err = new Error("This username is already taken.");
      err.statusCode = 409;
      throw err;
    }
  }

  if (role === "doctor" && !registrationNumber?.trim()) {
    const err = new Error("Medical registration number is required for doctor registration.");
    err.statusCode = 400;
    throw err;
  }

  let validatedDoctorFees = null;
  if (role === "doctor") {
    const rawPhysical =
      physicalFee ??
      consultationFees.find((f) => f.consultationType === "physical" || f.consultationType === "clinic")?.amount ??
      700;
    const rawVideo =
      videoFee ??
      consultationFees.find((f) => f.consultationType === "video" || f.consultationType === "online")?.amount ??
      500;
    const rawChat =
      chatFee ??
      consultationFees.find((f) => f.consultationType === "chat")?.amount ??
      300;
    validatedDoctorFees = validateModeFees({
      physicalFee: rawPhysical,
      videoFee: rawVideo,
      chatFee: rawChat,
    });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  return runWithOptionalTransaction(async (session) => {
    const opt = buildSessionOpt(session);
    const targetRole = role === "doctor" ? "doctor" : "patient";

    const [user] = await User.create(
      [
        {
          name: name.trim(),
          email: normalizedEmail,
          ...(normalizedUsername ? { username: normalizedUsername } : {}),
          phone: phone.trim(),
          password: hashedPassword,
          roles: [targetRole],
          profilePhoto: { url: profilePhotoUrl, publicId: "" },
          isEmailVerified: true,
          accountStatus: "active",
          lastLoginAt: new Date(),
        },
      ],
      opt
    );

    let patientProfile = null;
    let doctorProfile = null;

    if (targetRole === "patient") {
      const patientCode = `P00${Math.floor(130 + Math.random() * 860)}`;
      const normalizedAddress =
        typeof address === "string"
          ? { street: address, city: "", state: "", pincode: "", country: "India" }
          : {
              houseNo: address.houseNo || "",
              street: address.street || "",
              area: address.area || "",
              city: address.city || "",
              state: address.state || "",
              pincode: address.pincode || "",
              country: address.country || "India",
            };

      const profileDoc = {
        userId: user._id,
        patientCode,
        ...(dateOfBirth ? { dateOfBirth: new Date(dateOfBirth) } : {}),
        ...(gender ? { gender: gender.toLowerCase() } : {}),
        bloodGroup,
        address: normalizedAddress,
        location: { type: "Point", coordinates: [73.8567, 18.5204] },
        emergencyContact: {
          name: emergencyContact.name || "",
          relationship: emergencyContact.relationship || "",
          phone: emergencyContact.phone || "",
          address: emergencyContact.address || "",
        },
      };
      profileDoc.profileCompletion = computePatientCompletion(user, profileDoc);

      const [createdProfile] = await PatientProfile.create([profileDoc], opt);
      patientProfile = createdProfile;

      // Sync lightweight legacy PatientRecord for EHR/Telemedicine views
      await PatientRecord.create(
        [
          {
            patientCode,
            name: user.name,
            age: 26,
            gender: gender ? gender.charAt(0).toUpperCase() + gender.slice(1) : "Not Specified",
            email: user.email,
            phone: user.phone,
            dateOfBirth: dateOfBirth || "",
            address: [normalizedAddress.street, normalizedAddress.city, normalizedAddress.state, normalizedAddress.pincode]
              .filter(Boolean)
              .join(", "),
            bloodGroup,
            emergencyContact: {
              name: emergencyContact.name || "",
              relation: emergencyContact.relationship || "",
              phone: emergencyContact.phone || "",
              address: emergencyContact.address || "",
            },
            lastVisit: "No visits yet",
            medicalHistory: [],
            prescriptions: [],
            labReports: [],
            allergies: [],
          },
        ],
        opt
      );
    } else {
      const normalizedSpecs = Array.isArray(specializations)
        ? specializations.filter(Boolean)
        : String(specializations || "General Physician")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);

      const normalizedQuals = Array.isArray(qualifications)
        ? qualifications
        : qualifications
          ? [{ degree: String(qualifications).trim() }]
          : [];

      const validatedFees = validatedDoctorFees;

      const normalizedFees = [
        { consultationType: "physical", amount: validatedFees.physical, currency: "INR" },
        { consultationType: "video", amount: validatedFees.video, currency: "INR" },
        { consultationType: "chat", amount: validatedFees.chat, currency: "INR" },
        { consultationType: "clinic", amount: validatedFees.physical, currency: "INR" },
        { consultationType: "online", amount: validatedFees.video, currency: "INR" },
        ...consultationFees.filter((f) => f.consultationType === "home_visit"),
      ];

      const [createdDoc] = await DoctorProfile.create(
        [
          {
            userId: user._id,
            registrationAuthority,
            registrationNumber: registrationNumber.trim(),
            specializations: normalizedSpecs,
            qualifications: normalizedQuals,
            experienceYears: Number(experienceYears) || 0,
            certificates,
            consultationFees: normalizedFees,
            services: {
              onlineConsultation: services.onlineConsultation ?? true,
              clinicConsultation: services.clinicConsultation ?? true,
              homeVisit: Boolean(services.homeVisit ?? homeVisit),
            },
            languages: ["English", "Hindi"],
            verification: { status: "pending" },
          },
        ],
        opt
      );
      doctorProfile = createdDoc;

      if (clinicName?.trim() || clinicAddress?.city || clinicAddress?.street) {
        const [clinic] = await Clinic.create(
          [
            {
              name: clinicName?.trim() || `${user.name} Clinic`,
              type: "clinic",
              address:
                typeof clinicAddress === "string"
                  ? { street: clinicAddress, country: "India" }
                  : { ...clinicAddress, country: clinicAddress.country || "India" },
              location: { type: "Point", coordinates: [72.8777, 19.076] },
              contactNumber: user.phone,
              email: user.email,
              createdBy: user._id,
              status: "pending",
            },
          ],
          opt
        );

        await DoctorClinic.create(
          [
            {
              doctorId: createdDoc._id,
              clinicId: clinic._id,
              designation: "Consultant",
              consultationDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
              isCurrentlyAssociated: true,
            },
          ],
          opt
        );
      }

      // Sync searchable Doctor catalog entry
      await Doctor.create(
        [
          {
            name: user.name,
            specialty: normalizedSpecs[0] || "General Physician",
            rating: 4.8,
            reviewsLabel: "New",
            distanceKm: 2.5,
            clinic: clinicName?.trim() || "VitaBridge Partner Clinic",
            city: clinicAddress?.city || "Mumbai, Maharashtra",
            fee: validatedFees.video,
            fees: {
              physical: validatedFees.physical,
              video: validatedFees.video,
              chat: validatedFees.chat,
            },
            languages: ["English", "Hindi"],
            availability: "Today",
            facilityType: "Clinic",
            insuranceAccepted: true,
            email: user.email,
            phone: user.phone,
            licenseNumber: registrationNumber.trim(),
            experienceYears: experienceYears ? `${experienceYears} Years` : "5 Years",
            qualifications: normalizedQuals.map((q) => q.degree).filter(Boolean).join(", "),
          },
        ],
        opt
      );
    }

    const token = generateToken(user);
    return {
      token,
      user: formatSafeUser(user, patientProfile, doctorProfile),
    };
  });
}

// Technology: MongoDB Mongoose, bcryptjs & JWT (Verifies Credentials & Role Access)
export async function loginUserAccount({ identifier, email, password, role }) {
  const loginKey = (identifier || email || "").toLowerCase().trim();
  if (!loginKey || !password) {
    const err = new Error("Email/username and password are required.");
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findOne({
    $or: [{ email: loginKey }, { username: loginKey }],
    isDeleted: { $ne: true },
  }).select("+password");

  if (!user) {
    const err = new Error("Invalid credentials.");
    err.statusCode = 401;
    throw err;
  }

  if (user.accountStatus === "suspended" || user.accountStatus === "deactivated") {
    const err = new Error(`Account is ${user.accountStatus}.`);
    err.statusCode = 403;
    throw err;
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    const err = new Error("Invalid credentials.");
    err.statusCode = 401;
    throw err;
  }

  if (role && !user.roles.includes(role)) {
    const err = new Error(`No ${role} role is attached to this account.`);
    err.statusCode = 401;
    throw err;
  }

  user.lastLoginAt = new Date();
  await user.save();

  const patientProfile = user.roles.includes("patient")
    ? await PatientProfile.findOne({ userId: user._id })
    : null;
  const doctorProfile = user.roles.includes("doctor")
    ? await DoctorProfile.findOne({ userId: user._id })
    : null;

  const token = generateToken(user);
  return {
    token,
    user: formatSafeUser(user, patientProfile, doctorProfile),
  };
}

// Technology: MongoDB Mongoose & bcryptjs (Password Change Flow)
export async function changeUserPassword({ email, currentPassword, newPassword }) {
  if (!currentPassword || !newPassword || newPassword.length < 6) {
    const err = new Error("Current password and a new password (min 6 chars) are required.");
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findOne({ email: email.toLowerCase().trim(), isDeleted: { $ne: true } }).select("+password");
  if (!user) {
    const err = new Error("Account not found.");
    err.statusCode = 404;
    throw err;
  }

  const valid = await bcrypt.compare(currentPassword, user.password);
  if (!valid) {
    const err = new Error("Current password is incorrect.");
    err.statusCode = 401;
    throw err;
  }

  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();
  return { message: "Password updated successfully." };
}

// Sanitizes user, patient profile, and doctor profile data for safe client responses.
export function formatSafeUser(user, patientProfile = null, doctorProfile = null) {
  const primaryRole = user.roles?.[0] || "patient";
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    username: user.username || "",
    phone: user.phone || "",
    roles: user.roles,
    role: primaryRole,
    profilePhoto: user.profilePhoto,
    accountStatus: user.accountStatus,
    lastLoginAt: user.lastLoginAt,
    patientCode: patientProfile?.patientCode || "P00128",
    specialty: doctorProfile?.specializations?.[0] || "",
    verificationStatus: doctorProfile?.verification?.status || undefined,
  };
}
