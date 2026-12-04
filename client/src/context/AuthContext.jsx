import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import api from "../api/axios.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem("unishare_token") || "";
    } catch {
      return "";
    }
  });
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem("unishare_user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => Boolean(token));
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState(null);
  const [socket, setSocket] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((title, body = "", link = null) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), title, body, link });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const persistAuth = useCallback((userData, jwtToken) => {
    try {
      if (jwtToken) {
        localStorage.setItem("unishare_token", jwtToken);
        localStorage.setItem("unishare_auth", "true");
      }
      if (userData) {
        localStorage.setItem("unishare_user", JSON.stringify(userData));
        localStorage.setItem("unishare_user_name", userData.fullName || "");
        localStorage.setItem("unishare_user_email", userData.email || "");
        localStorage.setItem("unishare_role", userData.role === "ADMIN" ? "admin" : "student");
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const logout = useCallback(() => {
    try {
      localStorage.removeItem("unishare_token");
      localStorage.removeItem("unishare_auth");
      localStorage.removeItem("unishare_user");
      localStorage.removeItem("unishare_user_name");
      localStorage.removeItem("unishare_user_email");
      localStorage.removeItem("unishare_user_profile");
      localStorage.removeItem("unishare_role");
      localStorage.removeItem("unishare_cart");
    } catch {
      // ignore
    }
    setSocket((prev) => {
      if (prev) prev.disconnect();
      return null;
    });
    setToken("");
    setUser(null);
    setNotifications([]);
    setUnreadCount(0);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => logout();
    window.addEventListener("unishare:unauthorized", onUnauthorized);
    return () => window.removeEventListener("unishare:unauthorized", onUnauthorized);
  }, [logout]);

  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await api.get("/notifications");
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore transient notification errors
    }
  }, [token]);

  const refreshUser = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get("/auth/me");
      setUser(data.user);
      persistAuth(data.user, token);
      return data.user;
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        logout();
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [token, persistAuth, logout]);

  const login = useCallback(
    (userData, jwtToken) => {
      setToken(jwtToken);
      setUser(userData);
      setLoading(false);
      persistAuth(userData, jwtToken);
    },
    [persistAuth]
  );

  const markNotificationRead = useCallback(async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await api.patch("/notifications/read-all");
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    refreshUser();
    fetchNotifications();
  }, [token, refreshUser, fetchNotifications]);

  // Connect Socket.IO for live notifications and booking chat
  useEffect(() => {
    if (!token || !user?.id) {
      setSocket(null);
      return undefined;
    }

    const socketOrigin = import.meta.env.VITE_API_ORIGIN || undefined;
    const s = io(socketOrigin, {
      withCredentials: true,
      transports: ["websocket", "polling"],
    });
    setSocket(s);

    s.on("connect", () => {
      s.emit("join_user", user.id);
    });

    s.on("notification", (notif) => {
      setNotifications((prev) => [
        {
          id: notif.id || `live-${Date.now()}`,
          title: notif.title,
          body: notif.body || "",
          type: notif.type || "INFO",
          link: notif.link || "/orders",
          isRead: false,
          createdAt: notif.createdAt || new Date().toISOString(),
        },
        ...prev,
      ]);
      setUnreadCount((c) => c + 1);
      showToast(notif.title, notif.body || "", notif.link || null);
    });

    return () => {
      s.disconnect();
      setSocket(null);
    };
  }, [token, user?.id, showToast]);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === "ADMIN",
        isVerifiedStudent: user?.role === "ADMIN" || user?.verificationStatus === "APPROVED",
        notifications,
        unreadCount,
        toast,
        dismissToast: () => setToast(null),
        showToast,
        login,
        logout,
        refreshUser,
        fetchNotifications,
        markNotificationRead,
        markAllNotificationsRead,
        socket,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
