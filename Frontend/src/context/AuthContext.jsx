import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../services/api";
import {
  clearAuthSession,
  getAuthToken,
  getStoredUser,
  pinTabSessionIfNeeded,
  saveAuthSession,
  updateStoredUser,
} from "../utils/sessionStore";

const AuthContext = createContext(null);

const DEFAULT_PATIENT = {
  name: "Siddhant Angane",
  email: "siddhant@vitabridge.in",
  role: "patient",
  roles: ["patient"],
  patientCode: "P00128",
};

const DEFAULT_DOCTOR = {
  name: "Dr. Meera Sharma",
  email: "meera@vitabridge.in",
  role: "doctor",
  roles: ["doctor"],
  specialty: "General Physician",
};

function normalizeUserShape(userData) {
  if (!userData) return null;
  const roles = Array.isArray(userData.roles) && userData.roles.length
    ? userData.roles
    : userData.role
    ? [userData.role]
    : ["patient"];
  const primaryRole = roles.includes("doctor") && !roles.includes("patient") ? "doctor" : userData.role || roles[0];
  return {
    ...userData,
    roles,
    role: primaryRole,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    pinTabSessionIfNeeded();
    return normalizeUserShape(getStoredUser()) || DEFAULT_PATIENT;
  });

  useEffect(() => {
    pinTabSessionIfNeeded();
    const token = getAuthToken();
    if (!token) return;

    api
      .getMe()
      .then((res) => {
        if (!res?.user) return;
        const cleanUser = normalizeUserShape(res.user);
        updateStoredUser(cleanUser);
        setUser(cleanUser);
      })
      .catch(() => {
        // Token invalid/expired: clear broken session cleanly
        clearAuthSession();
        setUser(DEFAULT_PATIENT);
      });
  }, []);

  const signInUser = useCallback((userData, token) => {
    const cleanUser = normalizeUserShape(userData);
    saveAuthSession(cleanUser, token);
    setUser(cleanUser);
  }, []);

  const updateUser = useCallback((partial) => {
    setUser((prev) => {
      const base = prev || DEFAULT_PATIENT;
      const next = normalizeUserShape({ ...base, ...partial });
      updateStoredUser(next);
      return next;
    });
  }, []);

  const switchRole = useCallback((role) => {
    const nextUser = role === "doctor" ? DEFAULT_DOCTOR : DEFAULT_PATIENT;
    updateStoredUser(nextUser);
    setUser(nextUser);
  }, []);

  const signOut = useCallback(() => {
    clearAuthSession();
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
