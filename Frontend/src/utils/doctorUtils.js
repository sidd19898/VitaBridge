// Returns the logged-in doctor's display name or falls back to Dr. Meera Sharma.
export function getActiveDoctorName(user) {
  const isDoctor =
    user?.roles?.includes("doctor") || user?.role === "doctor";
  return isDoctor && user?.name ? user.name : "Dr. Meera Sharma";
}

// Checks whether an EHR entry was authored by the active doctor so edit/delete permissions match.
export function isOwnEhrEntry(entry, doctorName) {
  const owner = (entry?.doctor || "").trim().toLowerCase();
  const actor = (doctorName || "").trim().toLowerCase();
  return Boolean(actor && owner === actor);
}
