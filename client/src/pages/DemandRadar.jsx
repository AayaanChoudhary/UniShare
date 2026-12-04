import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";
import Navbar from "../components/Navbar.jsx";

export default function DemandRadar() {
  const navigate = useNavigate();
  const [radar, setRadar] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/ai/demand-radar")
      .then((res) => setRadar(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFD] text-slate-900" style={{ fontFamily: "'Inter', sans-serif" }}>
      <Navbar
        title="Campus Demand Radar"
        rightActions={
          <button
            type="button"
            onClick={() => navigate("/my-listings")}
            className="rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            + List High-Demand Gear
          </button>
        }
      />

      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-700">
              ✦ UniAi Supply &amp; Demand Intelligence
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
              SGT Campus Demand Radar
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              See what students are requesting right now and list idle gear where campus demand exceeds supply.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/needs")}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Browse Need Requests →
          </button>
        </div>

        {loading ? (
          <div className="mt-6 h-64 animate-pulse rounded-3xl bg-white" />
        ) : !radar ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Could not load demand analytics right now.
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {/* Summary KPIs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-500">Requested Items Tracked</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">{radar.totalNeedItems || 0}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-500">Fulfilled by Peers</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-600">{radar.fulfilledCount || 0}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-medium text-slate-500">Top Opportunity Category</p>
                <p className="mt-1 text-xl font-extrabold text-[#2563EB]">{radar.topOpportunity || "Exam Essentials"}</p>
              </div>
            </div>

            {/* AI Insights Banner */}
            <div className="rounded-3xl bg-gradient-to-br from-[#0F244D] via-[#153A8A] to-[#1D4ED8] p-5 text-white shadow-lg sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold">✦ {radar.headline}</h2>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold">
                  {radar.aiPowered ? "UniAi" : "Live Aggregator"}
                </span>
              </div>
              <ul className="mt-4 space-y-2 text-xs text-blue-100">
                {(radar.insights || []).map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-amber-300">•</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Category Hotspots */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">Category Demand Breakdown</h2>
              {radar.hotspots?.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">No need requests logged yet. Post one to kick off the radar!</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {(radar.hotspots || []).map((spot) => (
                    <div key={spot.category} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{spot.category}</p>
                          <p className="text-xs text-slate-500">
                            Requested: {spot.sampleItems?.join(", ") || "Various items"}
                          </p>
                        </div>
                        <div className="text-left sm:text-right">
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-[#2563EB]">
                            Suggested ~₹{spot.suggestedDailyRate}/day
                          </span>
                          <p className="mt-1 text-[11px] font-semibold text-slate-600">
                            {spot.requests} requests • {spot.unfulfilled} unfulfilled ({spot.fulfillmentRate}% matched)
                          </p>
                        </div>
                      </div>
                      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-[#2563EB]"
                          style={{ width: `${Math.max(10, spot.fulfillmentRate)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
