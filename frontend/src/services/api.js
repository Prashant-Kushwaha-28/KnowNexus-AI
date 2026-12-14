import axios from "axios";
import { useAuth } from "../store/auth";

const baseURL = import.meta.env.VITE_API_URL || "/api";
export const api = axios.create({ baseURL });
let refreshRequest = null;

api.interceptors.request.use((config) => {
  const token = useAuth.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(response => response, async error => {
  const request = error.config;
  const auth = useAuth.getState();
  if (error.response?.status !== 401 || !request || request._retry ||
      /\/auth\/(login|register|refresh)$/.test(request.url || "")) {
    return Promise.reject(error);
  }
  if (!auth.refreshToken) {
    auth.clearAuth();
    return Promise.reject(error);
  }
  request._retry = true;
  try {
    if (!refreshRequest) {
      refreshRequest = axios.post(`${baseURL}/auth/refresh`, { refreshToken: auth.refreshToken })
        .then(response => {
          if (useAuth.getState().refreshToken !== auth.refreshToken) throw new Error("Session changed");
          auth.setAuth({ ...auth, ...response.data });
          return response.data.accessToken;
        }).finally(() => { refreshRequest = null; });
    }
    const token = await refreshRequest;
    request.headers.Authorization = `Bearer ${token}`;
    return api(request);
  } catch (refreshError) {
    if (useAuth.getState().refreshToken === auth.refreshToken) auth.clearAuth();
    return Promise.reject(refreshError);
  }
});
