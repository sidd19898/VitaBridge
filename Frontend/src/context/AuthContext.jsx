import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

const DEFAULT_PATIENT = {
  name: "Siddhant Angane",
  email: "siddhant@vitabridge.in",
  role: "patient",
  patientCode: "P00128",
};

const DEFAULT_DOCTOR = {
  name: "Dr. Meera Sharma",
  email: "meera@vitabridge.in",
  role: "doctor",
  specialty: "General Physician",
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("vb_user");
      return saved ? JSON.parse(saved) : DEFAULT_PATIENT;
    } catch {
      return DEFAULT_PATIENT;
    }
  });

  function signInUser(userData, token) {
    if (token) localStorage.setItem("vb_token", token);
    localStorage.setItem("vb_user", JSON.stringify(userData));
    setUser(userData);
  }

  function switchRole(role) {
    const nextUser = role === "doctor" ? DEFAULT_DOCTOR : DEFAULT_PATIENT;
    localStorage.setItem("vb_user", JSON.stringify(nextUser));
    setUser(nextUser);
  }

  function signOut() {
    localStorage.removeItem("vb_token");
    localStorage.removeItem("vb_user");
    setUser(DEFAULT_PATIENT);
  }

  return (
    <AuthContext.Provider value={{ user, signInUser, switchRole, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
