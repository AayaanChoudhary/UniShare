import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { getCart } from "../utils/store.js";

export default function Navbar({ title = null, rightActions = null }) {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    user,
    isAdmin,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    logout,
  } = useAuth();

  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const cartCount = getCart().length;

  const navLinks = [
    { to: "/home", label: "Dashboard" },
    { to: "/explore", label: "Explore" },
    { to: "/orders", label: "Orders" },
    { to: "/my-listings", label: "My Listings" },
    { to: "/needs", label: "Needs" },
    { to: "/radar", label: "Demand Radar" },
    { to: "/chat", label: "Chat" },
  ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const initials = (user?.fullName || "US")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate("/home")}
            className="flex items-center gap-2 text-left"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2563EB] text-xs font-extrabold text-white shadow-sm">
              U
            </span>
            <span className="text-base font-extrabold tracking-tight text-[#0F244D]">
              Uni<span className="text-[#2563EB]">Share</span>
            </span>
          </button>

          {title && (
            <span className="hidden border-l border-slate-200 pl-3 text-xs font-semibold text-slate-500 sm:inline-block">
              {title}
            </span>
          )}
        </div>

        <nav className="hidden items-center gap-1 lg:flex">
          {navLinks.map((lnk) => {
            const active = location.pathname === lnk.to;
            return (
              <button
                key={lnk.to}
                type="button"
                onClick={() => navigate(lnk.to)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#EEF4FF] text-[#1148A8]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {lnk.label}
              </button>
            );
          })}
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate("/admin")}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                location.pathname === "/admin"
                  ? "bg-[#0F244D] text-white"
                  : "text-[#0F244D] hover:bg-slate-100"
              }`}
            >
              Admin
            </button>
          )}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {rightActions}

          {cartCount > 0 && (
            <button
              type="button"
              onClick={() => navigate("/cart")}
              className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-[#2563EB] hover:bg-blue-100 sm:px-3"
            >
              Cart ({cartCount})
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMobileNavOpen((p) => !p);
              setNotifOpen(false);
              setMenuOpen(false);
            }}
            aria-label="Toggle navigation"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden"
          >
            <svg className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              {mobileNavOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((p) => !p);
                setMenuOpen(false);
                setMobileNavOpen(false);
              }}
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              <svg className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
              </svg>
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="fixed top-16 right-3 left-3 z-40 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl sm:absolute sm:top-full sm:right-0 sm:left-auto sm:mt-2 sm:w-80">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-bold text-slate-900">
                    Notifications ({unreadCount} unread)
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">
                      No notifications yet.
                    </p>
                  ) : (
                    notifications.slice(0, 12).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          if (!n.isRead) markNotificationRead(n.id);
                          setNotifOpen(false);
                          if (n.link) navigate(n.link);
                        }}
                        className={`w-full rounded-xl p-2.5 text-left transition ${
                          n.isRead ? "bg-slate-50" : "border border-blue-100 bg-blue-50/60"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900">{n.title}</p>
                          {!n.isRead && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#2563EB]" />}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-600">{n.body}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setMenuOpen((p) => !p);
                setNotifOpen(false);
                setMobileNavOpen(false);
              }}
              aria-label="Account menu"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#1148A8] to-indigo-600 text-xs font-bold text-white ring-2 ring-blue-100"
            >
              {initials}
            </button>

            {menuOpen && (
              <div className="absolute right-0 z-40 mt-2 w-52 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                <div className="border-b border-slate-100 px-3 py-2">
                  <p className="truncate text-xs font-bold text-slate-900">{user?.fullName || "Student"}</p>
                  <p
                    className={`mt-0.5 text-[11px] font-semibold ${
                      user?.verificationStatus === "APPROVED"
                        ? "text-emerald-600"
                        : user?.verificationStatus === "REJECTED"
                        ? "text-rose-600"
                        : "text-amber-600"
                    }`}
                  >
                    {user?.role === "ADMIN"
                      ? "Platform Admin"
                      : user?.verificationStatus === "APPROVED"
                      ? "✓ ID Verified"
                      : user?.verificationStatus === "REJECTED"
                      ? "ID Rejected"
                      : "ID Pending Review"}
                  </p>
                </div>

                <div className="mt-1 space-y-0.5 lg:hidden">
                  {navLinks.map((lnk) => (
                    <button
                      key={lnk.to}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        navigate(lnk.to);
                      }}
                      className="w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {lnk.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate("/profile");
                  }}
                  className="mt-1 w-full rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  My Profile &amp; ID Verification
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate("/admin");
                    }}
                    className="w-full rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#0F244D] hover:bg-slate-50"
                  >
                    Admin Dashboard
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {mobileNavOpen && (
        <nav className="border-t border-slate-100 bg-white px-4 py-3 lg:hidden">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {navLinks.map((lnk) => {
              const active = location.pathname === lnk.to;
              return (
                <button
                  key={lnk.to}
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    navigate(lnk.to);
                  }}
                  className={`rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                    active
                      ? "bg-[#EEF4FF] text-[#1148A8]"
                      : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {lnk.label}
                </button>
              );
            })}
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  navigate("/admin");
                }}
                className={`rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                  location.pathname === "/admin"
                    ? "bg-[#0F244D] text-white"
                    : "bg-slate-100 text-[#0F244D] hover:bg-slate-200"
                }`}
              >
                Admin
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
