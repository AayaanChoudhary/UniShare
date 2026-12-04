import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";
import Navbar from "../components/Navbar.jsx";
import { clearCart, computeBookingPrice, getCart, removeFromCart } from "../utils/store.js";

export default function CartPage() {
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState(() => getCart());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const totals = useMemo(() => {
    return cartItems.reduce(
      (acc, entry) => {
        const p = computeBookingPrice(entry, entry.durationHours);
        return {
          rental: acc.rental + p.rentalAmount,
          commission: acc.commission + p.commissionAmount,
          total: acc.total + p.totalAmount,
        };
      },
      { rental: 0, commission: 0, total: 0 }
    );
  }, [cartItems]);

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-[#F8FAFD] text-slate-900" style={{ fontFamily: "'Inter', sans-serif" }}>
        <Navbar title="Cart (0)" />
        <main className="mx-auto max-w-2xl px-4 py-14 text-center">
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 shadow-sm">
            <h1 className="text-xl font-extrabold text-slate-900">Your Cart is Empty</h1>
            <p className="mt-1.5 text-xs text-slate-500">
              Browse SGT University listings and add items to book multiple rentals in one batch.
            </p>
            <button
              type="button"
              onClick={() => navigate("/explore")}
              className="mt-5 rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
            >
              Browse Campus Gear →
            </button>
          </div>
        </main>
      </div>
    );
  }

  const handleRemove = (cartId) => {
    setCartItems(removeFromCart(cartId));
  };

  const handleCheckoutAll = async () => {
    setError("");
    setLoading(true);
    try {
      await api.post("/bookings/batch", {
        items: cartItems.map((entry) => ({
          itemId: entry.itemId,
          startTime: entry.startTime,
          durationHours: entry.durationHours,
        })),
      });
      clearCart();
      navigate("/orders");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to checkout one or more cart items.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#F8FAFD] text-slate-900"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <Navbar title={`Cart (${cartItems.length})`} />

      <main className="mx-auto max-w-4xl px-4 py-7 sm:px-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Your Cart</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review your selected campus items and send booking requests.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            {cartItems.map((entry) => {
              const p = computeBookingPrice(entry, entry.durationHours);
              return (
                <div
                  key={entry.cartId}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">{entry.title}</h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Owner: {entry.owner} • {entry.pickupLocation}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-600">
                      Duration: {entry.durationHours}h •{" "}
                      <span className="font-bold text-emerald-600">₹{p.rentalAmount}</span>{" "}
                      <span className="text-slate-400">(+ ₹{p.commissionAmount} fee)</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(entry.cartId)}
                    className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">Booking Summary</h2>
              <div className="mt-4 space-y-2.5 rounded-xl bg-slate-50 p-4 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Items ({cartItems.length})</span>
                  <span className="font-semibold text-slate-900">₹{totals.rental}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Platform commission (10%)</span>
                  <span className="font-semibold text-slate-900">₹{totals.commission}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2.5 text-sm">
                  <span className="font-bold text-slate-900">Total</span>
                  <span className="font-extrabold text-[#2563EB]">₹{totals.total}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleCheckoutAll}
                className="mt-4 w-full rounded-xl bg-[#2563EB] py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {loading ? "Submitting..." : "Book All Items"}
              </button>
              <p className="mt-2 text-center text-[11px] text-slate-400">
                Nothing is charged until each owner approves.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
