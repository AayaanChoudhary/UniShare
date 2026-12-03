import React, { useMemo, useState } from "react";

const INVENTORY_ITEMS = [
  {
    id: 1,
    category: "Electronics & Cameras",
    title: "Canon EOS 1500D DSLR + 18-55mm Lens",
    location: "Block C Hostel",
    priceLabel: "₹250/day",
    subPrice: "₹35/hr • Deposit ₹500",
    dailyRate: 250,
    deposit: 500,
    isFree: false,
    owner: "Rohan Malhotra",
    initials: "RM",
    avatarColor: "bg-indigo-100 text-indigo-700",
    meta: "B.Tech CSE • 3rd Yr",
  },
  {
    id: 2,
    category: "Exam Essentials",
    title: "Casio fx-991EX ClassWiz Calculator",
    location: "Block A Central Library",
    priceLabel: "Free • ₹0",
    subPrice: "0% Fee • Deposit ₹0",
    dailyRate: 0,
    deposit: 0,
    isFree: true,
    owner: "Riya Verma",
    initials: "RV",
    avatarColor: "bg-emerald-100 text-emerald-700",
    meta: "B.Tech CSE • 4th Yr",
  },
  {
    id: 3,
    category: "Lab & Engineering",
    title: "White Lab Coat (Size L) + Mini Drafter",
    location: "Medical Block C",
    priceLabel: "₹40/day",
    subPrice: "₹15/hr • Deposit ₹100",
    dailyRate: 40,
    deposit: 100,
    isFree: false,
    owner: "Kabir Mehta",
    initials: "KM",
    avatarColor: "bg-sky-100 text-sky-700",
    meta: "Faculty of Dental Sciences",
  },
  {
    id: 4,
    category: "Electronics & Cameras",
    title: "Apple MacBook Air M1 (Hackathon Ready)",
    location: "Boys Hostel 2",
    priceLabel: "₹400/day",
    subPrice: "₹75/hr • Deposit ₹1,500",
    dailyRate: 400,
    deposit: 1500,
    isFree: false,
    owner: "Siddharth Jain",
    initials: "SJ",
    avatarColor: "bg-violet-100 text-violet-700",
    meta: "MCA • 2nd Yr",
  },
  {
    id: 5,
    category: "Exam Essentials",
    title: "B.Tech 1st Yr Engineering Mechanics Set",
    location: "Girls Hostel Block B",
    priceLabel: "Free • ₹0",
    subPrice: "Peer Share • Deposit ₹0",
    dailyRate: 0,
    deposit: 0,
    isFree: true,
    owner: "Ananya Singh",
    initials: "AS",
    avatarColor: "bg-teal-100 text-teal-700",
    meta: "B.Tech ECE • 3rd Yr",
  },
  {
    id: 6,
    category: "Lab & Engineering",
    title: "Arduino Uno + Sensor Kit for Minor Project",
    location: "Innovation Lab Gate",
    priceLabel: "₹100/day",
    subPrice: "₹15/hr • Deposit ₹200",
    dailyRate: 100,
    deposit: 200,
    isFree: false,
    owner: "Devansh Yadav",
    initials: "DY",
    avatarColor: "bg-amber-100 text-amber-700",
    meta: "B.Tech Robotics • 3rd Yr",
  },
];

