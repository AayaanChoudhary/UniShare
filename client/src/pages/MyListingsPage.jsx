import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { resolveMediaUrl } from "../api/axios.js";
import AiListingModal from "../components/AiListingModal.jsx";
import { formatItemPrice } from "../components/ItemCard.jsx";
import Navbar from "../components/Navbar.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function MyListingsPage() {
  const navigate = useNavigate();
  const { isVerifiedStudent } = useAuth();

  const [listings, setListings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const [itemsRes, catRes] = await Promise.all([
        api.get(`/items?mine=true&includeArchived=${showArchived ? "true" : "false"}`),
        api.get("/items/categories"),
      ]);
      setListings(itemsRes.data.items || []);
      setCategories((catRes.data.categories || []).map((c) => c.name));
    } catch {
      setError("Failed to load your listings.");
    } finally {
      setLoading(false);
    }
  }, [showArchived]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const showTempNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2600);
  };

  const handleToggleActive = async (item) => {
    setError("");
    try {
      const nextActive = item.isArchived ? true : !item.isActive;
      const { data } = await api.patch(`/items/${item.id}`, {
        isActive: nextActive,
        isArchived: false,
      });
      setListings((prev) => prev.map((it) => (it.id === item.id ? data.item : it)));
      showTempNotice(item.isArchived ? "Listing restored!" : data.item.isActive ? "Listing activated!" : "Listing paused.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update listing.");
    }
  };

  const handleArchive = async (item) => {
    setError("");
    try {
      await api.delete(`/items/${item.id}`);
      showTempNotice(`Archived "${item.title}".`);
      loadListings();
    } catch (err) {
      setError(err.response?.data?.message || "Cannot archive listing.");
    }
  };

  return (
    <div
      className="min-h-screen bg-[#F8FAFD] text-slate-900"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <Navbar title="My Listings" />

      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6">
        {!isVerifiedStudent && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <span>
              <strong>ID Approval Required:</strong> Your University ID must be approved by an Admin before publishing new items.
            </span>
            <button
              type="button"
              onClick={() => navigate("/profile")}
              className="rounded-xl bg-amber-600 px-3 py-1.5 font-bold text-white"
            >
              Check ID Status
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">My Listings</h1>
            <p className="mt-1 text-sm text-slate-500">
              Snap 1 photo and let UniAi draft your listing, or edit &amp; manage existing campus gear.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="accent-[#2563EB]"
              />
              <span>Show Archived</span>
            </label>

            <button
              type="button"
              disabled={!isVerifiedStudent}
              onClick={() => {
                setEditingItem(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>✦</span>
              <span>+ Add Item with AI</span>
            </button>
          </div>
        </div>

        {notice && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
            {notice}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((k) => (
              <div key={k} className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">No items listed yet</h2>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500 sm:text-sm">
              Upload one photo of your DSLR, calculator, or lab coat and UniAi will auto-fill title, condition, and fair student pricing.
            </p>
            {isVerifiedStudent && (
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setModalOpen(true);
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                ✦ Add Your First Item
              </button>
            )}
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm"
              >
                <div>
                  <div className="relative h-44 w-full bg-[#EEF4FF]">
                    {item.images?.[0] ? (
                      <img
                        src={resolveMediaUrl(item.images[0])}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-3xl text-[#2563EB]">
                        📦
                      </div>
                    )}

                    <span
                      className={`absolute top-3 right-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        item.isArchived
                          ? "bg-rose-600 text-white"
                          : item.isActive
                          ? "bg-emerald-500 text-white"
                          : "bg-slate-700 text-white"
                      }`}
                    >
                      {item.isArchived ? "Archived" : item.isActive ? "Active" : "Paused"}
                    </span>
                  </div>

                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                        {item.category}
                      </span>
                      <span className="text-xs font-bold text-emerald-600">{formatItemPrice(item)}</span>
                    </div>

                    <h3 className="mt-2.5 text-base font-bold text-slate-900">{item.title}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {item.pickupLocation} • {item.condition}
                    </p>
                    <p className="mt-2 line-clamp-2 text-xs text-slate-600">{item.description}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/items/${item.id}`)}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingItem(item);
                      setModalOpen(true);
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(item)}
                    className="flex-1 rounded-xl border border-slate-200 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-50"
                  >
                    {item.isArchived ? "Restore" : item.isActive ? "Pause" : "Activate"}
                  </button>
                  {!item.isArchived && (
                    <button
                      type="button"
                      onClick={() => handleArchive(item)}
                      className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      Archive
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <AiListingModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialItem={editingItem}
        categories={categories}
        onSaved={(saved, wasEdit) => {
          if (wasEdit) {
            setListings((prev) => prev.map((it) => (it.id === saved.id ? saved : it)));
            showTempNotice(`Updated "${saved.title}".`);
          } else {
            setListings((prev) => [saved, ...prev]);
            showTempNotice(`Published "${saved.title}"!`);
          }
        }}
      />
    </div>
  );
}
