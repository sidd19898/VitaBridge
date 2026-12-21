// Technology: Browser Web Storage (sessionStorage & localStorage per browser tab)
const TOKEN_KEY = "vb_token";
const USER_KEY = "vb_user";

// Reads the active tab's JWT auth token from sessionStorage (with localStorage fallback).
export function getAuthToken() {
  if (typeof window === "undefined") return "";
  try {
    return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

// Reads the logged-in user profile object for the current browser tab.
export function getStoredUser() {
  if (typeof window === "undefined") return null;
  try {
    const tabUser = sessionStorage.getItem(USER_KEY);
    if (tabUser) return JSON.parse(tabUser);
    const savedUser = localStorage.getItem(USER_KEY);
    if (savedUser) return JSON.parse(savedUser);
    return null;
  } catch {
    return null;
  }
}

// Copies initial auth session into sessionStorage so multiple tabs can test Patient & Doctor separately.
export function pinTabSessionIfNeeded() {
  if (typeof window === "undefined") return;
  try {
    if (!sessionStorage.getItem(TOKEN_KEY)) {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token) sessionStorage.setItem(TOKEN_KEY, token);
    }
    if (!sessionStorage.getItem(USER_KEY)) {
      const user = localStorage.getItem(USER_KEY);
      if (user) sessionStorage.setItem(USER_KEY, user);
    }
  } catch {
    // Ignore storage errors
  }
}

// Persists JWT token and user details into browser storage after login or registration.
export function saveAuthSession(userData, token) {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(TOKEN_KEY, token);
    }
    if (userData) {
      const serialized = JSON.stringify(userData);
      sessionStorage.setItem(USER_KEY, serialized);
      localStorage.setItem(USER_KEY, serialized);
    }
  } catch {
    // Ignore storage quota issues
  }
}

// Updates cached user fields in browser storage after profile edits.
export function updateStoredUser(userData) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(userData);
    sessionStorage.setItem(USER_KEY, serialized);
    const savedUser = localStorage.getItem(USER_KEY);
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      if (!parsedUser?.email || parsedUser.email === userData?.email) {
        localStorage.setItem(USER_KEY, serialized);
      }
    }
  } catch {
    // Ignore storage quota issues
  }
}

// Clears auth tokens and cached user profiles during sign-out or token expiry.
export function clearAuthSession() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}
