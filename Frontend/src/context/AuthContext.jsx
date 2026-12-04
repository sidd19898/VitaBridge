import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../services/api";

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

  useEffect(() => {
    const token = localStorage.getItem("vb_token");
    if (!token) return;

    api
      .getMe()
      .then((res) => {
        if (!res?.user) return;
        setUser((prev) => {
          const merged = { ...(prev || {}), ...res.user };
          localStorage.setItem("vb_user", JSON.stringify(merged));
          return merged;
        });
      })
      .catch(() => {});
  }, []);

  const signInUser = useCallback((userData, token) => {
    if (token) localStorage.setItem("vb_token", token);
    localStorage.setItem("vb_user", JSON.stringify(userData));
    setUser(userData);
  }, []);

  const updateUser = useCallback((partial) => {
    setUser((prev) => {
      const next = { ...(prev || DEFAULT_PATIENT), ...partial };
      try {
        localStorage.setItem("vb_user", JSON.stringify(next));
      } catch {
        // Ignore storage quota issues while keeping in-memory state updated
      }
      return next;
    });
  }, []);

  const switchRole = useCallback((role) => {
    const nextUser = role === "doctor" ? DEFAULT_DOCTOR : DEFAULT_PATIENT;
    localStorage.setItem("vb_user", JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem("vb_token");
    localStorage.removeItem("vb_user");
    setUser(DEFAULT_PATIENT);
  }, []);

  return (
    <AuthContext.Provider value={{ user, signInUser, updateUser, switchRole, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
