import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api, { resolveMediaUrl } from "../api/axios.js";
import Navbar from "../components/Navbar.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import {
  addToCart,
  ALLOWED_DURATIONS_HOURS,
  computeBookingPrice,
  getCart,
} from "../utils/store.js";

function toLocalDateTimeInput(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export default function ItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isVerifiedStudent } = useAuth();

  const [item, setItem] = useState(null);
  const [ownerReviews, setOwnerReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [startTime, setStartTime] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 30 * 60 * 1000))
  );
  const [durationHours, setDurationHours] = useState(24);
  const [agreed, setAgreed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [bookingConfirmed, setBookingConfirmed] = useState(null);
  const [cartMsg, setCartMsg] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/items/${id}`)
      .then((res) => {
        if (!active) return;
        setItem(res.data.item);
        setOwnerReviews(res.data.ownerReviews || []);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Item not found.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const pricing = useMemo(() => {
    if (!item) return { rentalAmount: 0, commissionAmount: 0, totalAmount: 0, depositAmount: 0 };
    return computeBookingPrice(item, durationHours);
  }, [item, durationHours]);

  const isOwnItem = item?.ownerId === user?.id;

  const returnByDisplay = useMemo(() => {
    const start = new Date(startTime);
    if (Number.isNaN(start.getTime())) return "—";
    const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);
    return end.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }, [startTime, durationHours]);

  const hasOverlap = useMemo(() => {
    if (!item?.bookings?.length) return false;
    const s = new Date(startTime);
    if (Number.isNaN(s.getTime())) return false;
    const e = new Date(s.getTime() + durationHours * 60 * 60 * 1000);
    return item.bookings.some((b) => s < new Date(b.endTime) && new Date(b.startTime) < e);
  }, [item, startTime, durationHours]);

  const handleAddToCart = () => {
    if (!item || !agreed || isOwnItem) return;
    addToCart({ item, startTime: new Date(startTime).toISOString(), durationHours });
    setCartMsg(`✓ Added to cart (${getCart().length} item(s))`);
    setTimeout(() => setCartMsg(""), 2500);
  };

  const handleBookNow = async (e) => {
    e.preventDefault();
    if (!item || !agreed || isOwnItem) return;
    setError("");
    setSubmitting(true);
    try {
      const { data } = await api.post("/bookings", {
        itemId: item.id,
        startTime: new Date(startTime).toISOString(),
        durationHours,
      });
      setBookingConfirmed(data.booking);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create booking request.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFD]">
        <Navbar />
        <div className="mx-auto max-w-5xl p-8">
          <div className="h-80 animate-pulse rounded-3xl bg-white" />
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen bg-[#F8FAFD]">
        <Navbar />
        <div className="mx-auto max-w-3xl p-10 text-center">
          <p className="text-lg font-bold text-slate-900">{error || "Item not found"}</p>
          <button
            type="button"
            onClick={() => navigate("/explore")}
            className="mt-4 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white"
          >
            Back to Explore
          </button>
        </div>
      </div>
    );
  }

  const heroImage = resolveMediaUrl(item.images?.[0] || "");
  const ownerName = item.owner?.fullName || "SGT Student";

  return (
    <div
      className="min-h-screen bg-[#F8FAFD] text-slate-900"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <Navbar title={item.title} />

      <main className="mx-auto grid max-w-5xl gap-6 px-4 py-7 sm:px-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="flex h-52 items-center justify-center overflow-hidden rounded-2xl bg-[#EEF4FF] sm:h-64">
            {heroImage ? (
              <img src={heroImage} alt={item.title} className="h-full w-full object-cover" />
            ) : (
              <span className="text-5xl">📦</span>
            )}
          </div>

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
              {item.title}
            </h1>
            <p className="mt-1.5 text-xs font-medium text-slate-500">
              📍 {item.pickupLocation}
            </p>
            <p className="mt-3.5 text-sm leading-relaxed text-slate-600">{item.description}</p>

            {item.tags?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {item.tags.map((t) => (
                  <span key={t} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                    #{t}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-[11px] font-medium text-slate-500">Base Rate</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {`₹${item.price}/${item.pricingType === "HOURLY" ? "hr" : "day"}`}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-[11px] font-medium text-slate-500">Commission</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">10%</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-[11px] font-medium text-slate-500">Deposit</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {item.securityDeposit > 0 ? `₹${item.securityDeposit}` : "₹0"}
                </p>
              </div>
            </div>
          </div>

          {/* Owner Card */}
          <button
            type="button"
            onClick={() => navigate(`/profile/${item.ownerId}`)}
            className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-sm transition hover:border-[#2563EB] sm:flex-nowrap sm:gap-4"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-sm font-bold text-white">
                {ownerName.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">{ownerName}</p>
                <p className="text-xs text-slate-500">
                  {item.owner?.department || "SGT University"} • {item.owner?.academicYear || "Verified Peer"}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-amber-500">
                ★ {Number(item.owner?.avgRating ?? 5).toFixed(1)}
              </p>
              <p className="text-xs text-slate-500">
                {item.owner?.completedCount || 0} rentals • {Math.round(item.owner?.onTimeReturnRate ?? 100)}% on-time
              </p>
            </div>
          </button>

          {/* Owner Reviews */}
          {ownerReviews.length > 0 && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900">Peer Reviews for {ownerName}</h2>
              <div className="mt-3 space-y-3">
                {ownerReviews.map((rev) => (
                  <div key={rev.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">{rev.reviewer?.fullName}</span>
                      <span className="font-bold text-amber-500">{"★".repeat(rev.rating)}</span>
                    </div>
                    <p className="mt-1 text-slate-600">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Booking Panel */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleBookNow}
            className="sticky top-20 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm"
          >
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-extrabold text-[#2563EB]">
                {`₹${item.price}`}
              </span>
              <span className="text-sm font-medium text-slate-500">
                / {item.pricingType === "HOURLY" ? "hour" : "day"}
              </span>
            </div>

            {!isVerifiedStudent && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                Your University ID must be approved before submitting a booking.{" "}
                <button
                  type="button"
                  onClick={() => navigate("/profile")}
                  className="font-bold underline"
                >
                  Check Profile
                </button>
              </div>
            )}

            {isOwnItem && (
              <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs font-semibold text-[#2563EB]">
                This is your own listing. Manage or edit it from My Listings.
              </div>
            )}

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            <div className="mt-5">
              <label className="block text-xs font-bold text-slate-700">Pickup Date &amp; Time</label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  setBookingConfirmed(null);
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div className="mt-4">
              <label className="block text-xs font-bold text-slate-700">
                Rental Duration (Hours)
              </label>
              <div className="mt-2 grid grid-cols-5 gap-1.5">
                {ALLOWED_DURATIONS_HOURS.map((hrs) => {
                  const active = durationHours === hrs;
                  return (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => {
                        setDurationHours(hrs);
                        setBookingConfirmed(null);
                      }}
                      className={`rounded-xl py-2 text-xs font-bold transition ${
                        active
                          ? "bg-[#2563EB] text-white shadow-xs"
                          : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {hrs}h
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-500">
              Return deadline: <span className="font-bold text-slate-800">{returnByDisplay}</span>
            </p>

            {hasOverlap && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-semibold text-rose-700">
                ⚠ Already booked during this window. Pick another start time or shorter duration.
              </div>
            )}

            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Rental ({durationHours} hours)</span>
                <span className="font-semibold text-slate-800">₹{pricing.rentalAmount}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Platform commission (10%)</span>
                <span className="font-semibold text-slate-800">₹{pricing.commissionAmount}</span>
              </div>
              {pricing.depositAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Refundable Deposit</span>
                  <span className="font-semibold text-slate-800">₹{pricing.depositAmount}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm">
                <span className="font-bold text-slate-900">Total</span>
                <span className="font-extrabold text-[#2563EB]">₹{pricing.totalAmount}</span>
              </div>
            </div>

            <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-xs text-slate-600 select-none">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#2563EB]"
              />
              <span>I&apos;ll return it on time with a condition check &amp; 4-digit PIN.</span>
            </label>

            {bookingConfirmed ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-center">
                <p className="text-xs font-bold text-emerald-800">
                  ✓ Booking request sent to {ownerName}!
                </p>
                <p className="mt-1 text-[11px] text-emerald-700">
                  Once approved, your 4-digit Pickup PIN will appear in Order Status.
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
                {cartMsg && (
                  <div className="mt-3 rounded-xl bg-blue-50 px-3 py-2 text-center text-xs font-semibold text-[#2563EB]">
                    {cartMsg}
                  </div>
                )}
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={!agreed || !isVerifiedStudent || isOwnItem || hasOverlap}
                    className="w-full rounded-xl border border-[#2563EB] bg-white py-3 text-sm font-semibold text-[#2563EB] hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Add to cart
                  </button>
                  <button
                    type="submit"
                    disabled={!agreed || !isVerifiedStudent || isOwnItem || hasOverlap || submitting}
                    className="w-full rounded-xl bg-[#2563EB] py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? "Booking..." : "Book now"}
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
