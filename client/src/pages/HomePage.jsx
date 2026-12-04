import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { resolveMediaUrl } from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";
import { formatItemPrice } from "../components/ItemCard.jsx";
import { getCart } from "../utils/store.js";

const SIDEBAR_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "home", to: "/home" },
  { id: "explore", label: "Explore", icon: "search", to: "/explore" },
  { id: "orders", label: "Order Statuses", icon: "orders", to: "/orders" },
  { id: "listings", label: "My Listings", icon: "list", to: "/my-listings" },
  { id: "needs", label: "Need Requests", icon: "sparkle", to: "/needs" },
  { id: "radar", label: "Demand Radar", icon: "radar", to: "/radar" },
  { id: "messages", label: "Messages", icon: "mail", to: "/chat" },
  { id: "profile", label: "Profile & ID", icon: "user", to: "/profile" },
];

function UniShareCapLogo({ className = "h-7 w-7" }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none">
      <path d="M32 10L4 23L32 36L60 23L32 10Z" fill="currentColor" />
      <path d="M14 29.5V41.5C14 45.5 22.0589 49 32 49C41.9411 49 50 45.5 50 41.5V29.5L32 38L14 29.5Z" fill="currentColor" />
      <path d="M8 25V41" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="8" cy="43" r="2.5" fill="currentColor" />
    </svg>
  );
}

function NavIcon({ name, className = "h-[18px] w-[18px]" }) {
  switch (name) {
    case "home":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M11.47 3.84a.75.75 0 011.06 0l8.69 8.69a.75.75 0 101.06-1.06l-8.689-8.69a2.25 2.25 0 00-3.182 0l-8.69 8.69a.75.75 0 001.061 1.06l8.69-8.69z" />
          <path d="M12 5.432l8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 01-.75-.75v-4.5a.75.75 0 00-.75-.75h-3a.75.75 0 00-.75.75V21a.75.75 0 01-.75.75H5.625a1.875 1.875 0 01-1.875-1.875v-6.198a2.29 2.29 0 00.091-.086L12 5.43z" />
        </svg>
      );
    case "search":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
        </svg>
      );
    case "orders":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case "list":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      );
    case "sparkle":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
        </svg>
      );
    case "radar":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
        </svg>
      );
    case "mail":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
        </svg>
      );
    case "bell":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
        </svg>
      );
    default:
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
        </svg>
      );
  }
}

