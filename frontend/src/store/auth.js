import { create } from "zustand";

function readAuth() {
  try {
    const value = JSON.parse(localStorage.getItem("rag-auth") || "{}");
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

const savedAuth = readAuth();

export const useAuth = create((set) => ({
  accessToken: savedAuth.accessToken || "",
  refreshToken: savedAuth.refreshToken || "",
  user: savedAuth.user || null,
  permissions: Array.isArray(savedAuth.permissions) ? savedAuth.permissions : [],
  setAuth: (data) => {
    const next = {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      user: data.user,
      permissions: data.permissions || []
    };
    localStorage.setItem("rag-auth", JSON.stringify(next));
    set(next);
  },
  setMe: (data) => {
    const next = { ...useAuth.getState(), user: data.user, permissions: data.permissions || [] };
    localStorage.setItem("rag-auth", JSON.stringify(next));
    set(next);
  },
  clearAuth: () => {
    localStorage.removeItem("rag-auth");
    set({ accessToken: "", refreshToken: "", user: null, permissions: [] });
  }
}));
