import DoctorProfile from "../models/DoctorProfile.js";

/**
 * Ensure the authenticated doctor has an approved/verified clinical profile.
 */
export async function requireVerifiedDoctor(req, res, next) {
  try {
    const doctorProfile = await DoctorProfile.findOne({ userId: req.user._id });
    if (!doctorProfile) {
      res.status(404);
      throw new Error("Doctor profile not found.");
    }

    if (doctorProfile.verification?.status !== "verified") {
      res.status(403);
      throw new Error("Doctor verification is pending or rejected.");
    }

    req.doctorProfile = doctorProfile;
    next();
  } catch (error) {
    next(error);
  }
}
