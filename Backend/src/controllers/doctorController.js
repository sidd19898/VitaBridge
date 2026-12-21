import Clinic from "../models/Clinic.js";
import DoctorClinic from "../models/DoctorClinic.js";
import {
  getFullDoctorProfile,
  updateFullDoctorProfile,
} from "../services/profileService.js";

// Technology: Express.js Controller & MongoDB Mongoose (Authenticated Doctor Profile)
export async function getMyDoctorProfile(req, res, next) {
  try {
    const profile = await getFullDoctorProfile({ userId: req.user._id });
    if (!profile) {
      res.status(404);
      throw new Error("Doctor profile not found.");
    }
    res.json({ success: true, data: profile });
  } catch (error) {
    next(error);
  }
}

// Technology: Express.js Controller & MongoDB Mongoose (Update Doctor Profile & Mode Fees)
export async function updateMyDoctorProfile(req, res, next) {
  try {
    const updated = await updateFullDoctorProfile({ userId: req.user._id }, req.body);
    if (!updated) {
      res.status(404);
      throw new Error("Doctor profile not found.");
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
}

// Fetches public doctor profile details by email query when no JWT session is active.
export async function getDoctorProfilePublic(req, res, next) {
  try {
    const profile = await getFullDoctorProfile({ email: req.query.email });
    if (!profile) {
      res.status(404);
      throw new Error("Doctor profile not found.");
    }
    res.json({ success: true, data: profile });
  } catch (error) {
    next(error);
  }
}

// Updates public doctor profile fields and consultation fees by email.
export async function updateDoctorProfilePublic(req, res, next) {
  try {
    const updated = await updateFullDoctorProfile({ email: req.body.email }, req.body);
    if (!updated) {
      res.status(404);
      throw new Error("Doctor profile not found.");
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
}

// Technology: Express.js Controller & MongoDB 2dsphere Geospatial Query (Nearby Clinics)
export async function getNearbyClinicsAndDoctors(req, res, next) {
  try {
    const lng = Number(req.query.lng ?? 72.8777);
    const lat = Number(req.query.lat ?? 19.076);
    const maxDistanceMeters = Number(req.query.maxDistance ?? 25000);

    const clinics = await Clinic.find({
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [lng, lat] },
          $maxDistance: maxDistanceMeters,
        },
      },
    }).limit(20);

    const clinicIds = clinics.map((c) => c._id);
    const associations = await DoctorClinic.find({ clinicId: { $in: clinicIds } })
      .populate({ path: "doctorId", populate: { path: "userId", select: "name email phone profilePhoto" } })
      .populate("clinicId");

    res.json({ success: true, clinics, associations });
  } catch (error) {
    next(error);
  }
}
