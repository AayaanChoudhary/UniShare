import React from "react";
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AiConciergeWidget from "./components/AiConciergeWidget.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import Login from "./pages/loginPage.jsx";
import Register from "./pages/RegisterPage.jsx";
import AdminLogin from "./pages/AdminLoginPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import ItemDetail from "./pages/ItemDetail.jsx";
import OrderStatusPage from "./pages/OrderStatusPage.jsx";
import CartPage from "./pages/CartPage.jsx";
import MyListingsPage from "./pages/MyListingsPage.jsx";
import ExplorePage from "./pages/ExplorePage.jsx";
import Chat from "./pages/Chat.jsx";
import NeedRequests from "./pages/NeedRequests.jsx";
import DemandRadar from "./pages/DemandRadar.jsx";
import Profile from "./pages/Profile.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";

function LandingRoute() {
  const navigate = useNavigate();
  return <LandingPage onNavigate={(path) => navigate(path)} />;
}

function LiveNotificationToast() {
  const navigate = useNavigate();
  const { toast, dismissToast } = useAuth();
  if (!toast) return null;

  return (
    <div className="fixed top-3 right-3 left-3 z-50 rounded-2xl border border-blue-200 bg-white p-3.5 shadow-2xl sm:top-4 sm:right-4 sm:left-auto sm:w-80">
      <div className="flex items-start justify-between gap-2">
        <div
          onClick={() => {
            dismissToast();
            if (toast.link) navigate(toast.link);
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              dismissToast();
              if (toast.link) navigate(toast.link);
            }
          }}
          className="cursor-pointer"
        >
          <p className="text-xs font-extrabold text-[#1148A8]">🔔 {toast.title}</p>
          {toast.body && <p className="mt-0.5 text-[11px] text-slate-600">{toast.body}</p>}
        </div>
        <button
          type="button"
          onClick={dismissToast}
          className="rounded px-1.5 text-xs text-slate-400 hover:text-slate-700"
        >
          ✕
        </button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <LiveNotificationToast />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingRoute />} />
          <Route path="/auth" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Protected Routes */}
          <Route path="/home" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
          <Route path="/explore" element={<ProtectedRoute><ExplorePage /></ProtectedRoute>} />
          <Route path="/marketplace" element={<ProtectedRoute><ExplorePage /></ProtectedRoute>} />
          <Route path="/orders" element={<ProtectedRoute><OrderStatusPage /></ProtectedRoute>} />
          <Route path="/bookings" element={<ProtectedRoute><OrderStatusPage /></ProtectedRoute>} />
          <Route path="/my-listings" element={<ProtectedRoute><MyListingsPage /></ProtectedRoute>} />
          <Route path="/cart" element={<ProtectedRoute><CartPage /></ProtectedRoute>} />
          <Route path="/items/:id" element={<ProtectedRoute><ItemDetail /></ProtectedRoute>} />
          <Route path="/item/:id" element={<ProtectedRoute><ItemDetail /></ProtectedRoute>} />
          <Route path="/chat" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
          <Route path="/needs" element={<ProtectedRoute><NeedRequests /></ProtectedRoute>} />
          <Route path="/radar" element={<ProtectedRoute><DemandRadar /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/profile/:id" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        <AiConciergeWidget />
      </BrowserRouter>
    </AuthProvider>
  );
}
