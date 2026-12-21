import {
  getFullPatientProfile,
  updateFullPatientProfile,
} from "../services/profileService.js";

// Technology: Express.js Controller & MongoDB Mongoose (Authenticated Patient Profile)
export async function getMyPatientProfile(req, res, next) {
  try {
    const profile = await getFullPatientProfile({ userId: req.user._id });
    if (!profile) {
      res.status(404);
      throw new Error("Patient profile not found.");
    }
    res.json({ success: true, data: profile });
  } catch (error) {
    next(error);
  }
}

// Technology: Express.js Controller & MongoDB Mongoose (Update Patient Profile & Allergies)
export async function updateMyPatientProfile(req, res, next) {
  try {
    const updated = await updateFullPatientProfile({ userId: req.user._id }, req.body);
    if (!updated) {
      res.status(404);
      throw new Error("Patient profile not found.");
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
}

// Loads a patient's combined user and profile record by patient code.
export async function getPatientProfileByCode(req, res, next) {
  try {
    const profile = await getFullPatientProfile({ patientCode: req.params.code });
    if (!profile) {
      res.status(404);
      throw new Error("Patient profile not found.");
    }
    res.json({ success: true, data: profile });
  } catch (error) {
    next(error);
  }
}

// Updates a patient's profile and known allergies by patient code.
export async function updatePatientProfileByCode(req, res, next) {
  try {
    const updated = await updateFullPatientProfile({ patientCode: req.params.code }, req.body);
    if (!updated) {
      res.status(404);
      throw new Error("Patient profile not found.");
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
}
