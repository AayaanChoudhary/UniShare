import React, { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getCatalogItemById } from "../data/catalogItems.js";
import { addBorrowOrder, addToCart, getCart } from "../utils/store.js";

function ItemHeroGraphic({ type }) {
  if (type === "headphones") {
    return (
      <svg className="h-16 w-16 text-[#2563EB]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 18v-6a9 9 0 0118 0v6" />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3v5zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3v5z"
        />
      </svg>
    );
  }
  if (type === "calculator") {
    return (
      <svg className="h-16 w-16 text-[#2563EB]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
        <rect x="5" y="2" width="14" height="20" rx="2" />
        <path d="M8 6h8v3H8z" />
        <path d="M8 13h2m2 0h2m2 0h0M8 16h2m2 0h2m2 0h0M8 19h2m2 0h4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg className="h-16 w-16 text-[#2563EB]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 6V5a3 3 0 016 0v1" />
      <rect x="5" y="6" width="14" height="15" rx="3" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 13h8v5H8z" />
    </svg>
  );
}

function formatDateTimeDisplay(isoLocal) {
  const parsed = new Date(isoLocal);
  if (Number.isNaN(parsed.getTime())) return "04 Dec 2026, 10:00 AM";
  const datePart = parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timePart = parsed.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return `${datePart}, ${timePart}`;
}

function formatReturnBy(isoLocal, days) {
  const parsed = new Date(isoLocal);
  if (Number.isNaN(parsed.getTime())) return "05 Dec, 10:00 AM";
  const ret = new Date(parsed.getTime() + days * 24 * 60 * 60 * 1000);
  const datePart = ret.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
  });
  const timePart = ret.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return `${datePart}, ${timePart}`;
}

