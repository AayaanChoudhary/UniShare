import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";
import Navbar from "../components/Navbar.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function NeedRequests() {
  const navigate = useNavigate();
  const { user, isVerifiedStudent } = useAuth();

  const [needs, setNeeds] = useState([]);
  const [myItems, setMyItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rawPrompt, setRawPrompt] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [neededBy, setNeededBy] = useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [useAi, setUseAi] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [offerPicker, setOfferPicker] = useState({ needId: null, needItemId: null });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [needsRes, mineRes] = await Promise.all([
        api.get("/ai/needs"),
        api.get("/items?mine=true"),
      ]);
      setNeeds(needsRes.data.needs || []);
      setMyItems((mineRes.data.items || []).filter((i) => i.isActive && !i.isArchived));
    } catch {
      setError("Could not load need requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    if (rawPrompt.trim().length < 6) {
      setError("Describe what you need in at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post("/ai/needs", {
        rawPrompt: rawPrompt.trim(),
        maxBudget: maxBudget ? Number(maxBudget) : null,
        neededBy: new Date(neededBy).toISOString(),
        useAi,
      });
      setNeeds((prev) => [data.need, ...prev]);
      setRawPrompt("");
      setMaxBudget("");
      setNotice(
        `${data.need.parsedByAi ? "✦ UniAi" : "✓ Rule-based"} matched ${
          (data.need.items || []).filter((i) => i.matchedItemId).length
        }/${(data.need.items || []).length} item(s)!`
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to post need request.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRematch = async (needId) => {
    setError("");
    try {
      const { data } = await api.post(`/ai/needs/${needId}/rematch`, { useAi: true });
      setNeeds((prev) => prev.map((n) => (n.id === needId ? data.need : n)));
      setNotice("Re-evaluated matches against live inventory!");
    } catch (err) {
      setError(err.response?.data?.message || "Rematch failed.");
    }
  };

  const handleOfferItem = async (itemId) => {
    if (!offerPicker.needId || !offerPicker.needItemId) return;
    setError("");
    try {
      const { data } = await api.post(`/ai/needs/${offerPicker.needId}/fulfill-link`, {
        needItemId: offerPicker.needItemId,
        itemId,
      });
      setNeeds((prev) => prev.map((n) => (n.id === offerPicker.needId ? data.need : n)));
      setOfferPicker({ needId: null, needItemId: null });
      setNotice("Your item was linked to this need request and the student was notified!");
    } catch (err) {
      setError(err.response?.data?.message || "Could not link your item.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFD] text-slate-900" style={{ fontFamily: "'Inter', sans-serif" }}>
      <Navbar
        title="Campus Need Requests"
        rightActions={
          <button
            type="button"
            onClick={() => navigate("/radar")}
            className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
          >
            Demand Radar →
          </button>
        }
      />

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-7 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <form onSubmit={handleSubmit} className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 uppercase">
              ✦ UniAi Multi-Item Parser + Rule Matcher
            </span>
            <h1 className="mt-2 text-lg font-extrabold text-slate-900">Post a Need Request</h1>
            <p className="mt-1 text-xs text-slate-500">
              Ask for multiple items in natural language (e.g. &ldquo;Casio calculator + lab coat for tomorrow morning under ₹80&rdquo;).
            </p>

            {!isVerifiedStudent && (
              <div className="mt-3 rounded-xl bg-amber-50 p-2.5 text-xs text-amber-800">
                ID approval is required before posting a request.
              </div>
            )}
            {error && (
              <div className="mt-3 rounded-xl bg-rose-50 p-2.5 text-xs font-semibold text-rose-700">{error}</div>
            )}
            {notice && (
              <div className="mt-3 rounded-xl bg-emerald-50 p-2.5 text-xs font-semibold text-emerald-700">{notice}</div>
            )}

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700">What do you need? *</label>
                <textarea
                  rows={3}
                  required
                  minLength={6}
                  maxLength={500}
                  value={rawPrompt}
                  onChange={(e) => setRawPrompt(e.target.value)}
                  placeholder='e.g. "Need a Sony headphone and backpack for overnight hackathon under ₹100"'
                  className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="block font-bold text-slate-700">Max Budget (₹/day)</label>
                  <input
                    type="number"
                    min={0}
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(e.target.value)}
                    placeholder="e.g. 100"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700">Needed By</label>
                  <input
                    type="datetime-local"
                    value={neededBy}
                    onChange={(e) => setNeededBy(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs text-slate-800"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/60 px-3.5 py-2.5">
                <div>
                  <p className="font-bold text-indigo-950">✦ UniAi Natural-Language Parsing</p>
                  <p className="text-[10px] text-indigo-700">
                    Uncheck to run plain rule-based matching only (category, keyword, budget, availability)
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={useAi}
                  onChange={(e) => setUseAi(e.target.checked)}
                  className="h-4 w-4 accent-[#2563EB]"
                />
              </label>

              <button
                type="submit"
                disabled={submitting || !isVerifiedStudent}
                className="w-full rounded-xl bg-[#2563EB] py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                {submitting ? "Matching Campus Gear..." : "Post & Auto-Match"}
              </button>
            </div>
          </form>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <h2 className="text-base font-bold text-slate-900">
            Live Campus Requests ({needs.length})
          </h2>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((k) => (
                <div key={k} className="h-40 animate-pulse rounded-2xl bg-white" />
              ))}
            </div>
          ) : (
            needs.map((need) => (
              <div key={need.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          need.matchStatus === "COMPLETE"
                            ? "bg-emerald-50 text-emerald-700"
                            : need.matchStatus === "PARTIAL"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {need.matchStatus}
                      </span>
                      {need.parsedByAi && (
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                          ✦ AI Matched
                        </span>
                      )}
                      {need.maxBudget != null && (
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-[#2563EB]">
                          Budget ≤ ₹{need.maxBudget}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm font-bold text-slate-900">{need.rawPrompt}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {need.requester?.fullName} • {need.requester?.department || "SGT Student"} • Needed{" "}
                      {new Date(need.neededBy).toLocaleDateString()}
                    </p>
                  </div>

                  {need.requesterId === user?.id && (
                    <button
                      type="button"
                      onClick={() => handleRematch(need.id)}
                      className="shrink-0 rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-[#2563EB] hover:bg-blue-50"
                    >
                      ↻ Rematch
                    </button>
                  )}
                </div>

                {need.aiParsedSummary && (
                  <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                    {need.aiParsedSummary}
                  </p>
                )}

                <div className="mt-3 space-y-2">
                  {(need.items || []).map((ni) => (
                    <div
                      key={ni.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-800">
                          {ni.quantity}× {ni.itemName}{" "}
                          {ni.category && <span className="font-normal text-slate-400">({ni.category})</span>}
                        </p>
                        {ni.matchReason && <p className="mt-0.5 text-[11px] text-slate-500">{ni.matchReason}</p>}
                      </div>

                      {ni.matchedItem ? (
                        <button
                          type="button"
                          onClick={() => navigate(`/items/${ni.matchedItem.id}`)}
                          className="w-full rounded-xl bg-[#2563EB] px-3 py-1.5 text-center text-[11px] font-bold text-white hover:bg-[#1D4ED8] sm:w-auto"
                        >
                          Book {ni.matchedItem.title.length > 24 ? `${ni.matchedItem.title.slice(0, 22)}…` : ni.matchedItem.title} →
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          {myItems.length > 0 && need.requesterId !== user?.id ? (
                            <button
                              type="button"
                              onClick={() => setOfferPicker({ needId: need.id, needItemId: ni.id })}
                              className="rounded-xl border border-[#2563EB] bg-white px-3 py-1.5 text-[11px] font-bold text-[#2563EB] hover:bg-blue-50"
                            >
                              Offer My Item
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => navigate("/my-listings")}
                              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                            >
                              + List to Fulfill
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {/* Offer My Item Modal */}
      {offerPicker.needItemId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Select Your Active Item to Offer</h3>
              <button
                type="button"
                onClick={() => setOfferPicker({ needId: null, needItemId: null })}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
              {myItems.map((it) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => handleOfferItem(it.id)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left text-xs hover:border-[#2563EB] hover:bg-blue-50"
                >
                  <div>
                    <p className="font-bold text-slate-900">{it.title}</p>
                    <p className="text-slate-500">{it.category} • {it.pickupLocation}</p>
                  </div>
                  <span className="font-bold text-[#2563EB]">₹{it.price}/day →</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
