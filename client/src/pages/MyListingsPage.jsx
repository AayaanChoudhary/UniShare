import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  addMyListing,
  deleteMyListing,
  getCart,
  getMyListings,
  toggleListingAvailability,
} from "../utils/store.js";

const CATEGORIES = [
  "Electronics",
  "Exam Essentials",
  "Lab & Engineering",
  "Campus Utility",
  "Books & Notes",
];

const CONDITIONS = ["Like new", "Mint", "Good", "Fair"];

const INITIAL_FORM = {
  title: "",
  category: "Electronics",
  condition: "Like new",
  location: "",
  description: "",
  isFree: false,
  dailyRate: "50",
  deposit: "200",
  maxDays: "2",
  imageUrl: "",
  imageName: "",
};

export default function MyListingsPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [listings, setListings] = useState(() => getMyListings());
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [photoError, setPhotoError] = useState("");
  const cartCount = getCart().length;

  const handleOpenAddModal = () => {
    setForm(INITIAL_FORM);
    setPhotoError("");
    setShowAddModal(true);
  };

  const handlePickPhotoClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setPhotoError("Please select a valid image file (JPG, PNG, WebP).");
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setPhotoError("Image size should be under 4 MB.");
      return;
    }

    setPhotoError("");
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        imageUrl: typeof reader.result === "string" ? reader.result : "",
        imageName: file.name,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.location.trim()) return;

    const updated = addMyListing(form);
    setListings(updated);
    setShowAddModal(false);
    setForm(INITIAL_FORM);
  };

  const handleToggle = (id) => {
    setListings(toggleListingAvailability(id));
  };

  const handleDelete = (id) => {
    setListings(deleteMyListing(id));
  };

  return (
    <div
      className="min-h-screen bg-[#F8FAFD] text-slate-900"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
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

          <div className="flex items-center gap-3">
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
              className="text-sm font-medium text-slate-600 transition hover:text-[#2563EB]"
            >
              Order status
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              My Listings
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Add your own campus gear so verified SGT peers can rent or borrow from you.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8]"
          >
            <span className="text-base leading-none">+</span>
            Add Items
          </button>
        </div>

        {/* Listings Grid or Empty State */}
        {listings.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#2563EB]">
              <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
              </svg>
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">No items listed yet</h2>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500 sm:text-sm">
              Have a DSLR, calculator, lab coat, or textbook sitting idle? List it in under a minute and start earning or helping peers.
            </p>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              + Add Your First Item
            </button>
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
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#2563EB]">
                        <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                        </svg>
                      </div>
                    )}

                    <span
                      className={`absolute top-3 right-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        item.isAvailable
                          ? "bg-emerald-500 text-white"
                          : "bg-slate-700 text-white"
                      }`}
                    >
                      {item.isAvailable ? "Active" : "Paused"}
                    </span>
                  </div>

                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                        {item.category}
                      </span>
                      <span className="text-xs font-bold text-emerald-600">
                        {item.priceLabel}
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-base font-bold text-slate-900">{item.title}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {item.location} • {item.condition}
                    </p>
                    {item.description && (
                      <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                        {item.description}
                      </p>
                    )}
                    <p className="mt-2 text-[11px] text-slate-400">
                      Deposit: ₹{item.deposit} • Max {item.maxDays} days
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t border-slate-100 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/items/${item.id}`)}
                    className="flex-1 rounded-xl border border-slate-200 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggle(item.id)}
                    className="flex-1 rounded-xl border border-slate-200 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-50"
                  >
                    {item.isAvailable ? "Pause" : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Add Item Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Add New Item</h2>
                <p className="text-xs text-slate-500">
                  Upload a photo and set your campus rental details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="max-h-[70vh] space-y-4 overflow-y-auto px-6 py-5 text-xs">
                {/* Hidden Native File Picker (Laptop & Mobile) */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {/* Add Picture Section */}
                <div>
                  <label className="block font-bold text-slate-700">Item Photo</label>
                  {form.imageUrl ? (
                    <div className="mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                      <img
                        src={form.imageUrl}
                        alt="Selected item preview"
                        className="h-44 w-full object-cover"
                      />
                      <div className="flex items-center justify-between px-3.5 py-2.5">
                        <span className="truncate text-xs font-medium text-slate-600">
                          {form.imageName}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handlePickPhotoClick}
                            className="font-semibold text-[#2563EB] hover:underline"
                          >
                            Change photo
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({ ...prev, imageUrl: "", imageName: "" }))
                            }
                            className="font-semibold text-rose-600 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
                        </svg>
                      </div>
                      <p className="mt-2 text-xs font-medium text-slate-600">
                        Choose a clear photo from your laptop or mobile
                      </p>
                      <button
                        type="button"
                        onClick={handlePickPhotoClick}
                        className="mt-3 rounded-xl border border-[#2563EB] bg-white px-4 py-2 text-xs font-semibold text-[#2563EB] transition hover:bg-blue-50"
                      >
                        Add Picture
                      </button>
                    </div>
                  )}
                  {photoError && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">{photoError}</p>
                  )}
                </div>

                {/* Product Details */}
                <div>
                  <label className="block font-bold text-slate-700">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Sony WH-1000XM4 Headphones"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700">Category</label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700">Condition</label>
                    <select
                      value={form.condition}
                      onChange={(e) => setForm((p) => ({ ...p, condition: e.target.value }))}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none"
                    >
                      {CONDITIONS.map((cond) => (
                        <option key={cond} value={cond}>
                          {cond}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700">Pickup Location *</label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                    placeholder="e.g. Block C Hostel, ground floor"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700">Description</label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Included accessories, battery condition, or return instructions..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                {/* Pricing & Rules */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">Pricing &amp; Deposit</span>
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-emerald-700">
                      <input
                        type="checkbox"
                        checked={form.isFree}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            isFree: e.target.checked,
                            dailyRate: e.target.checked ? "0" : p.dailyRate || "50",
                          }))
                        }
                        className="h-4 w-4 rounded accent-emerald-600"
                      />
                      Share for Free (₹0)
                    </label>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600">
                        Price (₹ / day)
                      </label>
                      <input
                        type="number"
                        min={0}
                        disabled={form.isFree}
                        value={form.isFree ? "0" : form.dailyRate}
                        onChange={(e) => setForm((p) => ({ ...p, dailyRate: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600">
                        Deposit (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.deposit}
                        onChange={(e) => setForm((p) => ({ ...p, deposit: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600">
                        Max Days
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={14}
                        value={form.maxDays}
                        onChange={(e) => setForm((p) => ({ ...p, maxDays: e.target.value }))}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 border-t border-slate-100 px-6 py-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-[#2563EB] py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#1D4ED8]"
                >
                  Publish Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
