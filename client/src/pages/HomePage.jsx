import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const SIDEBAR_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "home" },
  { id: "explore", label: "Explore", icon: "search" },
  { id: "listings", label: "My Listings", icon: "list" },
  { id: "sharing", label: "My Sharing", icon: "share" },
  { id: "messages", label: "Messages", icon: "mail", badge: 3 },
  { id: "notifications", label: "Notifications", icon: "bell", badge: 2 },
  { id: "profile", label: "Profile", icon: "user" },
  { id: "settings", label: "Settings", icon: "settings" },
];

const STATS = [
  {
    id: "bookings",
    label: "Active Bookings",
    value: "2",
    icon: "calendar",
    iconBg: "bg-blue-50 text-blue-600",
  },
  {
    id: "borrowed",
    label: "Items Borrowed",
    value: "5",
    icon: "box",
    iconBg: "bg-emerald-50 text-emerald-600",
  },
  {
    id: "lent",
    label: "Items Lent",
    value: "3",
    icon: "send",
    iconBg: "bg-sky-50 text-sky-600",
  },
  {
    id: "rating",
    label: "Your Rating",
    value: "4.8",
    showStar: true,
    icon: "star",
    iconBg: "bg-amber-50 text-amber-500",
  },
];

const RECOMMENDED_ITEMS = [
  {
    id: 1,
    title: "Sony Headphones",
    priceLabel: "₹50/day",
    isFree: false,
    rating: "4.8",
    reviews: 120,
    cta: "Book Now",
    location: "Block C Hostel",
    owner: "Rohan Malhotra",
    visual: "headphones",
  },
  {
    id: 2,
    title: "Casio Calculator",
    priceLabel: "Free",
    isFree: true,
    rating: "4.7",
    reviews: 98,
    cta: "Borrow",
    location: "Central Library",
    owner: "Riya Verma",
    visual: "calculator",
  },
  {
    id: 3,
    title: "Backpack",
    priceLabel: "₹30/day",
    isFree: false,
    rating: "4.9",
    reviews: 76,
    cta: "Rent Now",
    location: "Boys Hostel 2",
    owner: "Siddharth Jain",
    visual: "backpack",
  },
];

const UPCOMING_RETURNS = [
  {
    id: 1,
    title: "Physics Textbook",
    due: "Today, 5:00 PM",
    location: "Library Gate 1",
    pin: "3914",
    visual: "book",
  },
  {
    id: 2,
    title: "Tripod Stand",
    due: "Tomorrow, 10:00 AM",
    location: "Block C Hostel",
    pin: "7420",
    visual: "tripod",
  },
];

const SAMPLE_NOTIFICATIONS = [
  {
    id: 1,
    title: "Return reminder: Physics Textbook due Today, 5:00 PM",
    time: "18 mins ago",
  },
  {
    id: 2,
    title: "Riya Verma approved your Casio Calculator pickup photos",
    time: "2 hours ago",
  },
];

function UniShareCapLogo({ className = "h-7 w-7" }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none">
      <path d="M32 10L4 23L32 36L60 23L32 10Z" fill="currentColor" />
      <path
        d="M14 29.5V41.5C14 45.5 22.0589 49 32 49C41.9411 49 50 45.5 50 41.5V29.5L32 38L14 29.5Z"
        fill="currentColor"
      />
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
    case "list":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
        </svg>
      );
    case "share":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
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
    case "user":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
        </svg>
      );
    default:
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
  }
}

function StatIcon({ name }) {
  if (name === "calendar") {
    return (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
      </svg>
    );
  }
  if (name === "box") {
    return (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
      </svg>
    );
  }
  if (name === "send") {
    return (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
      </svg>
    );
  }
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9L12 2.5z" />
    </svg>
  );
}

