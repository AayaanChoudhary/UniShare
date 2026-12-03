import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const INITIAL_THREADS = [
  {
    id: "thread-1",
    peerName: "Riya Verma",
    initials: "RV",
    itemTitle: "Casio fx-991EX calculator",
    meta: "Central Library • Pickup PIN: 5521",
    unread: 1,
    messages: [
      {
        id: "m1",
        sender: "peer",
        text: "Hi! Your calculator request is approved. Meet near Central Library ground floor at 10 AM.",
        time: "09:42 AM",
      },
      {
        id: "m2",
        sender: "me",
        text: "Perfect, I'll be there at 10 AM with pickup photos ready!",
        time: "09:45 AM",
      },
    ],
  },
  {
    id: "thread-2",
    peerName: "Aman Gupta",
    initials: "AG",
    itemTitle: "Physics textbook",
    meta: "Library Gate 1 • Return PIN: 4410",
    unread: 1,
    messages: [
      {
        id: "m3",
        sender: "peer",
        text: "Reminder: return is scheduled for 5:00 PM today at Library Gate 1.",
        time: "02:05 PM",
      },
    ],
  },
  {
    id: "thread-3",
    peerName: "Ananya Singh",
    initials: "AS",
    itemTitle: "Canon EOS 1500D DSLR Kit",
    meta: "Girls Hostel Block B • Requested",
    unread: 1,
    messages: [
      {
        id: "m4",
        sender: "peer",
        text: "Hey! Is the DSLR available tomorrow morning for SGT Fest coverage?",
        time: "Yesterday",
      },
    ],
  },
];

export default function Chat() {
  const navigate = useNavigate();
  const [threads, setThreads] = useState(INITIAL_THREADS);
  const [activeId, setActiveId] = useState(INITIAL_THREADS[0].id);
  const [draft, setDraft] = useState("");

  const activeThread = threads.find((t) => t.id === activeId) || threads[0];

  const handleSelectThread = (id) => {
    setActiveId(id);
    setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, unread: 0 } : t)));
  };

  const handleSend = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;

    const now = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              unread: 0,
              messages: [
                ...t.messages,
                { id: `msg-${Date.now()}`, sender: "me", text, time: now },
              ],
            }
          : t
      )
    );
    setDraft("");
  };

  return (
    <div
      className="min-h-screen bg-[#F8FAFD] text-slate-900"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => navigate("/home")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <span>←</span>
            <span>Home</span>
          </button>

          <span className="text-base font-extrabold tracking-tight text-[#2563EB]">
            UniShare Messages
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

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="grid min-h-[72vh] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm md:grid-cols-12">
          {/* Left Thread List */}
          <aside className="border-b border-slate-100 md:col-span-4 md:border-r md:border-b-0">
            <div className="border-b border-slate-100 px-4 py-3.5">
              <h1 className="text-sm font-extrabold text-slate-900">Campus Conversations</h1>
            </div>
            <div className="divide-y divide-slate-100">
              {threads.map((thread) => {
                const active = thread.id === activeThread.id;
                const lastMsg = thread.messages[thread.messages.length - 1];
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => handleSelectThread(thread.id)}
                    className={`flex w-full items-start gap-3 p-4 text-left transition ${
                      active ? "bg-[#EEF4FF]" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-xs font-bold text-white">
                      {thread.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {thread.peerName}
                        </p>
                        {thread.unread > 0 && (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                            {thread.unread}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[11px] font-semibold text-[#2563EB]">
                        {thread.itemTitle}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{lastMsg?.text}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Conversation */}
          <section className="flex flex-col justify-between md:col-span-8">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-bold text-slate-900">{activeThread.peerName}</h2>
                <p className="text-xs text-slate-500">
                  {activeThread.itemTitle} • {activeThread.meta}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/orders")}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                View Booking
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAFE] p-5">
              {activeThread.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === "me" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                      msg.sender === "me"
                        ? "bg-[#2563EB] text-white"
                        : "border border-slate-200 bg-white text-slate-800"
                    }`}
                  >
                    <p>{msg.text}</p>
                    <p
                      className={`mt-1 text-[10px] ${
                        msg.sender === "me" ? "text-blue-100" : "text-slate-400"
                      }`}
                    >
                      {msg.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSend}
              className="flex items-center gap-2.5 border-t border-slate-100 bg-white p-4"
            >
              <input
                type="text"
                maxLength={250}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message about pickup time or gate..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Send
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
