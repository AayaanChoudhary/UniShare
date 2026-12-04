import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../api/axios.js";
import Navbar from "../components/Navbar.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function Chat() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, socket } = useAuth();

  const [threads, setThreads] = useState([]);
  const [activeId, setActiveId] = useState(searchParams.get("bookingId") || "");
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [safetyTip, setSafetyTip] = useState("");
  const [loadingAi, setLoadingAi] = useState(false);
  const [mobileShowChat, setMobileShowChat] = useState(Boolean(searchParams.get("bookingId")));

  const bottomRef = useRef(null);

  const loadThreads = useCallback(async () => {
    setLoadingThreads(true);
    try {
      const { data } = await api.get("/chat/threads");
      const list = data.threads || [];
      setThreads(list);
      setActiveId((prev) => prev || list[0]?.bookingId || "");
    } catch {
      setThreads([]);
    } finally {
      setLoadingThreads(false);
    }
  }, []);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  const loadMessages = useCallback(async (bookingId) => {
    if (!bookingId) return;
    try {
      const { data } = await api.get(`/chat/${bookingId}`);
      setMessages(data.messages || []);
      setThreads((prev) =>
        prev.map((t) => (t.bookingId === bookingId ? { ...t, unreadCount: 0 } : t))
      );
      setAiSuggestions([]);
      setSafetyTip("");
    } catch {
      setMessages([]);
    }
  }, []);

  useEffect(() => {
    if (!activeId) return;
    loadMessages(activeId);
    if (!socket) return undefined;
    socket.emit("join_booking", activeId);
    const rejoin = () => socket.emit("join_booking", activeId);
    socket.on("connect", rejoin);
    return () => socket.off("connect", rejoin);
  }, [activeId, loadMessages, socket]);

  useEffect(() => {
    if (!socket) return undefined;
    const onReceive = (msg) => {
      if (msg.bookingId === activeId) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
      setThreads((prev) =>
        prev.map((t) =>
          t.bookingId === msg.bookingId
            ? {
                ...t,
                lastMessage: msg,
                unreadCount:
                  msg.bookingId === activeId || msg.senderId === user?.id
                    ? 0
                    : (t.unreadCount || 0) + 1,
              }
            : t
        )
      );
    };
    socket.on("receive_message", onReceive);
    return () => socket.off("receive_message", onReceive);
  }, [socket, activeId, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const activeThread = threads.find((t) => t.bookingId === activeId) || threads[0] || null;

  const handleSelectThread = (bookingId) => {
    setActiveId(bookingId);
    setMobileShowChat(true);
    setSearchParams({ bookingId });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeThread) return;
    setDraft("");
    try {
      const { data } = await api.post(`/chat/${activeThread.bookingId}`, { content: text });
      setMessages((prev) =>
        prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message]
      );
      setThreads((prev) =>
        prev.map((t) =>
          t.bookingId === activeThread.bookingId ? { ...t, lastMessage: data.message } : t
        )
      );
    } catch {
      // restore draft if send fails
      setDraft(text);
    }
  };

  const handleFetchAiSuggestions = async () => {
    if (!activeThread || loadingAi) return;
    setLoadingAi(true);
    try {
      const { data } = await api.post("/ai/chat-suggest", { bookingId: activeThread.bookingId });
      setAiSuggestions(data.replies || []);
      setSafetyTip(data.safetyTip || "");
    } catch {
      // ignore
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFD] text-slate-900" style={{ fontFamily: "'Inter', sans-serif" }}>
      <Navbar title="Booking Messages" />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {loadingThreads ? (
          <div className="h-[68vh] animate-pulse rounded-3xl border border-slate-200 bg-white" />
        ) : threads.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <h1 className="text-lg font-extrabold text-slate-900">No booking conversations yet</h1>
            <p className="mt-1 text-xs text-slate-500">
              Booking chats automatically open once you request or lend an item on UniShare.
            </p>
            <button
              type="button"
              onClick={() => navigate("/explore")}
              className="mt-4 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white"
            >
              Explore Campus Gear
            </button>
          </div>
        ) : (
          <div className="grid h-[calc(100dvh-7.5rem)] min-h-[460px] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm md:h-[74vh] md:grid-cols-12">
            {/* Thread List */}
            <aside
              className={`${
                mobileShowChat ? "hidden md:flex" : "flex"
              } flex-col overflow-hidden border-b border-slate-100 md:col-span-4 md:border-r md:border-b-0`}
            >
              <div className="border-b border-slate-100 px-4 py-3.5">
                <h1 className="text-sm font-extrabold text-slate-900">Campus Conversations</h1>
              </div>
              <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
                {threads.map((thread) => {
                  const active = thread.bookingId === activeThread?.bookingId;
                  return (
                    <button
                      key={thread.bookingId}
                      type="button"
                      onClick={() => handleSelectThread(thread.bookingId)}
                      className={`flex w-full items-start gap-3 p-4 text-left transition ${
                        active ? "bg-[#EEF4FF]" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-xs font-bold text-white">
                        {thread.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-bold text-slate-900">{thread.peer?.fullName}</p>
                          {thread.unreadCount > 0 && (
                            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                              {thread.unreadCount}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[11px] font-semibold text-[#2563EB]">{thread.item?.title}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {thread.lastMessage?.content || `${thread.status} • Tap to coordinate meetup`}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Active Conversation */}
            <section
              className={`${
                mobileShowChat ? "flex" : "hidden md:flex"
              } flex-col justify-between overflow-hidden md:col-span-8`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5 sm:py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    className="shrink-0 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 md:hidden"
                  >
                    ← Chats
                  </button>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-slate-900">{activeThread?.peer?.fullName}</h2>
                    <p className="truncate text-xs text-slate-500">
                      {activeThread?.item?.title} • {activeThread?.item?.pickupLocation} •{" "}
                      <span className="font-semibold text-[#2563EB]">{activeThread?.status}</span>
                      {activeThread?.pickupPin ? ` • Pickup PIN: ${activeThread.pickupPin}` : ""}
                      {activeThread?.returnPin ? ` • Return PIN: ${activeThread.returnPin}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleFetchAiSuggestions}
                    disabled={loadingAi}
                    className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    {loadingAi ? "Thinking..." : "✦ AI Smart Replies"}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/orders")}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    View Booking
                  </button>
                </div>
              </div>

              {safetyTip && (
                <div className="border-b border-indigo-100 bg-indigo-50/70 px-5 py-2 text-[11px] font-medium text-indigo-900">
                  ✦ <span className="font-bold">Meetup Safety Tip:</span> {safetyTip}
                </div>
              )}

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[#F8FAFE] p-4 sm:p-5">
                {messages.length === 0 ? (
                  <p className="py-12 text-center text-xs text-slate-400">
                    No messages yet—say hi or tap &ldquo;✦ AI Smart Replies&rdquo; to coordinate pickup!
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.senderId === user?.id;
                    return (
                      <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-2xs ${
                            isMe ? "bg-[#2563EB] text-white" : "border border-slate-200 bg-white text-slate-800"
                          }`}
                        >
                          <p>{msg.content}</p>
                          <p className={`mt-1 text-[10px] ${isMe ? "text-blue-100" : "text-slate-400"}`}>
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {aiSuggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 border-t border-slate-100 bg-slate-50 px-4 py-2.5">
                  {aiSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setDraft(s)}
                      className="rounded-full border border-indigo-200 bg-white px-3 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50"
                    >
                      ✦ {s}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-slate-100 bg-white p-3 sm:gap-2.5 sm:p-4">
                <input
                  type="text"
                  maxLength={500}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type a message about pickup time or campus gate..."
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#2563EB] focus:bg-white focus:outline-none sm:px-4"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] sm:px-5"
                >
                  Send
                </button>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
