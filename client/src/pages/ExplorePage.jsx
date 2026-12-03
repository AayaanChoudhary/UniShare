
import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAllCatalogItems } from "../data/catalogItems.js";
import { getCart } from "../utils/store.js";

const FILTER_TABS = [
  "All Items",
  "Electronics",
  "Exam Essentials",
  "Lab & Engineering",
  "Campus Utility",
];

// Images added inside client/public
const ITEM_IMAGES = {
  "1": "/SONYHeadphones.png",
  "2": "/Calculator2.png",
  "3": "/backpack.png",
  "4": "/DSLRcamera.png",
  "5": "/LABcoat.png",
  "6": "/engineeringKit.png",
  "7": "/arduinoKit.png",
};

function ItemVisual({ item }) {
  const imageUrl = item.imageUrl || ITEM_IMAGES[String(item.id)];

  if (imageUrl) {
    return (
      <div className="h-40 w-full overflow-hidden rounded-xl bg-slate-100">
        <img
          src={imageUrl}
          alt={item.title}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="flex h-40 w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#EEF4FF] to-[#E2ECFF] text-[#2563EB]">

      {item.visual === "headphones" && (
        <svg
          className="h-14 w-14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 18v-6a9 9 0 0118 0v6"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3v5zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3v5z"
          />
        </svg>
      )}

      {item.visual === "calculator" && (
        <svg
          className="h-14 w-14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        >
          <rect x="5" y="2" width="14" height="20" rx="2" />
          <path d="M8 6h8v3H8z" />
          <path
            d="M8 13h2m2 0h2m2 0h0M8 16h2m2 0h2m2 0h0M8 19h2m2 0h4"
            strokeLinecap="round"
          />
        </svg>
      )}

      {item.visual === "camera" && (
        <svg
          className="h-14 w-14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z"
          />
        </svg>
      )}

      {item.visual === "book" && (
        <svg
          className="h-14 w-14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
          />
        </svg>
      )}

      {item.visual === "lab" && (
        <svg
          className="h-14 w-14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23-.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5"
          />
        </svg>
      )}

      {(item.visual === "backpack" ||
        item.visual === "custom" ||
        !item.visual) && (
        <svg
          className="h-14 w-14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 6V5a3 3 0 016 0v1"
          />
          <rect x="5" y="6" width="14" height="15" rx="3" />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 13h8v5H8z"
          />
        </svg>
      )}
    </div>
  );
}

export default function ExplorePage() {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Items");

  const allItems = useMemo(() => getAllCatalogItems(), []);
  const cartCount = getCart().length;

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return allItems.filter((item) => {
      const matchesCategory =
        activeCategory === "All Items"
          ? true
          : item.category === activeCategory;

      if (!matchesCategory) return false;
      if (!q) return true;

      return (
        item.title.toLowerCase().includes(q) ||
        (item.fullTitle && item.fullTitle.toLowerCase().includes(q)) ||
        item.owner.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [allItems, activeCategory, searchQuery]);

  return (
    <div
      className="min-h-screen bg-[#F8FAFD] text-slate-900"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">

          <button
            type="button"
            onClick={() => navigate("/home")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-slate-900"
          >
            <span>←</span>
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/home")}
            className="text-base font-extrabold tracking-tight text-[#2563EB]"
          >
            UniShare
          </button>

          <div className="flex items-center gap-2.5">

            {cartCount > 0 && (
              <button
                type="button"
                onClick={() => navigate("/cart")}
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#2563EB] hover:bg-blue-100"
              >
                Cart ({cartCount})
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate("/orders")}
              className="hidden text-sm font-medium text-slate-600 transition hover:text-[#2563EB] sm:inline-flex"
            >
              Order status
            </button>

            <button
              type="button"
              onClick={() => navigate("/my-listings")}
              className="rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              + Add Item
            </button>

          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">

        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Explore Campus Gear
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Browse all {allItems.length} verified items listed by SGT University peers.
            </p>
          </div>

          {/* Search Bar */}
          <div className="relative w-full md:w-80">

            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                />
              </svg>
            </span>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items, owners, or hostels..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-800 placeholder-slate-400 focus:border-[#2563EB] focus:outline-none"
            />

          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-5 flex flex-wrap gap-2">

          {FILTER_TABS.map((category) => {
            const active = activeCategory === category;

            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#2563EB] text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {category}
              </button>
            );
          })}

        </div>

        {/* Items Grid */}
        {filteredItems.length === 0 ? (

          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No items matched your search or filter.
          </div>

        ) : (

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

            {filteredItems.map((item) => (

              <div
                key={item.id}
                onClick={() => navigate(`/items/${item.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/items/${item.id}`);
                  }
                }}
                className="flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#2563EB]/40 hover:shadow-md"
              >

                <div>
                  <ItemVisual item={item} />

                  <div className="mt-3.5 flex items-center justify-between gap-2">

                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                      {item.category}
                    </span>

                    <span className="text-xs font-extrabold text-slate-900">
                      {item.priceLabel}
                    </span>

                  </div>

                  <h2 className="mt-2 text-base font-bold text-slate-900">
                    {item.fullTitle || item.title}
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    {item.location} • {item.condition}
                  </p>
                </div>

                <div className="mt-4">

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">

                    <div className="flex items-center gap-2">

                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-bold text-white">
                        {item.ownerInitials}
                      </span>

                      <span className="font-semibold text-slate-700">
                        {item.owner}
                      </span>

                    </div>

                    <span className="font-semibold text-amber-500">
                      ★ {item.rating}
                    </span>

                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/items/${item.id}`);
                    }}
                    className="mt-3 w-full rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-[#2563EB] transition hover:border-[#2563EB] hover:bg-blue-50"
                  >
                    {item.cta || "View & Rent"}
                  </button>

                </div>
              </div>

            ))}

          </div>

        )}

      </main>
    </div>
  );
}