export default function HomePage() {
  const navigate = useNavigate();
  const {
    user,
    isAdmin,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    logout,
  } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [needModalOpen, setNeedModalOpen] = useState(false);
  const [needText, setNeedText] = useState("");
  const [needBudget, setNeedBudget] = useState("");
  const [needUseAi, setNeedUseAi] = useState(true);
  const [needLoading, setNeedLoading] = useState(false);
  const [needResult, setNeedResult] = useState(null);
  const [needError, setNeedError] = useState("");

  const [items, setItems] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [unreadChat, setUnreadChat] = useState(0);
  const [loadingData, setLoadingData] = useState(true);

  const cartCount = getCart().length;

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoadingData(true);
      try {
        const [itemsRes, bookingsRes, threadsRes] = await Promise.all([
          api.get("/items"),
          api.get("/bookings"),
          api.get("/chat/threads"),
        ]);
        if (!active) return;
        setItems(itemsRes.data.items || []);
        setBookings(bookingsRes.data.bookings || []);
        const totalUnread = (threadsRes.data.threads || []).reduce((acc, t) => acc + (t.unreadCount || 0), 0);
        setUnreadChat(totalUnread);
      } catch {
        // handled gracefully
      } finally {
        if (active) setLoadingData(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const activeCount = bookings.filter((b) =>
      ["REQUESTED", "APPROVED", "ACTIVE", "OVERDUE"].includes(b.status)
    ).length;
    const borrowedCount = bookings.filter((b) => b.borrowerId === user?.id).length;
    const lentCount = bookings.filter((b) => b.lenderId === user?.id).length;
    return [
      { id: "bookings", label: "Active Bookings", value: String(activeCount), iconBg: "bg-blue-50 text-blue-600" },
      { id: "borrowed", label: "Items Borrowed", value: String(borrowedCount), iconBg: "bg-emerald-50 text-emerald-600" },
      { id: "lent", label: "Items Lent", value: String(lentCount), iconBg: "bg-sky-50 text-sky-600" },
      {
        id: "rating",
        label: "Your Rating",
        value: Number(user?.avgRating ?? 5.0).toFixed(1),
        showStar: true,
        iconBg: "bg-amber-50 text-amber-500",
      },
    ];
  }, [bookings, user]);

  const upcomingReturns = useMemo(() => {
    return bookings
      .filter((b) => b.borrowerId === user?.id && ["APPROVED", "ACTIVE", "OVERDUE"].includes(b.status))
      .slice(0, 3);
  }, [bookings, user]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const otherItems = items.filter((it) => it.ownerId !== user?.id);
    const pool = otherItems.length > 0 ? otherItems : items;
    if (!q) return pool;
    return pool.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.pickupLocation.toLowerCase().includes(q) ||
        (item.owner?.fullName || "").toLowerCase().includes(q)
    );
  }, [items, searchQuery, user?.id]);

  const ITEMS_PER_PAGE = 3;
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = filteredItems.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE);

  const firstName = (user?.fullName || "Student").split(" ")[0];

  const handleNeedSubmit = async (e) => {
    e.preventDefault();
    setNeedError("");
    setNeedResult(null);
    if (needText.trim().length < 6) {
      setNeedError("Describe what you need in at least 6 characters.");
      return;
    }
    setNeedLoading(true);
    try {
      const { data } = await api.post("/ai/needs", {
        rawPrompt: needText.trim(),
        maxBudget: needBudget ? Number(needBudget) : null,
        useAi: needUseAi,
      });
      setNeedResult(data.need);
      setNeedText("");
      setNeedBudget("");
    } catch (err) {
      setNeedError(err.response?.data?.message || "Failed to post need request.");
    } finally {
      setNeedLoading(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div>
        <div className="flex items-center gap-2.5 px-2.5">
          <UniShareCapLogo className="h-7 w-7 text-[#0F244D]" />
          <span className="text-xl font-extrabold tracking-tight text-[#0F244D]">UniShare</span>
        </div>

        <nav className="mt-7 space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const active = item.id === "dashboard";
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(item.to);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-[#E9F0FF] font-semibold text-[#1148A8]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-3">
                  <NavIcon name={item.icon} />
                  {item.label}
                </span>
                {item.id === "messages" && unreadChat > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white">
                    {unreadChat}
                  </span>
                )}
              </button>
            );
          })}
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate("/admin")}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-[#0F244D] hover:bg-slate-100"
            >
              <span>🛡️</span>
              <span>Admin Console</span>
            </button>
          )}
        </nav>
      </div>

      <div className="mt-6 rounded-2xl bg-gradient-to-br from-[#0F1E42] to-[#162C63] p-4 text-white shadow-md">
        <p className="text-xs font-bold text-amber-300">✦ UniAi Powered</p>
        <p className="mt-1 text-sm font-bold">Need Campus Gear?</p>
        <p className="mt-1 text-[11px] text-blue-100">
          Parse multi-item requests or draft a listing from 1 photo.
        </p>
        <button
          type="button"
          onClick={() => navigate("/needs")}
          className="mt-3 w-full rounded-xl bg-white/15 py-2 text-xs font-bold text-white hover:bg-white/25"
        >
          Open Need Matcher →
        </button>
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen bg-[#EEF3FC] p-0 sm:p-4 lg:p-6"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1260px] overflow-hidden bg-white shadow-xl sm:rounded-3xl sm:border sm:border-[#E2EAF7]">
        <aside className="hidden w-60 shrink-0 border-r border-slate-100 lg:block">
          {sidebarContent}
        </aside>

        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileMenuOpen(false)} />
            <div className="relative z-10 w-64 bg-white shadow-xl">{sidebarContent}</div>
          </div>
        )}

        <div className="flex flex-1 flex-col bg-[#F8FAFE]">
          <header className="flex items-center justify-between gap-2.5 border-b border-slate-100 bg-white px-3.5 py-3 sm:gap-4 sm:px-7 sm:py-3.5">
            <div className="flex flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                aria-label="Open menu"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                </svg>
              </button>

              <div className="relative w-full max-w-md">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <NavIcon name="search" className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  maxLength={60}
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search campus gear, hostels, or owners..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F7FB] py-2 pr-4 pl-10 text-sm text-slate-800 placeholder-slate-400 focus:border-[#1148A8] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="relative flex items-center gap-3">
              {cartCount > 0 && (
                <button
                  type="button"
                  onClick={() => navigate("/cart")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F0FF] px-3.5 py-2 text-xs font-bold text-[#1148A8] transition hover:bg-blue-100"
                >
                  Cart ({cartCount})
                </button>
              )}

              {/* Notifications Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen((prev) => !prev);
                    setProfileMenuOpen(false);
                  }}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  aria-label="Notifications"
                >
                  <NavIcon name="bell" className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div className="fixed top-16 right-3 left-3 z-30 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl sm:absolute sm:top-full sm:right-0 sm:left-auto sm:mt-2 sm:w-80">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <p className="text-xs font-bold text-slate-900">Notifications</p>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-[11px] font-semibold text-[#1148A8] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-400">No notifications yet.</p>
                      ) : (
                        notifications.slice(0, 10).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              if (!n.isRead) markNotificationRead(n.id);
                              setNotificationsOpen(false);
                              if (n.link) navigate(n.link);
                            }}
                            className={`w-full rounded-xl p-2.5 text-left ${
                              n.isRead ? "bg-slate-50" : "border border-blue-100 bg-blue-50/70"
                            }`}
                          >
                            <p className="text-xs font-bold text-slate-900">{n.title}</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">{n.body}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Avatar */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen((prev) => !prev);
                    setNotificationsOpen(false);
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#1148A8] to-indigo-600 text-xs font-bold text-white ring-2 ring-blue-100"
                >
                  {firstName.slice(0, 2).toUpperCase()}
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 z-30 mt-2 w-48 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                    <div className="border-b border-slate-100 px-3 py-2">
                      <p className="truncate text-xs font-bold text-slate-900">{user?.fullName}</p>
                      <p className="text-[11px] text-emerald-600">
                        {user?.verificationStatus === "APPROVED" ? "✓ Verified Student" : `ID ${user?.verificationStatus}`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        navigate("/profile");
                      }}
                      className="mt-1 w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      View Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        navigate("/login");
                      }}
                      className="w-full rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      Log Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-7">
            {user?.verificationStatus !== "APPROVED" && user?.role !== "ADMIN" && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                <div>
                  <span className="font-bold">
                    University ID {user?.verificationStatus === "REJECTED" ? "Rejected" : "Pending Admin Review"}:
                  </span>{" "}
                  {user?.verificationStatus === "REJECTED"
                    ? user?.idRejectionReason || "Please upload a clearer ID card."
                    : "You can browse campus gear now; booking and listing unlock once an Admin approves your University ID."}
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/profile")}
                  className="rounded-xl bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-700"
                >
                  {user?.universityIdUrl ? "View ID Status" : "Upload ID Card"}
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[26px]">
                  Welcome, {firstName}! <span role="img" aria-label="wave">👋</span>
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Live SGT University peer sharing • {user?.department || "Campus Member"}
                </p>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                  user?.verificationStatus === "APPROVED"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-700"
                }`}
              >
                {user?.verificationStatus === "APPROVED" ? "✓ Verified Student" : `ID ${user?.verificationStatus}`}
              </span>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.id}
                  className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
                >
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.iconBg}`}>
                    <span className="text-base font-extrabold">{stat.showStar ? "★" : "•"}</span>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-2xl font-extrabold text-slate-900">
                      {stat.value}
                      {stat.showStar && <span className="text-lg text-amber-400">★</span>}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-7 grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">Live Campus Gear</h2>
                  <button
                    type="button"
                    onClick={() => navigate("/explore")}
                    className="text-xs font-semibold text-[#1148A8] hover:underline"
                  >
                    See all &amp; AI Smart Search →
                  </button>
                </div>

                {loadingData ? (
                  <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3].map((k) => (
                      <div key={k} className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-white p-4" />
                    ))}
                  </div>
                ) : (
                  <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {paginatedItems.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => navigate(`/items/${item.id}`)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") navigate(`/items/${item.id}`);
                        }}
                        className="flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#1148A8]/40 hover:shadow-md"
                      >
                        <div>
                          <div className="h-36 w-full overflow-hidden rounded-xl bg-[#EEF4FF]">
                            {item.images?.[0] ? (
                              <img
                                src={resolveMediaUrl(item.images[0])}
                                alt={item.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-2xl text-[#1148A8]">
                                📦
                              </div>
                            )}
                          </div>
                          <h3 className="mt-3 line-clamp-1 text-sm font-bold text-slate-900">{item.title}</h3>
                          <p className="mt-0.5 text-xs font-bold text-emerald-600">{formatItemPrice(item)}</p>
                          <p className="mt-1 text-xs text-slate-500">
                            <span className="text-amber-400">★</span>{" "}
                            <span className="font-semibold text-slate-700">
                              {Number(item.owner?.avgRating ?? 5).toFixed(1)}
                            </span>{" "}
                            • {item.pickupLocation}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/items/${item.id}`);
                          }}
                          className="mt-3.5 w-full rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-[#1148A8] transition hover:border-[#1148A8] hover:bg-blue-50"
                        >
                          Book Now
                        </button>
                      </div>
                    ))}
                    {filteredItems.length === 0 && (
                      <div className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                        No matching items found. Try posting a Need Request!
                      </div>
                    )}
                  </div>
                )}

                {totalPages > 1 && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs">
                    <span className="font-medium text-slate-500">
                      Page {safePage} of {totalPages}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600 disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-5 lg:col-span-4">
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">Upcoming Handovers</h2>
                    <button
                      type="button"
                      onClick={() => navigate("/orders")}
                      className="text-xs font-semibold text-[#1148A8] hover:underline"
                    >
                      See all →
                    </button>
                  </div>

                  <div className="mt-3.5 divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                    {upcomingReturns.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400">
                        No upcoming pickups or returns right now.
                      </div>
                    ) : (
                      upcomingReturns.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => navigate("/orders")}
                          className="flex w-full items-center justify-between gap-3 p-3.5 text-left hover:bg-slate-50"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">{b.item?.title}</p>
                            <p className="truncate text-xs text-slate-500">
                              {b.status} • Due {new Date(b.endTime).toLocaleDateString()}
                            </p>
                          </div>
                          <span className="rounded-lg bg-blue-50 px-2 py-1 font-mono text-[11px] font-bold text-[#1148A8]">
                            {b.status === "APPROVED" ? `PIN ${b.pickupPin}` : `PIN ${b.returnPin}`}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>

                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2A6B] via-[#153A8A] to-[#1D4ED8] p-5 text-white shadow-md">
                  <div className="relative z-10">
                    <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase">
                      ✦ AI Multi-Item Match
                    </span>
                    <h3 className="mt-2 text-base font-bold">Post a Need Request</h3>
                    <p className="mt-1 text-xs leading-relaxed text-blue-100">
                      Describe multiple items + budget in natural language and let UniAi match live campus gear!
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setNeedResult(null);
                        setNeedError("");
                        setNeedModalOpen(true);
                      }}
                      className="mt-4 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#0F2A6B] shadow-sm hover:bg-blue-50"
                    >
                      Create Request
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* Quick Need Request Modal */}
      {needModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Post a Need Request</h3>
              <button
                type="button"
                onClick={() => setNeedModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              UniAi parses your natural-language bundle and matches live SGT listings (with rule-based fallback).
            </p>

            {needError && (
              <div className="mt-3 rounded-xl bg-rose-50 p-2.5 text-xs font-semibold text-rose-700">{needError}</div>
            )}

            <form onSubmit={handleNeedSubmit} className="mt-4 space-y-3 text-xs">
              <textarea
                rows={3}
                minLength={6}
                maxLength={400}
                value={needText}
                onChange={(e) => setNeedText(e.target.value)}
                required
                placeholder='e.g. "Need a Casio calculator + lab coat for tomorrow morning exam under ₹80"'
                className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-800 focus:border-[#1148A8] focus:outline-none"
              />
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type="number"
                  min={0}
                  placeholder="Max budget ₹ (optional)"
                  value={needBudget}
                  onChange={(e) => setNeedBudget(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
                />
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3 py-2">
                  <span className="font-semibold text-slate-700">✦ Use UniAi</span>
                  <input
                    type="checkbox"
                    checked={needUseAi}
                    onChange={(e) => setNeedUseAi(e.target.checked)}
                    className="accent-[#1148A8]"
                  />
                </label>
              </div>

              {needResult ? (
                <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <p className="font-bold text-emerald-800">
                    ✓ Posted! Match Status: {needResult.matchStatus}
                  </p>
                  <p className="text-[11px] text-emerald-700">{needResult.aiParsedSummary}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setNeedModalOpen(false);
                      navigate("/needs");
                    }}
                    className="w-full rounded-xl bg-emerald-600 py-2 font-bold text-white"
                  >
                    View Matches on Need Radar →
                  </button>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={needLoading}
                  className="w-full rounded-xl bg-[#1148A8] py-2.5 font-semibold text-white hover:bg-[#0d3c8f] disabled:opacity-60"
                >
                  {needLoading ? "Parsing & Matching..." : "Submit Need Request"}
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
