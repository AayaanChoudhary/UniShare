import React, { useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { addBorrowOrder, clearCart, getCart, removeFromCart } from "../utils/store.js";

export default function CartPage() {
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState(() => getCart());

  const totals = useMemo(() => {
    const rental = cartItems.reduce((sum, entry) => sum + entry.dailyRate * entry.durationDays, 0);
    const deposit = cartItems.reduce((sum, entry) => sum + entry.deposit, 0);
    return { rental, deposit, total: rental + deposit };
  }, [cartItems]);

  // Cart is only accessible when at least one item is in the cart
  if (cartItems.length === 0) {
    return <Navigate to="/home" replace />;
  }

  const handleRemove = (cartId) => {
    const updated = removeFromCart(cartId);
    setCartItems(updated);
  };

  const handleCheckoutAll = () => {
    cartItems.forEach((entry) => {
      addBorrowOrder({
        item: {
          id: entry.itemId,
          fullTitle: entry.title,
          visual: entry.visual,
          owner: entry.owner,
          shortLocation: entry.shortLocation,
          dailyRate: entry.dailyRate,
          deposit: entry.deposit,
        },
        pickupDateTime: entry.pickupDateTime,
        durationDays: entry.durationDays,
      });
    });
    clearCart();
    navigate("/orders");
  };

  return (
    <div
      className="min-h-screen bg-[#F8FAFD] text-slate-900"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => navigate("/home")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <span>←</span>
            <span>Home</span>
          </button>

          <span className="text-base font-extrabold tracking-tight text-[#2563EB]">
            UniShare Cart ({cartItems.length})
          </span>

          <button
            type="button"
            onClick={() => navigate("/orders")}
            className="text-sm font-medium text-slate-600 hover:text-[#2563EB]"
          >
            Order status
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-7 sm:px-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Your Cart</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review your selected campus items and confirm your bookings.
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            {cartItems.map((entry) => (
              <div
                key={entry.cartId}
                className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{entry.title}</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Owner: {entry.owner} • {entry.shortLocation}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-600">
                    Duration: {entry.durationDays} {entry.durationDays === 1 ? "day" : "days"} •{" "}
                    <span className="font-bold text-emerald-600">
                      {entry.isFree ? "Free" : `₹${entry.dailyRate * entry.durationDays}`}
                    </span>{" "}
                    {entry.deposit > 0 && (
                      <span className="text-slate-400">(+ ₹{entry.deposit} deposit)</span>
                    )}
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
            ))}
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
                  <span>Refundable deposits</span>
                  <span className="font-semibold text-slate-900">₹{totals.deposit}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2.5 text-sm">
                  <span className="font-bold text-slate-900">Total</span>
                  <span className="font-extrabold text-[#2563EB]">₹{totals.total}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCheckoutAll}
                className="mt-4 w-full rounded-xl bg-[#2563EB] py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1D4ED8]"
              >
                Book All Items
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