const WORKFLOW_STEPS = {
  borrowers: [
    {
      step: "STEP 01",
      title: "Verify Your SGT Student ID",
      desc: "Sign up with @sgtuniversity.org email OTP, phone OTP, and upload your SGT ID card for quick Admin approval.",
      accent: "bg-blue-50 text-blue-600 border-blue-100",
      icon: "id",
    },
    {
      step: "STEP 02",
      title: "Browse or Use AI Multi-Item Match",
      desc: "Pick Free Borrows (₹0) or low-cost hourly/daily slots (2h to 48h), or let Gemini AI bundle items across campus.",
      accent: "bg-indigo-50 text-indigo-600 border-indigo-100",
      icon: "sparkle",
    },
    {
      step: "STEP 03",
      title: "Photo Proof + 4-Digit PIN Handshake",
      desc: "Snap before-pickup photos at meetup, enter your 4-digit Pickup PIN, and repeat at return for instant deposit release.",
      accent: "bg-emerald-50 text-emerald-600 border-emerald-100",
      icon: "shield",
    },
  ],
  lenders: [
    {
      step: "STEP 01",
      title: "Snap 1 Photo to List in Seconds",
      desc: "Upload one photo of your DSLR, calculator, or lab kit—Gemini AI auto-fills specs, condition baseline, and fair SGT rate.",
      accent: "bg-blue-50 text-blue-600 border-blue-100",
      icon: "sparkle",
    },
    {
      step: "STEP 02",
      title: "Approve Pickup Photos & Share PIN",
      desc: "Meet at a campus hostel or library gate, verify the borrower's pickup photos on-screen, and confirm the 4-digit Pickup PIN.",
      accent: "bg-indigo-50 text-indigo-600 border-indigo-100",
      icon: "id",
    },
    {
      step: "STEP 03",
      title: "AI Return Diff & Instant Payout",
      desc: "Gemini compares return photos against pickup proof before your Return PIN closes the rental—zero false disputes.",
      accent: "bg-emerald-50 text-emerald-600 border-emerald-100",
      icon: "shield",
    },
  ],
};

const DEMAND_RADAR = [
  {
    title: "Scientific Calculators (Mid-Sem Exam Surge)",
    meta: "68 Requests • 27 Unfulfilled",
    progress: 82,
    barColor: "bg-amber-500",
    textColor: "text-amber-600",
  },
  {
    title: "DSLR Cameras & Gimbals (SGT Fest & Media)",
    meta: "54 Requests • 15 Unfulfilled",
    progress: 70,
    barColor: "bg-indigo-600",
    textColor: "text-indigo-600",
  },
  {
    title: "Engineering Drafters & Lab Coats",
    meta: "49 Requests • High Free-Borrow Rate",
    progress: 64,
    barColor: "bg-blue-600",
    textColor: "text-blue-600",
  },
];

function formatINR(amount) {
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

function StepIcon({ type }) {
  if (type === "id") {
    return (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-10.125a1.875 1.875 0 11-3.75 0 1.875 1.875 0 013.75 0zm1.294 6.336a6.721 6.721 0 01-3.17.789 6.721 6.721 0 01-3.168-.789 3.376 3.376 0 016.338 0z" />
      </svg>
    );
  }
  if (type === "sparkle") {
    return (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
      </svg>
    );
  }
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  );
}

