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
  getDoctors: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null)
    ).toString();
    return request(`/doctors${qs ? `?${qs}` : ""}`);
  },
  getRecords: (search = "") =>
    request(`/records${search ? `?search=${encodeURIComponent(search)}` : ""}`),
  getRecordByCode: (code) => request(`/records/${encodeURIComponent(code)}`),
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
