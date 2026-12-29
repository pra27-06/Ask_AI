const USER_STORAGE_KEY = "askai-user";

export function loadUserProfile() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.name !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveUserProfile({ name, email }) {
  const cleanName = (name || "").trim() || (email || "").split("@")[0] || "Creator";
  const profile = {
    name: cleanName,
    email: (email || "").trim(),
    signedInAt: Date.now(),
  };
  try {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
  return profile;
}

export function clearUserProfile() {
  try {
    localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
