import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";
import ItemCard from "../components/ItemCard.jsx";
import Navbar from "../components/Navbar.jsx";

export default function ExplorePage() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [aiReasons, setAiReasons] = useState({});
  const [aiIntent, setAiIntent] = useState("");
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [aiSmartMode, setAiSmartMode] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All Items");
  const [conditionFilter, setConditionFilter] = useState("All");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    api
      .get("/items/categories")
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setAiReasons({});
    setAiIntent("");
    try {
      if (aiSmartMode && searchQuery.trim().length >= 3) {
        const { data } = await api.post("/ai/smart-search", {
          query: searchQuery.trim(),
          category: activeCategory,
        });
        const ranked = (data.results || []).map((r) => r.item);
        const reasonsMap = {};
        for (const r of data.results || []) {
          if (r.item?.id && r.reason) reasonsMap[r.item.id] = r.reason;
        }
        setItems(ranked);
        setAiReasons(reasonsMap);
        setAiIntent(data.interpretedIntent || "");
      } else {
        const params = new URLSearchParams();
        if (searchQuery.trim()) params.set("search", searchQuery.trim());
        if (activeCategory !== "All Items") params.set("category", activeCategory);
        if (conditionFilter !== "All") params.set("condition", conditionFilter);
        if (maxPrice !== "") params.set("maxPrice", maxPrice);
        if (sortBy) params.set("sort", sortBy);

        const { data } = await api.get(`/items?${params.toString()}`);
        setItems(data.items || []);
      }
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [aiSmartMode, searchQuery, activeCategory, conditionFilter, maxPrice, sortBy]);

  useEffect(() => {
    const timer = setTimeout(fetchItems, 220);
    return () => clearTimeout(timer);
  }, [fetchItems]);

  const filterTabs = ["All Items", ...categories.map((c) => c.name)];

  return (
    <div
      className="min-h-screen bg-[#F8FAFD] text-slate-900"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <Navbar
        title="Explore Campus Gear"
        rightActions={
          <button
            type="button"
            onClick={() => navigate("/my-listings")}
            className="rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            + Add Item
          </button>
        }
      />

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Explore Campus Gear
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Browse verified gear listed by SGT University peers or use UniAi Smart Search by occasion.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row md:items-center">
            <div className="relative w-full md:w-80">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  aiSmartMode
                    ? 'Try "stuff for overnight hackathon"...'
                    : "Search items, owners, or hostels..."
                }
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-800 placeholder-slate-400 focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setAiSmartMode((p) => !p)}
              className={`shrink-0 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                aiSmartMode
                  ? "bg-slate-900 text-white shadow-sm"
                  : "border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
              }`}
            >
              {aiSmartMode ? "✦ AI Smart Search ON" : "✦ Try AI Smart Search"}
            </button>
          </div>
        </div>

        {aiIntent && (
          <div className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs font-medium text-indigo-900">
            ✦ <span className="font-bold">UniAi interpreted intent:</span> {aiIntent}
          </div>
        )}

        {/* Category Filter Pills */}
        <div className="mt-5 flex flex-wrap gap-2">
          {filterTabs.map((category) => {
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

        {/* Secondary Filters Row */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-3 text-xs sm:flex sm:flex-wrap sm:items-center sm:gap-3">
          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-700 sm:w-auto sm:py-1.5"
          >
            <option value="All">Any Condition</option>
            <option value="Mint">Mint</option>
            <option value="Like new">Like new</option>
            <option value="Good">Good</option>
            <option value="Fair">Fair</option>
          </select>

          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max ₹/day"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-700 sm:w-28 sm:py-1.5"
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-700 sm:ml-auto sm:w-auto sm:py-1.5"
          >
            <option value="newest">Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated Owner</option>
          </select>
        </div>

        {/* Items Grid */}
        {loading ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            <p>No active listings matched your search or filter.</p>
            <button
              type="button"
              onClick={() => navigate("/needs")}
              className="mt-3 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white"
            >
              Post an AI Need Request Instead →
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                matchReason={aiReasons[item.id] || null}
                onClick={() => navigate(`/items/${item.id}`)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
