import React, { useState } from "react";
import api from "../api/axios.js";

export default function PinConditionModal({
  isOpen,
  mode = "pickup", // "pickup" | "return"
  booking,
  onClose,
  onConfirmed,
}) {
  const [pin, setPin] = useState("");
  const [conditionNotes, setConditionNotes] = useState("");
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen || !booking) return null;

  const isPickup = mode === "pickup";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!/^\d{4}$/.test(pin.trim())) {
      setError("Please enter the exact 4-digit handshake PIN from the borrower.");
      return;
    }
    if (conditionNotes.trim().length < 5) {
      setError("Please write a short condition report (at least 5 characters).");
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("pin", pin.trim());
      fd.append("conditionNotes", conditionNotes.trim());
      for (const f of photos.slice(0, 4)) {
        fd.append("photos", f);
      }

      const endpoint = isPickup
        ? `/bookings/${booking.id}/pickup`
        : `/bookings/${booking.id}/return`;

      const { data } = await api.patch(endpoint, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setPin("");
      setConditionNotes("");
      setPhotos([]);
      if (onConfirmed) onConfirmed(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "PIN verification failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-[#2563EB] uppercase">
              {isPickup ? "Pickup Handshake" : "Return Inspection + UniAi Diff"}
            </span>
            <h2 className="mt-1 text-base font-extrabold text-slate-900">
              {isPickup ? "Confirm Item Pickup" : "Confirm Item Return"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="font-bold text-slate-900">{booking.item?.title}</p>
            <p className="mt-0.5 text-slate-500">
              Borrower: {booking.borrower?.fullName} • {booking.item?.pickupLocation}
            </p>
            {!isPickup && booking.pickupConditionNotes && (
              <p className="mt-1.5 border-t border-slate-200 pt-1.5 text-[11px] text-slate-600">
                <span className="font-semibold">Pickup Baseline:</span> {booking.pickupConditionNotes}
              </p>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700">
              4-Digit {isPickup ? "Pickup" : "Return"} PIN (from borrower) *
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              required
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="Enter 4-digit PIN"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-center font-mono text-lg font-extrabold tracking-[0.4em] text-slate-900 focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700">
              {isPickup ? "Pickup Condition Report (Text) *" : "Return Condition Report (Text) *"}
            </label>
            <textarea
              rows={3}
              required
              minLength={5}
              maxLength={500}
              value={conditionNotes}
              onChange={(e) => setConditionNotes(e.target.value)}
              placeholder={
                isPickup
                  ? 'e.g. "Powers on cleanly, battery 90%, USB-C cable & case included, zero scratches."'
                  : 'e.g. "Returned on time with USB-C cable & case, clean screen, no new scratches."'
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700">
              Condition Photos (optional — AI compares if attached)
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setPhotos(Array.from(e.target.files || []).slice(0, 4))}
              className="mt-1.5 block w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-[11px] text-slate-600"
            />
            {photos.length > 0 && (
              <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                ✓ {photos.length} photo(s) attached
              </p>
            )}
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`flex-1 rounded-xl py-2.5 font-bold text-white shadow-sm disabled:opacity-60 ${
                isPickup ? "bg-[#2563EB] hover:bg-[#1D4ED8]" : "bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              {loading
                ? isPickup
                  ? "Verifying..."
                  : "Running AI Check..."
                : isPickup
                ? "Verify PIN & Start"
                : "Verify PIN & Complete"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
