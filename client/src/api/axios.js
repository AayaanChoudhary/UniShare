import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "/api";

const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem("unishare_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore storage errors
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const reqUrl = String(err.config?.url || "");
    const isAuthAttempt = reqUrl.includes("/auth/login") || reqUrl.includes("/auth/admin/login");
    if (err.response?.status === 401 && !isAuthAttempt) {
      try {
        const hadToken = Boolean(localStorage.getItem("unishare_token"));
        if (hadToken) {
          localStorage.removeItem("unishare_token");
          localStorage.removeItem("unishare_auth");
          localStorage.removeItem("unishare_user");
          window.dispatchEvent(new Event("unishare:unauthorized"));
        }
      } catch {
        // ignore
      }
    }
    return Promise.reject(err);
  }
);

export function resolveMediaUrl(url) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  const backendOrigin = import.meta.env.VITE_API_ORIGIN || "";
  if (url.startsWith("/uploads/") || url.startsWith("/api/")) {
    return `${backendOrigin}${url}`;
  }
  return url;
}

export default api;
