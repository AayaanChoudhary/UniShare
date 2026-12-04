import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { resolveMediaUrl } from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";

const DEFAULT_PROMPTS = [
  "Find gear under ₹50/day for exams",
  "What can I borrow for a hackathon?",
  "How do Pickup & Return PINs work?",
];

export default function AiConciergeWidget() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hi! I'm the UniShare UniAi Concierge. Ask me to find live campus gear, estimate rental costs, or bundle items for exams & SGT Fest.",
      recommendedItems: [],
      suggestedPrompts: DEFAULT_PROMPTS,
    },
  ]);

  if (!isAuthenticated) return null;

  const sendMessage = async (textOverride = null) => {
    const query = (textOverride ?? input).trim();
    if (!query || loading) return;

    const userMsg = { role: "user", text: query };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!textOverride) setInput("");
    setLoading(true);

    try {
      const { data } = await api.post("/ai/assistant", {
        message: query,
        history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply,
          recommendedItems: data.recommendedItems || [],
          suggestedPrompts: data.suggestedPrompts || DEFAULT_PROMPTS,
          aiPowered: data.aiPowered,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "I ran into a quick connection hiccup—try browsing Explore or posting a Need Request!",
          recommendedItems: [],
          suggestedPrompts: DEFAULT_PROMPTS,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed right-3 bottom-3 z-40 flex max-w-[calc(100vw-1.5rem)] flex-col items-end gap-2.5 sm:right-5 sm:bottom-5">
      {open && (
        <div className="flex h-[min(460px,calc(100dvh-5.5rem))] w-[min(350px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-gradient-to-r from-[#0F244D] to-[#1D4ED8] px-4 py-3 text-white">
            <div>
              <p className="text-xs font-extrabold">✦ UniShare UniAi Concierge</p>
              <p className="text-[10px] text-blue-100">Live SGT Inventory &amp; Smart Advice</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg px-2 py-1 text-xs text-white/80 hover:bg-white/10 hover:text-white"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAFE] p-3.5 text-xs">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#2563EB] text-white"
                      : "border border-slate-200 bg-white text-slate-800 shadow-2xs"
                  }`}
                >
                  {m.text}
                </div>

                {m.recommendedItems?.length > 0 && (
                  <div className="mt-2 w-full space-y-1.5">
                    {m.recommendedItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          navigate(`/items/${item.id}`);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl border border-indigo-100 bg-white p-2 text-left shadow-2xs transition hover:border-[#2563EB]"
                      >
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-[#EEF4FF]">
                          {item.images?.[0] ? (
                            <img
                              src={resolveMediaUrl(item.images[0])}
                              alt={item.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs font-bold text-[#2563EB]">
                              📦
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11px] font-bold text-slate-900">{item.title}</p>
                          <p className="truncate text-[10px] text-slate-500">
                            ₹{item.price}/day • {item.pickupLocation}
                          </p>
                        </div>
                        <span className="text-[11px] font-bold text-[#2563EB]">→</span>
                      </button>
                    ))}
                  </div>
                )}

                {m.role === "assistant" && idx === messages.length - 1 && m.suggestedPrompts?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.suggestedPrompts.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => sendMessage(p)}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB]"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-500">
                <span className="h-2 w-2 animate-ping rounded-full bg-[#2563EB]" />
                Searching live SGT inventory...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-slate-100 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about campus gear, rates, or rules..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              Ask
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2.5 text-xs font-bold text-white shadow-xl transition hover:bg-slate-800"
      >
        <span className="text-amber-300">✦</span>
        <span>{open ? "Close UniAi" : "Ask UniAi"}</span>
      </button>
    </div>
  );
}
