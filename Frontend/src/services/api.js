const API_BASE = import.meta.env.VITE_API_URL || "/api";

async function request(path, options = {}) {
  const token = localStorage.getItem("vb_token");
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
    throw new Error(data.message || `Request failed (${response.status})`);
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
  getDoctorProfile: (email = "meera@vitabridge.in") => {
    const token = localStorage.getItem("vb_token");
    if (token) {
      return request("/doctors/me").catch(() =>
        request(`/doctors/profile?email=${encodeURIComponent(email)}`)
      );
    }
    return request(`/doctors/profile?email=${encodeURIComponent(email)}`);
  },
  updateDoctorProfile: (payload) => {
    const token = localStorage.getItem("vb_token");
    if (token) {
      return request("/doctors/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      }).catch(() =>
        request("/doctors/profile", {
          method: "PATCH",
          body: JSON.stringify(payload),
        })
      );
    }
    return request("/doctors/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  getRecords: (search = "") =>
    request(`/records${search ? `?search=${encodeURIComponent(search)}` : ""}`),
  getRecordByCode: (code) => request(`/records/${encodeURIComponent(code)}`),
  getPatientProfile: (code = "P00128") => {
    const token = localStorage.getItem("vb_token");
    if (token) {
      return request("/patients/me").catch(() =>
        request(`/patients/${encodeURIComponent(code)}`)
      );
    }
    return request(`/patients/${encodeURIComponent(code)}`);
  },
  updateProfile: (code, payload) => {
    const token = localStorage.getItem("vb_token");
    if (token) {
      return request("/patients/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      }).catch(() =>
        request(`/patients/${encodeURIComponent(code)}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        })
      );
    }
    return request(`/patients/${encodeURIComponent(code)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  getAppointments: () => request("/appointments"),
  createAppointment: (payload) =>
    request("/appointments", { method: "POST", body: JSON.stringify(payload) }),
  updateAppointment: (id, payload) =>
    request(`/appointments/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  getPrescriptions: (search = "") =>
    request(`/prescriptions${search ? `?search=${encodeURIComponent(search)}` : ""}`),
  createPrescription: (payload) =>
    request("/prescriptions", { method: "POST", body: JSON.stringify(payload) }),
  aiChat: (payload) =>
    request("/ai/chat", { method: "POST", body: JSON.stringify(payload) }),
};