function ProductIllustration({ type }) {
  if (type === "headphones") {
    return (
      <div className="flex h-36 w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#F3EFEA] to-[#E6DFD5]">
        <svg className="h-24 w-24 text-slate-800 drop-shadow-sm" viewBox="0 0 64 64" fill="none">
          <path d="M14 34v-4a18 18 0 0136 0v4" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="9" y="31" width="9" height="17" rx="4.5" fill="currentColor" />
          <rect x="46" y="31" width="9" height="17" rx="4.5" fill="currentColor" />
          <rect x="12" y="34" width="3" height="11" rx="1.5" fill="#475569" />
          <rect x="49" y="34" width="3" height="11" rx="1.5" fill="#475569" />
        </svg>
      </div>
    );
  }
  if (type === "calculator") {
    return (
      <div className="flex h-36 w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#EEF2F6] to-[#E1E7F0]">
        <svg className="h-24 w-20 drop-shadow-sm" viewBox="0 0 64 76" fill="none">
          <rect x="10" y="6" width="44" height="64" rx="6" fill="#1E293B" />
          <rect x="16" y="12" width="32" height="14" rx="2" fill="#CBD5E1" />
          <path d="M20 20h18" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
          {[32, 41, 50, 59].map((y) =>
            [17, 27, 37].map((x) => (
              <rect key={`${x}-${y}`} x={x} y={y} width="7" height="6" rx="1.5" fill="#64748B" />
            ))
          )}
          <rect x="44" y="50" width="5" height="15" rx="1.5" fill="#2563EB" />
        </svg>
      </div>
    );
  }
  return (
    <div className="flex h-36 w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#EFECE8] to-[#E3DFD9]">
      <svg className="h-24 w-24 drop-shadow-sm" viewBox="0 0 64 64" fill="none">
        <path d="M24 14a8 8 0 0116 0" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="16" y="15" width="32" height="40" rx="9" fill="#0F172A" />
        <rect x="20" y="33" width="24" height="16" rx="4" fill="#1E293B" stroke="#334155" strokeWidth="1.5" />
        <rect x="26" y="21" width="12" height="3.5" rx="1.5" fill="#D97706" />
        <path d="M16 42l-4 4" stroke="#EA580C" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function MiniReturnThumb({ type }) {
  if (type === "book") {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
        </svg>
      </div>
    );
  }
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
      </svg>
    </div>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [needModalOpen, setNeedModalOpen] = useState(false);
  const [needText, setNeedText] = useState("");
  const [needSubmitted, setNeedSubmitted] = useState(false);

  const userName = useMemo(() => {
    try {
      const saved = localStorage.getItem("unishare_user_name");
      if (saved && saved.trim()) return saved.trim().split(" ")[0];
    } catch {
      // Ignore storage access errors
    }
    return "Priya";
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return RECOMMENDED_ITEMS;
    return RECOMMENDED_ITEMS.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.owner.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const handleLogout = () => {
    try {
      localStorage.removeItem("unishare_user_name");
      localStorage.removeItem("unishare_user_email");
    } catch {
      // Ignore storage errors
    }
    navigate("/login");
  };

  const handleNeedSubmit = (e) => {
    e.preventDefault();
    if (!needText.trim()) return;
    setNeedSubmitted(true);
    setTimeout(() => {
      setNeedSubmitted(false);
      setNeedText("");
      setNeedModalOpen(false);
    }, 1400);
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
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveNav(item.id);
                  setMobileMenuOpen(false);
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
                {item.badge && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Need Help Support Card */}
      <div className="mt-6 rounded-2xl bg-gradient-to-br from-[#0F1E42] to-[#162C63] p-4 text-white shadow-md">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-amber-300">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
          </svg>
        </div>
        <p className="mt-3 text-sm font-bold">Need Help?</p>
        <button
          type="button"
          onClick={() => setNeedModalOpen(true)}
          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-blue-200 hover:text-white"
        >
          Contact Support →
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
        {/* Desktop Sidebar */}
        <aside className="hidden w-60 shrink-0 border-r border-slate-100 lg:block">
          {sidebarContent}
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/50"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 w-64 bg-white shadow-xl">{sidebarContent}</div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex flex-1 flex-col bg-[#F8FAFE]">
          {/* Top Search & User Bar */}
          <header className="flex items-center justify-between gap-4 border-b border-slate-100 bg-white px-4 py-3.5 sm:px-7">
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
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search on UniShare..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F7FB] py-2 pr-4 pl-10 text-sm text-slate-800 placeholder-slate-400 focus:border-[#1148A8] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="relative flex items-center gap-3">
              {/* Notification Bell */}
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
                  <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-rose-500" />
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 z-30 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                    <p className="px-2 py-1 text-xs font-bold text-slate-900">Notifications</p>
                    <div className="mt-1 space-y-1.5">
                      {SAMPLE_NOTIFICATIONS.map((n) => (
                        <div key={n.id} className="rounded-xl bg-slate-50 p-2.5">
                          <p className="text-xs font-medium text-slate-800">{n.title}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">{n.time}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* User Avatar */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen((prev) => !prev);
                    setNotificationsOpen(false);
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#1148A8] to-indigo-600 text-xs font-bold text-white ring-2 ring-blue-100"
                  aria-label="User menu"
                >
                  {userName.slice(0, 2).toUpperCase()}
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 z-30 mt-2 w-48 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                    <div className="border-b border-slate-100 px-3 py-2">
                      <p className="text-xs font-bold text-slate-900">{userName}</p>
                      <p className="text-[11px] text-emerald-600">Verified Student</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate("/")}
                      className="mt-1 w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      View Landing Page
                    </button>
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
          </header>

          {/* Main Dashboard Body */}
          <main className="flex-1 p-5 sm:p-7">
            {/* Greeting + Verified Badge */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[26px]">
                  Good Morning, {userName}! <span role="img" aria-label="wave">👋</span>
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Here&apos;s what&apos;s happening on your UniShare account today.
                </p>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700">
                <svg className="h-4 w-4 text-emerald-600" viewBox="0 0 24 24" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z"
                    clipRule="evenodd"
                  />
                </svg>
                Verified Student
              </span>
            </div>

            {/* 4 Stat Cards */}
            <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
              {STATS.map((stat) => (
                <div
                  key={stat.id}
                  className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.iconBg}`}
                  >
                    <StatIcon name={stat.icon} />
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

            {/* Bottom 2-Column Workspace */}
            <div className="mt-7 grid gap-6 lg:grid-cols-12">
              {/* Left: Recommended for You */}
              <div className="lg:col-span-8">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">Recommended for You</h2>
                  <button
                    type="button"
                    onClick={() => setActiveNav("explore")}
                    className="text-xs font-semibold text-[#1148A8] hover:underline"
                  >
                    See all →
                  </button>
                </div>

                <div className="mt-3.5 grid gap-4 sm:grid-cols-3">
                  {filteredItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div>
                        <ProductIllustration type={item.visual} />
                        <h3 className="mt-3 text-sm font-bold text-slate-900">{item.title}</h3>
                        <p className="mt-0.5 text-xs font-bold text-emerald-600">
                          {item.priceLabel}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          <span className="text-amber-400">★</span>{" "}
                          <span className="font-semibold text-slate-700">{item.rating}</span> (
                          {item.reviews})
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="mt-3.5 w-full rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-[#1148A8] transition hover:border-[#1148A8] hover:bg-blue-50"
                      >
                        {item.cta}
                      </button>
                    </div>
                  ))}
                  {filteredItems.length === 0 && (
                    <div className="col-span-3 rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                      No matching items found for &ldquo;{searchQuery}&rdquo;.
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Upcoming Returns + Post a Need Request */}
              <div className="space-y-5 lg:col-span-4">
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">Upcoming Returns</h2>
                    <button
                      type="button"
                      onClick={() => setActiveNav("sharing")}
                      className="text-xs font-semibold text-[#1148A8] hover:underline"
                    >
                      See all →
                    </button>
                  </div>

                  <div className="mt-3.5 divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                    {UPCOMING_RETURNS.map((ret) => (
                      <button
                        key={ret.id}
                        type="button"
                        onClick={() => setActiveNav("sharing")}
                        className="flex w-full items-center justify-between gap-3 p-3.5 text-left transition hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-3">
                          <MiniReturnThumb type={ret.visual} />
                          <div>
                            <p className="text-sm font-bold text-slate-900">{ret.title}</p>
                            <p className="text-xs text-slate-500">{ret.due}</p>
                          </div>
                        </div>
                        <span className="text-sm font-semibold text-slate-400">›</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Post a Need Request AI Card */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2A6B] via-[#153A8A] to-[#1D4ED8] p-5 text-white shadow-md">
                  <div className="relative z-10 max-w-[70%]">
                    <h3 className="text-base font-bold">Post a Need Request</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-blue-100">
                      Looking for something? Describe it in natural language!
                    </p>
                    <button
                      type="button"
                      onClick={() => setNeedModalOpen(true)}
                      className="mt-4 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#0F2A6B] shadow-sm transition hover:bg-blue-50"
                    >
                      Create Request
                    </button>
                  </div>

                  {/* Friendly AI Bot Illustration */}
                  <div className="pointer-events-none absolute right-2 bottom-0 opacity-95">
                    <svg className="h-28 w-24" viewBox="0 0 96 112" fill="none">
                      <line x1="48" y1="8" x2="48" y2="20" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" />
                      <circle cx="48" cy="7" r="4" fill="#60A5FA" />
                      <rect x="24" y="20" width="48" height="36" rx="16" fill="#F8FAFC" />
                      <rect x="31" y="28" width="34" height="20" rx="8" fill="#0F172A" />
                      <circle cx="41" cy="38" r="3.5" fill="#38BDF8" />
                      <circle cx="55" cy="38" r="3.5" fill="#38BDF8" />
                      <path d="M26 64c0-5.5 4.5-10 10-10h24c5.5 0 10 4.5 10 10v34H26V64z" fill="#E2E8F0" />
                      <circle cx="48" cy="74" r="7" fill="#3B82F6" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* Item Action Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-[#1148A8]">{selectedItem.location}</p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">{selectedItem.title}</h3>
                <p className="text-xs text-slate-500">Owner: {selectedItem.owner}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Campus Rate</span>
                <span className="font-bold text-emerald-600">{selectedItem.priceLabel}</span>
              </div>
              <div className="mt-1.5 flex justify-between">
                <span className="text-slate-500">Protection</span>
                <span className="font-semibold text-slate-800">4-Digit PIN + Photo Proof</span>
              </div>
            </div>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="flex-1 rounded-xl bg-[#1148A8] py-2.5 text-xs font-semibold text-white hover:bg-[#0d3c8f]"
              >
                Confirm {selectedItem.cta}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Need Request Modal */}
      {needModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Post a Need Request</h3>
              <button
                type="button"
                onClick={() => setNeedModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Describe what you need in plain English and UniShare will match verified SGT peers.
            </p>

            <form onSubmit={handleNeedSubmit} className="mt-4 space-y-3">
              <textarea
                rows={3}
                value={needText}
                onChange={(e) => setNeedText(e.target.value)}
                required
                placeholder='e.g. "Need a Casio fx-991EX calculator for tomorrow 9 AM exam"'
                className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-800 focus:border-[#1148A8] focus:outline-none"
              />
              {needSubmitted ? (
                <div className="rounded-xl bg-emerald-50 p-2.5 text-center text-xs font-semibold text-emerald-700">
                  ✓ Need Request posted to campus Demand Radar!
                </div>
              ) : (
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#1148A8] py-2.5 text-xs font-semibold text-white hover:bg-[#0d3c8f]"
                >
                  Submit Need Request
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