export default function LandingPage({ onNavigate }) {
  const [activeCategory, setActiveCategory] = useState("All Gear");
  const [workflowTab, setWorkflowTab] = useState("borrowers");
  const [previewItem, setPreviewItem] = useState(null);
  const [geminiOpen, setGeminiOpen] = useState(false);

  const navigateTo = (path) => {
    if (typeof onNavigate === "function") {
      onNavigate(path);
      return;
    }
    window.location.href = path;
  };

  const filteredInventory = useMemo(() => {
    if (activeCategory === "All Gear") return INVENTORY_ITEMS;
    if (activeCategory === "Free Borrows (₹0)") {
      return INVENTORY_ITEMS.filter((item) => item.isFree);
    }
    return INVENTORY_ITEMS.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 antialiased selection:bg-indigo-100 selection:text-indigo-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-sm font-bold text-white shadow-sm">
              U
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-slate-900">
                  uni<span className="text-indigo-600">Share</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  SGT University Edition
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500">
                Peer-to-Peer Campus Sharing • Gurugram
              </p>
            </div>
          </a>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigateTo("/auth")}
              className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 sm:inline-flex"
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => navigateTo("/auth")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
              </svg>
              Verify Student ID
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-white via-[#F8FAFF] to-[#F4F7FC] py-12 lg:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <span className="h-2 w-2 rounded-full bg-indigo-600" />
              Verified SGT Campus Network • Student-to-Student Only
            </div>

            <h1 className="text-2xl font-extrabold leading-snug tracking-tight text-slate-900 sm:text-3xl lg:text-[34px] lg:leading-[1.3]">
              Why buy a ₹35,000 DSLR, scientific calculator, or lab coat for a 2-day exam or SGT Fest? Rent or borrow for{" "}
              <span className="text-indigo-600">₹0 (Free)</span> from verified SGT peers right in your hostel or department—protected by 4-digit PINs &amp; Gemini AI condition checks.
            </h1>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <a
                href="#live-gear"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
                Explore Campus Gear
              </a>
              <button
                type="button"
                onClick={() => navigateTo("/marketplace")}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50/40"
              >
                <svg className="h-4 w-4 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                List an Item &amp; Earn
              </button>
            </div>

            <div className="mt-8 grid gap-4 border-t border-slate-200 pt-6 sm:grid-cols-3">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-xs font-bold text-emerald-700">
                  %
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">0% Commission</p>
                  <p className="text-xs text-slate-500">On all Free Peer Borrows (₹0)</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">4-Digit PIN + AI Proof</p>
                  <p className="text-xs text-slate-500">Before &amp; after photo verification</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-xs font-bold text-amber-700">
                  ₹
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">₹500–₹4,500 / mo</p>
                  <p className="text-xs text-slate-500">Avg. student passive earnings</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live SGT Campus Inventory */}
      <section id="live-gear" className="border-y border-slate-200/80 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Live SGT Campus Inventory
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
                Trending Gear Around SGT University
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Filter by category or browse Free Borrows (₹0) shared generously by seniors.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                "All Gear",
                "Electronics & Cameras",
                "Lab & Engineering",
                "Exam Essentials",
                "Free Borrows (₹0)",
              ].map((category) => {
                const active = activeCategory === category;
                const isFreeTab = category === "Free Borrows (₹0)";
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setActiveCategory(category)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-slate-900 text-white"
                        : isFreeTab
                        ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredInventory.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
                      {item.category}
                    </span>
                    <div className="text-right">
                      <span
                        className={`inline-block rounded-lg px-2.5 py-1 text-xs font-bold ${
                          item.isFree
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-900 text-white"
                        }`}
                      >
                        {item.priceLabel}
                      </span>
                      <p className="mt-1 text-[11px] text-slate-500">{item.subPrice}</p>
                    </div>
                  </div>

                  <h3 className="mt-3.5 text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                    </svg>
                    {item.location}
                  </p>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${item.avatarColor}`}
                      >
                        {item.initials}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900">{item.owner}</p>
                        <p className="text-[11px] text-slate-500">{item.meta}</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      Verified
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    Quick Preview &amp; Cost Breakdown
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How uniShare Works */}
      <section id="how-it-works" className="py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="inline-block rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
              Seamless Campus Workflow
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
              How uniShare Works in 3 Simple Steps
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Designed for fast, between-lectures handovers right inside SGT University campus.
            </p>

            <div className="mt-6 inline-flex rounded-xl border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setWorkflowTab("borrowers")}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  workflowTab === "borrowers"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                For Borrowers
              </button>
              <button
                type="button"
                onClick={() => setWorkflowTab("lenders")}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  workflowTab === "lenders"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                For Lenders
              </button>
            </div>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {WORKFLOW_STEPS[workflowTab].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border ${item.accent}`}
                  >
                    <StepIcon type={item.icon} />
                  </span>
                  <span className="text-xs font-bold tracking-wider text-slate-400">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5-Layer Trust, Safety & Zero-Dispute Architecture */}
      <section id="trust-safety" className="bg-[#0B1120] py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              Built for High-Trust Student Communities
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              5-Layer Trust, Safety &amp; Zero-Dispute Architecture
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
              Every transaction on uniShare is protected by closed-campus verification, cryptographic PIN handshakes, and Gemini AI visual condition proof.
            </p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-[#121B2E] p-6">
              <span className="text-xs font-bold tracking-wider text-emerald-400 uppercase">
                Layer 01
              </span>
              <h3 className="mt-2 text-lg font-bold">
                SGT Email + OTP + Admin ID Approval
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Students register with their official @sgtuniversity.org email, phone OTP, hostel/residential address, and physical University ID card verified by a Platform Admin. Student-to-student only.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#121B2E] p-6">
              <span className="text-xs font-bold tracking-wider text-sky-400 uppercase">
                Layer 02
              </span>
              <h3 className="mt-2 text-lg font-bold">
                Two-Way Pickup &amp; Return Photo Proof
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Before a rental activates, the borrower uploads before-pickup photos (360° condition proof) and the lender approves it on-screen. Repeated at return to eliminate false damage claims.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#121B2E] p-6">
              <span className="text-xs font-bold tracking-wider text-violet-400 uppercase">
                Layer 03
              </span>
              <h3 className="mt-2 text-lg font-bold">
                Gemini AI Before/After Visual Diff
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Google Gemini Vision automatically compares pickup and return photos to detect any new scratches, dents, or missing accessories and generates an objective condition report.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#121B2E] p-6">
              <span className="text-xs font-bold tracking-wider text-amber-400 uppercase">
                Layer 04
              </span>
              <h3 className="mt-2 text-lg font-bold">
                4-Digit Handshake PINs &amp; Smart Alerts
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Rentals start and end only when both peers exchange unique 4-digit Pickup and Return PINs—backed by automated 2h &amp; 30m return reminders and a 15-minute grace period.
              </p>
            </div>

            <div className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-800 bg-[#121B2E] p-6 sm:flex-row sm:items-center lg:col-span-2">
              <div>
                <span className="text-xs font-bold tracking-wider text-rose-400 uppercase">
                  Layer 05 • Binding Accountability
                </span>
                <h3 className="mt-2 text-lg font-bold">
                  Binding Student Damage Liability &amp; Deposit Policy
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Every borrower accepts a binding agreement: if an item is damaged or lost during their rental window, they must repair it, purchase an identical replacement, or pay its full replacement value—supported by optional refundable security deposits and Admin escalation.
                </p>
              </div>
              <div className="shrink-0 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-6 py-5 text-center">
                <p className="text-3xl font-extrabold text-emerald-400">100%</p>
                <p className="mt-1 text-xs font-semibold text-emerald-200">
                  Verified Campus Traceability
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Demand Radar + Campus Rollout Vision */}
      <section className="py-16">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-rose-600 uppercase">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  Live Campus Demand Radar
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                  86.4% Match Rate
                </span>
              </div>

              <h3 className="mt-3 text-xl font-extrabold text-slate-900">
                What SGT Students Are Requesting Right Now
              </h3>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                Own any of these items? List them today to fulfill open campus demand.
              </p>

              <div className="mt-6 space-y-4">
                {DEMAND_RADAR.map((row) => (
                  <div key={row.title}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                      <span className="text-slate-800">{row.title}</span>
                      <span className={row.textColor}>{row.meta}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${row.barColor}`}
                        style={{ width: `${row.progress}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
              <span className="text-slate-500">Updated hourly from SGT Need Requests</span>
              <button
                type="button"
                onClick={() => navigateTo("/needs")}
                className="font-bold text-indigo-600 hover:text-indigo-700"
              >
                Fulfill Open Request →
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 p-6 text-white shadow-sm lg:col-span-6">
            <span className="inline-block rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-[11px] font-bold text-indigo-300">
              Campus Rollout Vision
            </span>
            <h3 className="mt-3 text-xl font-extrabold">
              Hyper-Local Trust First, Multi-Campus Next
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
              By starting inside one closed university community, we solve the #1 peer-to-peer rental problem: trust.
            </p>

            <div className="mt-5 space-y-3.5">
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold tracking-wider text-emerald-300 uppercase">
                    Phase 1 • Live Launch
                  </span>
                  <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                    ACTIVE
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-white">SGT University, Gurugram</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Closed @sgtuniversity.org verification, hostel/block pickup zones, and student-to-student sharing.
                </p>
              </div>

              <div className="rounded-xl border border-slate-700 bg-slate-800/70 p-4">
                <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  Phase 2 • Neighboring Expansion
                </span>
                <p className="mt-1.5 text-sm font-bold text-white">NCR Multi-University Cluster</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Multi-tenant campus architecture ready to onboard neighboring universities with isolated campus trust pools.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl rounded-3xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-blue-600 px-6 py-12 text-center text-white shadow-xl sm:px-12">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-300" />
            Join 1,420+ Verified SGT Peers
          </span>
          <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">
            Ready to Borrow Smarter or Monetize Your Idle Gear?
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-indigo-100 sm:text-base">
            Verify your SGT University ID in 60 seconds. Start borrowing for ₹0 or turn your camera, calculator, or laptop into passive campus income.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => navigateTo("/auth")}
              className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
            >
              Verify SGT Student ID Now
            </button>
            <button
              type="button"
              onClick={() => navigateTo("/marketplace")}
              className="rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/20"
            >
              Browse Live Listings
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0B1120] py-8 text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
              U
            </div>
            <div>
              <p className="text-sm font-bold text-white">uniShare</p>
              <p className="text-xs text-slate-400">
                Verified Student-to-Student Sharing • SGT University, Gurugram
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-400">
            <a href="#trust-safety" className="hover:text-white">
              Damage Liability Policy
            </a>
            <a href="#trust-safety" className="hover:text-white">
              PIN Handshake Protocol
            </a>
            <span>© 2026 uniShare Campus Network</span>
          </div>
        </div>
      </footer>

      {/* Quick Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
                  {previewItem.category}
                </span>
                <h3 className="mt-2 text-lg font-extrabold text-slate-900">{previewItem.title}</h3>
                <p className="text-xs text-slate-500">
                  Pickup: {previewItem.location} • Owner: {previewItem.owner}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close preview"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Rental Rate (24 hrs)</span>
                <span className="font-bold text-slate-900">
                  {previewItem.isFree ? "₹0 (Free Borrow)" : formatINR(previewItem.dailyRate)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Refundable Deposit</span>
                <span className="font-bold text-slate-900">{formatINR(previewItem.deposit)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2">
                <span className="font-semibold text-slate-800">Protected By</span>
                <span className="font-semibold text-emerald-700">4-Digit PIN + Gemini AI</span>
              </div>
            </div>

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => navigateTo("/marketplace")}
                className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Request on uniShare
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Ask Gemini Button */}
      <div className="fixed right-5 bottom-5 z-40 flex flex-col items-end gap-2">
        {geminiOpen && (
          <div className="w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-900">✨ uniShare Gemini Assistant</p>
              <button
                type="button"
                onClick={() => setGeminiOpen(false)}
                className="text-xs text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Looking for multiple items for an exam or SGT Fest? Try our AI Multi-Item Matcher to bundle verified campus listings within your budget.
            </p>
            <button
              type="button"
              onClick={() => {
                setGeminiOpen(false);
                navigateTo("/needs");
              }}
              className="mt-3 w-full rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Open AI Need Matcher →
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setGeminiOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2.5 text-xs font-bold text-white shadow-lg transition hover:bg-slate-800"
        >
          <span className="text-amber-300">✦</span>
          Ask Gemini
        </button>
      </div>
    </div>
  );
}
