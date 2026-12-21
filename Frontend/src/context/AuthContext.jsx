"use client";

// Technology: React Context API & JWT Authentication Session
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

// Normalizes user roles and primary role from stored or API user payloads.
function cleanUserRoles(userData) {
  if (!userData) return null;
  const roles = Array.isArray(userData.roles) && userData.roles.length
    ? userData.roles
    : userData.role
    ? [userData.role]
    : ["patient"];
  const primaryRole =
    roles.includes("doctor") && !roles.includes("patient") ? "doctor" : userData.role || roles[0];
  return {
    ...userData,
    roles,
    role: primaryRole,
  };
}

// Technology: React Context Provider (Hydrates safely on client in Next.js)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(DEFAULT_PATIENT);

  useEffect(() => {
    pinTabSessionIfNeeded();
    const saved = cleanUserRoles(getStoredUser());
    if (saved) {
      setUser(saved);
    }

    const token = getAuthToken();
    if (!token) return;

    api
      .getMe()
      .then((res) => {
        if (!res?.user) return;
        const freshUser = cleanUserRoles(res.user);
        updateStoredUser(freshUser);
        setUser(freshUser);
      })
      .catch(() => {
        clearAuthSession();
        setUser(DEFAULT_PATIENT);
      });
  }, []);

  const signInUser = useCallback((userData, token) => {
    const cleanUser = cleanUserRoles(userData);
    saveAuthSession(cleanUser, token);
    setUser(cleanUser);
  }, []);

  const updateUser = useCallback((partial) => {
    setUser((prev) => {
      const base = prev || DEFAULT_PATIENT;
      const next = cleanUserRoles({ ...base, ...partial });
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

// React hook providing access to the authenticated user session and auth helper functions.
export function useAuth() {
  return useContext(AuthContext);
}
