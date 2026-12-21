import {
  registerUserWithProfile,
  loginUserAccount,
  changeUserPassword,
  formatSafeUser,
} from "../services/authService.js";
import PatientProfile from "../models/PatientProfile.js";
import DoctorProfile from "../models/DoctorProfile.js";

// Technology: Express.js Controller & JWT Auth Service (User Registration)
export async function register(req, res, next) {
  try {
    const result = await registerUserWithProfile(req.body);
    res.status(201).json({ success: true, ...result });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
}

// Technology: Express.js Controller & bcryptjs Password Verification (User Login)
export async function login(req, res, next) {
  try {
    const result = await loginUserAccount(req.body);
    res.json({ success: true, ...result });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
}

// Technology: Express.js Controller & MongoDB Mongoose (Current User Profile)
export async function getMe(req, res, next) {
  try {
    const user = req.user;
    const patientProfile = user.roles.includes("patient")
      ? await PatientProfile.findOne({ userId: user._id })
      : null;
    const doctorProfile = user.roles.includes("doctor")
      ? await DoctorProfile.findOne({ userId: user._id })
      : null;

    res.json({
      success: true,
      user: formatSafeUser(user, patientProfile, doctorProfile),
      patientProfile,
      doctorProfile,
    });
  } catch (error) {
    next(error);
  }
}

// Technology: Express.js Controller & bcryptjs (Update User Password)
export async function changePassword(req, res, next) {
  try {
    const result = await changeUserPassword({
      email: req.body.email || req.user?.email || "siddhant@vitabridge.in",
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
    });
    res.json({ success: true, ...result });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
}

// Technology: Express.js Controller & MongoDB Mongoose (Soft-Delete Account)
export async function deactivateAccount(req, res, next) {
  try {
    const user = req.user;
    user.isDeleted = true;
    user.accountStatus = "deactivated";
    user.deactivatedAt = new Date();
    await user.save();

    res.json({ success: true, message: "Account deactivated cleanly." });
  } catch (error) {
    next(error);
  }
}