export default function ItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const item = useMemo(() => getCatalogItemById(id), [id]);

  const [pickupDateTime, setPickupDateTime] = useState("2026-12-04T10:00");
  const [durationDays, setDurationDays] = useState(1);
  const [agreed, setAgreed] = useState(true);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [addedToCartMsg, setAddedToCartMsg] = useState(false);
  const [cartCount, setCartCount] = useState(() => getCart().length);

  const rentalCost = item.dailyRate * durationDays;
  const totalCost = rentalCost + item.deposit;

  const handleAddToCart = () => {
    if (!agreed) return;
    const updated = addToCart({ item, pickupDateTime, durationDays });
    setCartCount(updated.length);
    setAddedToCartMsg(true);
    setTimeout(() => setAddedToCartMsg(false), 2000);
  };

  const handleBookNow = (e) => {
    e.preventDefault();
    if (!agreed) return;
    addBorrowOrder({ item, pickupDateTime, durationDays });
    setBookingConfirmed(true);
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
            <span>Back</span>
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
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#2563EB] transition hover:bg-blue-100"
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
      <main className="mx-auto grid max-w-5xl gap-6 px-4 py-7 sm:px-6 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-4 lg:col-span-7">
          {/* Item Graphic Card */}
          <div className="flex h-56 items-center justify-center overflow-hidden rounded-2xl bg-[#EEF4FF]">
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt={item.fullTitle}
                className="h-full w-full object-cover"
              />
            ) : (
              <ItemHeroGraphic type={item.visual} />
            )}
          </div>

          {/* Item Details Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                {item.category}
              </span>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                {item.condition}
              </span>
            </div>

            <h1 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {item.fullTitle}
            </h1>

            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <svg className="h-3.5 w-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
              </svg>
              {item.location}
            </p>

            <p className="mt-3.5 text-sm leading-relaxed text-slate-600">{item.description}</p>

            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-[11px] font-medium text-slate-500">Price</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">{item.priceLabel}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-[11px] font-medium text-slate-500">Deposit</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">₹{item.deposit}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-[11px] font-medium text-slate-500">Max rental</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">{item.maxHours} hrs</p>
              </div>
            </div>
          </div>

          {/* Owner Info Card */}
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-sm font-bold text-white">
                {item.ownerInitials}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">{item.owner}</p>
                <p className="text-xs text-slate-500">{item.ownerMeta}</p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-sm font-bold text-amber-500">☆ {item.rating}</p>
              <p className="text-xs text-slate-500">
                {item.rentalsCount} rentals, {item.onTimePercent}% on time
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Booking Panel */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleBookNow}
            className="sticky top-20 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm"
          >
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-extrabold text-[#2563EB]">
                {item.isFree ? "Free" : `₹${item.dailyRate}`}
              </span>
              <span className="text-sm font-medium text-slate-500">
                {item.isFree ? "/ borrow" : "/ day"}
              </span>
            </div>

            {/* Pickup Date & Time */}
            <div className="mt-5">
              <label className="block text-xs font-medium text-slate-600">
                Pickup date and time
              </label>
              <div className="relative mt-1.5">
                <input
                  type="datetime-local"
                  value={pickupDateTime}
                  onChange={(e) => {
                    setPickupDateTime(e.target.value);
                    setBookingConfirmed(false);
                  }}
                  aria-label="Pickup date and time"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Selected: {formatDateTimeDisplay(pickupDateTime)}
              </p>
            </div>

            {/* Duration Stepper */}
            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-600">
                Duration (days)
              </label>
              <div className="mt-1.5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setDurationDays((d) => Math.max(1, d - 1));
                    setBookingConfirmed(false);
                  }}
                  disabled={durationDays <= 1}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-base font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  −
                </button>
                <span className="w-6 text-center text-sm font-bold text-slate-900">
                  {durationDays}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDurationDays((d) => Math.min(item.maxDays, d + 1));
                    setBookingConfirmed(false);
                  }}
                  disabled={durationDays >= item.maxDays}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-base font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  +
                </button>
                <span className="text-xs text-slate-400">max {item.maxDays}</span>
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-500">
              Return by{" "}
              <span className="font-bold text-slate-800">
                {formatReturnBy(pickupDateTime, durationDays)}
              </span>
            </p>

            {/* Cost Summary */}
            <div className="mt-3.5 space-y-2 rounded-xl bg-slate-50 p-4 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span>
                  Rental ({durationDays} {durationDays === 1 ? "day" : "days"})
                </span>
                <span className="font-semibold text-slate-800">₹{rentalCost}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Refundable deposit</span>
                <span className="font-semibold text-slate-800">₹{item.deposit}</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-sm">
                <span className="font-bold text-slate-900">Total</span>
                <span className="font-extrabold text-[#2563EB]">₹{totalCost}</span>
              </div>
            </div>

            {/* Condition Agreement */}
            <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-xs text-slate-600 select-none">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#2563EB]"
              />
              <span>I&apos;ll return it on time and in the same condition.</span>
            </label>

            {bookingConfirmed ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-center">
                <p className="text-xs font-bold text-emerald-800">
                  ✓ Booking request sent to {item.owner}!
                </p>
                <p className="mt-1 text-[11px] text-emerald-700">
                  Pickup at {item.location}. You&apos;ll receive your 4-digit PIN once approved.
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/orders")}
                  className="mt-2.5 w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  View Order Status
                </button>
              </div>
            ) : (
              <>
                {addedToCartMsg && (
                  <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-center text-xs font-semibold text-[#2563EB]">
                    ✓ Added to cart
                  </div>
                )}
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={!agreed}
                    className="w-full rounded-xl border border-[#2563EB] bg-white py-3 text-sm font-semibold text-[#2563EB] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Add to cart
                  </button>
                  <button
                    type="submit"
                    disabled={!agreed}
                    className="w-full rounded-xl bg-[#2563EB] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Book now
                  </button>
                </div>
                <p className="mt-2.5 text-center text-[11px] text-slate-400">
                  Nothing is charged until the owner approves.
                </p>
              </>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
