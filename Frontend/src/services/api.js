// Technology: JavaScript Fetch API & Next.js Backend REST Client
import { getAuthToken } from "../utils/sessionStore";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "/api";

// Shared Fetch API wrapper that attaches JWT Bearer auth headers and surfaces backend errors.
async function request(path, options = {}) {
  const token = getAuthToken();
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err = new Error(data.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  health: () => request("/health"),
  login: (payload) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  register: (payload) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  getMe: () => request("/auth/me"),
  changePassword: (payload) =>
    request("/auth/change-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deactivateAccount: () => request("/auth/account", { method: "DELETE" }),
  getDoctors: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null)
    ).toString();
    return request(`/doctors${qs ? `?${qs}` : ""}`);
  },
  getNearbyDoctors: (lng, lat) => request(`/doctors/nearby?lng=${lng}&lat=${lat}`),
  trackClinicDistance: (payload) =>
    request("/doctors/track-distance", { method: "POST", body: JSON.stringify(payload) }),
  findNearbyDoctorsFromMap: (payload) =>
    request("/doctors/nearby-search", { method: "POST", body: JSON.stringify(payload) }),
  getDoctorReviews: (doctorName = "") =>
    request(`/doctors/reviews${doctorName ? `?doctorName=${encodeURIComponent(doctorName)}` : ""}`),
  createDoctorReview: (payload) =>
    request("/doctors/reviews", { method: "POST", body: JSON.stringify(payload) }),
  getDoctorProfile: (email = "meera@vitabridge.in") => {
    const token = getAuthToken();
    if (token) {
      return request("/doctors/me");
    }
    return request(`/doctors/profile?email=${encodeURIComponent(email)}`);
  },
  updateDoctorProfile: (payload) => {
    const token = getAuthToken();
    if (token) {
      return request("/doctors/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
    }
    return request("/doctors/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  getRecords: (search = "", doctorName = "") => {
    const qs = new URLSearchParams();
    if (search) qs.set("search", search);
    if (doctorName) qs.set("doctorName", doctorName);
    const str = qs.toString();
    return request(`/records${str ? `?${str}` : ""}`);
  },
  getRecordByCode: (code, doctorName = "") => {
    const qs = doctorName ? `?doctorName=${encodeURIComponent(doctorName)}` : "";
    return request(`/records/${encodeURIComponent(code)}${qs}`);
  },
  addDoctorEhrEntry: (code, payload) =>
    request(`/records/${encodeURIComponent(code)}/ehr`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateDoctorEhrEntry: (code, section, entryId, payload) =>
    request(`/records/${encodeURIComponent(code)}/ehr/${section}/${entryId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteDoctorEhrEntry: (code, section, entryId, doctorName = "") => {
    const qs = doctorName ? `?doctorName=${encodeURIComponent(doctorName)}` : "";
    return request(`/records/${encodeURIComponent(code)}/ehr/${section}/${entryId}${qs}`, {
      method: "DELETE",
    });
  },
  getPatientProfile: (code = "P00128") => {
    const token = getAuthToken();
    if (token) {
      return request("/patients/me");
    }
    return request(`/patients/${encodeURIComponent(code)}`);
  },
  updateProfile: (code, payload) => {
    const token = getAuthToken();
    if (token) {
      return request("/patients/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
    }
    return request(`/patients/${encodeURIComponent(code)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  getAppointments: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "")
    ).toString();
    return request(`/appointments${qs ? `?${qs}` : ""}`);
  },
  getAppointmentQueueSummary: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries({ tzOffsetMinutes: new Date().getTimezoneOffset(), ...params }).filter(
        ([, v]) => v !== undefined && v !== ""
      )
    ).toString();
    return request(`/appointments/queue-summary${qs ? `?${qs}` : ""}`);
  },
  createAppointment: (payload) =>
    request("/appointments", {
      method: "POST",
      body: JSON.stringify({ tzOffsetMinutes: new Date().getTimezoneOffset(), ...payload }),
    }),
  updateAppointment: (id, payload) =>
    request(`/appointments/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  cancelAppointment: (id, payload = {}) =>
    request(`/appointments/${id}/cancel`, { method: "PATCH", body: JSON.stringify(payload) }),
  rescheduleAppointment: (id, payload = {}) =>
    request(`/appointments/${id}/reschedule`, {
      method: "PATCH",
      body: JSON.stringify({ tzOffsetMinutes: new Date().getTimezoneOffset(), ...payload }),
    }),
  saveAppointmentNotes: (id, payload = {}) =>
    request(`/appointments/${id}/notes`, { method: "POST", body: JSON.stringify(payload) }),
  getPrescriptions: (search = "", doctorName = "", patientCode = "") => {
    const qs = new URLSearchParams();
    if (search) qs.set("search", search);
    if (doctorName) qs.set("doctorName", doctorName);
    if (patientCode) qs.set("patientCode", patientCode);
    const str = qs.toString();
    return request(`/prescriptions${str ? `?${str}` : ""}`);
  },
  createPrescription: (payload) =>
    request("/prescriptions", { method: "POST", body: JSON.stringify(payload) }),
  updatePrescription: (id, payload) =>
    request(`/prescriptions/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deletePrescription: (id) =>
    request(`/prescriptions/${id}`, { method: "DELETE" }),
  aiChat: (payload) =>
    request("/ai/chat", { method: "POST", body: JSON.stringify(payload) }),
  recommendDoctorsByAi: (payload) =>
    request("/ai/recommend-doctors", { method: "POST", body: JSON.stringify(payload) }),
  getTeleconsultMessages: (roomId) =>
    request(`/teleconsult/messages?roomId=${encodeURIComponent(roomId)}`),
  sendTeleconsultMessage: (payload) =>
    request("/teleconsult/messages", { method: "POST", body: JSON.stringify(payload) }),
  getTeleconsultIceServers: () => request("/teleconsult/ice-servers"),
};
