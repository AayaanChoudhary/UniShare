import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { addNeedRequest, getNeedRequests } from "../utils/store.js";

export default function NeedRequests() {
  const navigate = useNavigate();
  const [needs, setNeeds] = useState(() => getNeedRequests());
  const [text, setText] = useState("");
  const [budget, setBudget] = useState("Under ₹100");
  const [postedNotice, setPostedNotice] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (text.trim().length < 10) return;
    setNeeds(addNeedRequest(text, budget));
    setText("");
    setPostedNotice(true);
    setTimeout(() => setPostedNotice(false), 2200);
  };

  return (
    <div
      className="min-h-screen bg-[#F8FAFD] text-slate-900"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => navigate("/home")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <span>←</span>
            <span>Home</span>
          </button>

          <span className="text-base font-extrabold tracking-tight text-[#2563EB]">
            Campus Need Requests
          </span>

          <button
            type="button"
            onClick={() => navigate("/my-listings")}
            className="rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            + List Gear
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-6 px-4 py-7 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h1 className="text-lg font-extrabold text-slate-900">Post a Need Request</h1>
            <p className="mt-1 text-xs text-slate-500">
              Describe what you need in natural language so verified SGT peers can fulfill it.
            </p>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700">What do you need? *</label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  maxLength={200}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder='e.g. "Need a Casio calculator + lab coat for tomorrow morning exam"'
                  className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none"
                />
                <p className="mt-1 text-right text-[11px] text-slate-400">
                  {text.length}/200 characters
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700">Budget Preference</label>
                <select
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="Under ₹50/day">Under ₹50/day</option>
                  <option value="Under ₹100/day">Under ₹100/day</option>
                  <option value="Under ₹300/day">Under ₹300/day</option>
                  <option value="Under ₹500/day">Under ₹500/day</option>
                </select>
              </div>

              {postedNotice && (
                <div className="rounded-xl bg-emerald-50 p-2.5 text-center font-semibold text-emerald-700">
                  ✓ Request posted to SGT Demand Radar!
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-[#2563EB] py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Post Request
              </button>
            </div>
          </form>
        </div>

        <div className="space-y-3.5 lg:col-span-7">
          <h2 className="text-base font-bold text-slate-900">
            Open Campus Requests ({needs.length})
          </h2>

          {needs.map((need) => (
            <div
              key={need.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">{need.text}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {need.requester} • {need.department} • {need.createdAt}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                  {need.budget}
                </span>
              </div>

              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => navigate("/my-listings")}
                  className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-50"
                >
                  Fulfill by Listing Item →
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
