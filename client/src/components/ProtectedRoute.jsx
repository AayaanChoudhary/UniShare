import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export function isAuthenticated() {
  try {
    return Boolean(localStorage.getItem("unishare_token")) || localStorage.getItem("unishare_auth") === "true";
  } catch {
    return false;
  }
}

export default function ProtectedRoute({ children, adminOnly = false }) {
  const location = useLocation();
  const { isAuthenticated: authed, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFD] text-slate-600">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-sm">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
          <span className="text-sm font-semibold">Loading UniShare...</span>
        </div>
      </div>
    );
  }

  if (!authed) {
    return <Navigate to={adminOnly ? "/admin/login" : "/login"} replace state={{ from: location }} />;
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/home" replace />;
  }

  return children;
}
