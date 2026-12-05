const TOKEN_KEY = "vb_token";
const USER_KEY = "vb_user";

/**
 * Per-tab session storage helper.
 * Each browser tab pins its own active token & user in sessionStorage once established,
 * so logging in as a Doctor in Tab 2 does not hijack an active Patient session in Tab 1.
 */
export function getAuthToken() {
  return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || "";
}

export function getStoredUser() {
  try {
    const tabRaw = sessionStorage.getItem(USER_KEY);
    if (tabRaw) return JSON.parse(tabRaw);
    const localRaw = localStorage.getItem(USER_KEY);
    if (localRaw) return JSON.parse(localRaw);
    return null;
  } catch {
    return null;
  }
}

export function pinTabSessionIfNeeded() {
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

export function saveAuthSession(userData, token) {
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

export function updateStoredUser(userData) {
  try {
    const serialized = JSON.stringify(userData);
    sessionStorage.setItem(USER_KEY, serialized);
    // Keep localStorage synced only if it currently holds the same account
    const localRaw = localStorage.getItem(USER_KEY);
    if (localRaw) {
      const parsedLocal = JSON.parse(localRaw);
      if (!parsedLocal?.email || parsedLocal.email === userData?.email) {
        localStorage.setItem(USER_KEY, serialized);
      }
    }
  } catch {
    // Ignore storage quota issues
  }
}

export function clearAuthSession() {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage errors
  }
}
