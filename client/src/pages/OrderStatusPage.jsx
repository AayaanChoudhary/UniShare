import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCart, getOrders, saveOrders } from "../utils/store.js";

const STEPS = ["Requested", "Approved", "In use", "Returned"];

const STATUS_BADGE_STYLES = {
  Requested: "bg-amber-50 text-amber-700",
  Approved: "bg-blue-50 text-blue-700",
  "In use": "bg-emerald-50 text-emerald-700",
  Returned: "bg-slate-100 text-slate-700",
  Cancelled: "bg-rose-50 text-rose-600",
};

function OrderItemIcon({ type }) {
  if (type === "calculator") {
    return (
      <svg className="h-5 w-5 text-[#2563EB]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <rect x="5" y="2" width="14" height="20" rx="2" />
        <path d="M8 6h8v3H8z" />
        <path d="M8 13h2m2 0h2m2 0h0M8 16h2m2 0h2m2 0h0M8 19h2m2 0h4" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === "headphones") {
    return (
      <svg className="h-5 w-5 text-[#2563EB]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 18v-6a9 9 0 0118 0v6" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3v5zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3v5z" />
      </svg>
    );
  }
  if (type === "camera") {
    return (
      <svg className="h-5 w-5 text-[#2563EB]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
      </svg>
    );
  }
  return (
    <svg className="h-5 w-5 text-[#2563EB]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
    </svg>
  );
}

function StepTracker({ status }) {
  const activeIndex = Math.max(0, STEPS.indexOf(status));

  return (
    <div className="mt-5">
      <div className="grid grid-cols-4 items-center">
        {STEPS.map((label, idx) => {
          const isCompleted = idx < activeIndex || status === "Returned";
          const isCurrent = idx === activeIndex && status !== "Returned" && status !== "Cancelled";

          return (
            <div key={label} className="relative flex flex-col items-center">
              {idx > 0 && (
                <div
                  className={`absolute top-3.5 right-1/2 h-0.5 w-full -translate-y-1/2 ${
                    idx <= activeIndex ? "bg-[#2563EB]" : "bg-slate-200"
                  }`}
                />
              )}

              <div
                className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                  isCompleted
                    ? "bg-[#2563EB] text-white"
                    : isCurrent
                    ? "bg-[#2563EB] text-white ring-4 ring-blue-100"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {isCompleted ? "✓" : idx + 1}
              </div>

              <span
                className={`mt-1.5 text-[11px] font-medium ${
                  isCurrent ? "font-bold text-slate-900" : "text-slate-500"
                }`}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function OrderStatusPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("borrowing");
  const [orders, setOrders] = useState(() => getOrders());
  const [notice, setNotice] = useState("");
  const cartCount = getCart().length;

  const visibleOrders = useMemo(
    () => orders.filter((ord) => ord.type === activeTab),
    [orders, activeTab]
  );

  const updateOrderStatus = (orderId, nextStatus) => {
    const updated = orders.map((ord) => {
      if (ord.id !== orderId) return ord;
      return {
        ...ord,
        status: nextStatus,
        pinLabel: nextStatus === "In use" ? "Return PIN" : ord.pinLabel,
      };
    });
    setOrders(updated);
    saveOrders(updated);
  };

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2400);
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

          <div className="flex items-center gap-2">
            {cartCount > 0 && (
              <button
                type="button"
                onClick={() => navigate("/cart")}
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#2563EB] hover:bg-blue-100"
              >
                Cart ({cartCount})
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Order status
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Track every booking from request to return.
            </p>
          </div>

          {notice && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-[#1D4ED8]">
              {notice}
            </div>
          )}
        </div>

        {/* Borrowing / Lending Toggle */}
        <div className="mt-5 inline-flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("borrowing")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
              activeTab === "borrowing"
                ? "bg-[#2563EB] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Borrowing
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("lending")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
              activeTab === "lending"
                ? "bg-[#2563EB] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Lending
          </button>
        </div>

        {/* Order Cards */}
        <div className="mt-5 space-y-4">
          {visibleOrders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm"
            >
              {/* Header Row */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF]">
                    <OrderItemIcon type={order.visual} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{order.title}</h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {order.peerLabel}: {order.peerName}, {order.location}
                    </p>
                    {order.timeLeft ? (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                        <span>◔</span> {order.timeLeft}
                      </p>
                    ) : (
                      <p className="mt-0.5 text-xs text-slate-500">{order.scheduleText}</p>
                    )}
                  </div>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    STATUS_BADGE_STYLES[order.status] || "bg-slate-100 text-slate-700"
                  }`}
                >
                  {order.status}
                </span>
              </div>

              {/* 4-Step Progress Tracker */}
              {order.status !== "Cancelled" && <StepTracker status={order.status} />}

              {/* Cost & PIN Strip */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <span>
                    <span className="text-slate-500">Rent </span>
                    <span className="font-semibold text-slate-800">
                      ₹{order.rentalAmount ?? order.totalAmount}
                    </span>
                  </span>
                  <span>
                    <span className="text-slate-500">Commission (10%) </span>
                    <span className="font-semibold text-slate-800">
                      ₹{order.commissionAmount ?? Math.round((order.totalAmount || 0) * 0.1)}
                    </span>
                  </span>
                  <span>
                    <span className="text-slate-500">Total </span>
                    <span className="font-bold text-slate-900">₹{order.totalAmount}</span>
                  </span>
                </div>

                {order.status !== "Cancelled" && (
                  <span className="rounded-lg bg-[#2563EB] px-3 py-1 font-mono text-xs font-bold text-white">
                    {order.pinLabel}: {order.pinCode}
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {order.type === "borrowing" ? (
                  <>
                    {order.status === "In use" && (
                      <button
                        type="button"
                        onClick={() =>
                          showNotice(`Extension request sent to ${order.peerName}.`)
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Request extension
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate("/chat")}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Chat
                    </button>
                    {(order.status === "Requested" || order.status === "Approved") && (
                      <button
                        type="button"
                        onClick={() => {
                          updateOrderStatus(order.id, "Cancelled");
                          showNotice(`Cancelled booking for ${order.title}.`);
                        }}
                        className="rounded-xl border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        Cancel
                      </button>
                    )}
                    {order.status === "In use" && (
                      <button
                        type="button"
                        onClick={() =>
                          showNotice(`Issue report logged for ${order.title}.`)
                        }
                        className="rounded-xl border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        Report issue
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    {order.status === "Requested" && (
                      <button
                        type="button"
                        onClick={() => {
                          updateOrderStatus(order.id, "Approved");
                          showNotice(`Approved ${order.peerName}'s request.`);
                        }}
                        className="rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                      >
                        Approve Request
                      </button>
                    )}
                    {order.status === "Approved" && (
                      <button
                        type="button"
                        onClick={() => {
                          updateOrderStatus(order.id, "In use");
                          showNotice(`Marked ${order.title} as In use.`);
                        }}
                        className="rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                      >
                        Confirm Pickup
                      </button>
                    )}
                    {order.status === "In use" && (
                      <button
                        type="button"
                        onClick={() => {
                          updateOrderStatus(order.id, "Returned");
                          showNotice(`Marked ${order.title} as Returned.`);
                        }}
                        className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Confirm Return
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate("/chat")}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Chat
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}

          {visibleOrders.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No {activeTab} transactions yet.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
