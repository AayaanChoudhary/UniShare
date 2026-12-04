import React from "react";
import { resolveMediaUrl } from "../api/axios.js";

export function formatItemPrice(item) {
  const p = Math.max(1, Number(item?.price || 0));
  return `₹${p}/${item?.pricingType === "HOURLY" ? "hr" : "day"}`;
}

export default function ItemCard({ item, matchReason = null, onClick, actionLabel = "View & Book" }) {
  const [imgBroken, setImgBroken] = React.useState(false);
  const imageUrl = !imgBroken ? resolveMediaUrl(item.images?.[0] || item.imageUrl || "") : "";
  const ownerName = item.owner?.fullName || item.owner || "SGT Peer";
  const ownerInitials = ownerName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const rating = Number(item.owner?.avgRating ?? item.rating ?? 5.0).toFixed(1);
  const onTime = Math.round(item.owner?.onTimeReturnRate ?? item.onTimePercent ?? 100);

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && onClick) {
          e.preventDefault();
          onClick();
        }
      }}
      className="flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#2563EB]/40 hover:shadow-md"
    >
      <div>
        <div className="relative h-40 w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#EEF4FF] to-[#E2ECFF]">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={item.title}
              onError={() => setImgBroken(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[#2563EB]">
              <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
              </svg>
            </div>
          )}
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2">
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
            {item.category}
          </span>
          <span className="text-xs font-extrabold text-slate-900">
            {formatItemPrice(item)}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-1 text-base font-bold text-slate-900">{item.title}</h3>
        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
          {item.pickupLocation || item.location} • {item.condition}
        </p>

        {matchReason && (
          <div className="mt-2 rounded-xl border border-indigo-100 bg-indigo-50/70 px-2.5 py-1.5 text-[11px] font-medium text-indigo-800">
            ✦ {matchReason}
          </div>
        )}
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-bold text-white">
              {ownerInitials}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-700">{ownerName}</p>
              <p className="text-[10px] text-slate-400">{onTime}% on-time</p>
            </div>
          </div>

          <span className="font-semibold text-amber-500">★ {rating}</span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onClick) onClick();
          }}
          className="mt-3 w-full rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-[#2563EB] transition hover:border-[#2563EB] hover:bg-blue-50"
        >
          {actionLabel}
        </button>
      </div>
    </div>
  );
}
