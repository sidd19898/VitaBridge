export function getActiveDoctorName(user) {
  const isDoctor =
    user?.roles?.includes("doctor") || user?.role === "doctor";
  return isDoctor && user?.name ? user.name : "Dr. Meera Sharma";
}

export function isOwnEhrEntry(entry, doctorName) {
  const owner = (entry?.doctor || "").trim().toLowerCase();
  const actor = (doctorName || "").trim().toLowerCase();
  return Boolean(actor && owner === actor);
}
