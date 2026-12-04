import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";

const TABS = [
  { id: "overview", label: "Overview & ID Queue" },
  { id: "users", label: "Users" },
  { id: "items", label: "Listings" },
  { id: "disputes", label: "Disputes & AI" },
  { id: "categories", label: "Categories & Audit" },
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [tab, setTab] = useState("overview");
  const [statsData, setStatsData] = useState(null);
  const [users, setUsers] = useState([]);
  const [items, setItems] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [newCategory, setNewCategory] = useState("");
  const [idModal, setIdModal] = useState({ open: false, user: null, url: "" });
  const [rejectModal, setRejectModal] = useState({ open: false, user: null, reason: "" });
  const [resolveModal, setResolveModal] = useState({ open: false, dispute: null, status: "RESOLVED", resolutionNotes: "", compensationAmt: "0", error: "" });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, uRes, iRes, dRes, cRes, aRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/users"),
        api.get("/admin/items"),
        api.get("/admin/disputes"),
        api.get("/admin/categories"),
        api.get("/admin/audit-logs"),
      ]);
      setStatsData(sRes.data);
      setUsers(uRes.data.users || []);
      setItems(iRes.data.items || []);
      setDisputes(dRes.data.disputes || []);
      setCategories(cRes.data.categories || []);
      setAuditLogs(aRes.data.logs || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load admin console.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const showTempNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2800);
  };

  const handleVerifyUser = async (userId, status, reason = "") => {
    setError("");
    try {
      const { data } = await api.patch(`/admin/users/${userId}/verify`, { status, reason });
      showTempNotice(data.message);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Verification update failed.");
    }
  };

  const handleToggleSuspend = async (user) => {
    setError("");
    try {
      const { data } = await api.patch(`/admin/users/${user.id}/suspend`, {
        isSuspended: !user.isSuspended,
      });
      showTempNotice(data.message);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Suspension update failed.");
    }
  };

  const handleModerateItem = async (item, patch) => {
    setError("");
    try {
      const { data } = await api.patch(`/admin/items/${item.id}/moderate`, patch);
      showTempNotice(data.message);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Moderation failed.");
    }
  };

  const handleRunAiDispute = async (disputeId) => {
    setError("");
    try {
      await api.post(`/ai/dispute-analyze/${disputeId}`);
      showTempNotice("✦ UniAi dispute mediation brief updated.");
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "AI analysis failed.");
    }
  };

  const handleResolveDispute = async (e) => {
    e.preventDefault();
    if (!resolveModal.dispute) return;
    setResolveModal((p) => ({ ...p, error: "" }));
    try {
      const { data } = await api.patch(`/admin/disputes/${resolveModal.dispute.id}/resolve`, {
        status: resolveModal.status,
        resolutionNotes: resolveModal.resolutionNotes,
        compensationAmt: Number(resolveModal.compensationAmt) || 0,
      });
      showTempNotice(data.message);
      setResolveModal({ open: false, dispute: null, status: "RESOLVED", resolutionNotes: "", compensationAmt: "0", error: "" });
      loadAll();
    } catch (err) {
      setResolveModal((p) => ({ ...p, error: err.response?.data?.message || "Could not resolve dispute." }));
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    setError("");
    try {
      const { data } = await api.post("/admin/categories", { name: newCategory.trim() });
      setNewCategory("");
      showTempNotice(data.message);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Could not add category.");
    }
  };

  const handleToggleCategory = async (cat) => {
    try {
      await api.patch(`/admin/categories/${cat.id}`, { isActive: !cat.isActive });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to toggle category.");
    }
  };

  const handleViewPrivateId = async (stu) => {
    if (!stu.universityIdUrl) return;
    try {
      const path = stu.universityIdUrl.replace(/^\/api/, "");
      const res = await api.get(path, { responseType: "blob" });
      const blobUrl = URL.createObjectURL(res.data);
      setIdModal({ open: true, user: stu, url: blobUrl });
    } catch {
      setError("Could not load private ID image.");
    }
  };

  const stats = statsData?.stats || {};
  const pendingStudents = users.filter((u) => u.role === "STUDENT" && u.verificationStatus === "PENDING");

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-900" style={{ fontFamily: "'Inter', sans-serif" }}>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <span className="rounded-lg bg-[#0F244D] px-2.5 py-1 text-xs font-extrabold text-white">ADMIN</span>
            <span className="text-sm font-extrabold tracking-tight text-[#0F244D] sm:text-base">
              UniShare Campus Control
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => navigate("/home")}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Student View
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/admin/login");
              }}
              className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
            >
              Log Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          SGT University Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Verify student IDs, moderate listings, resolve disputes with UniAi mediation, and inspect audit logs.
        </p>

        {notice && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
            {notice}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {/* KPI Cards */}
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Verified Students</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.approvedStudents ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Pending ID Reviews</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-600">{stats.pendingVerifications ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Active Items</p>
            <p className="mt-1 text-2xl font-extrabold text-[#2563EB]">{stats.activeItems ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Open Disputes</p>
            <p className="mt-1 text-2xl font-extrabold text-rose-600">{stats.openDisputes ?? 0}</p>
          </div>
          <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-1">
            <p className="text-xs font-medium text-slate-500">Campus GMV / Fee</p>
            <p className="mt-1 text-xl font-extrabold text-emerald-600">
              ₹{stats.totalGmv ?? 0} <span className="text-xs font-semibold text-slate-400">(₹{stats.platformCommission ?? 0})</span>
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? "bg-[#0F244D] text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mt-6 h-64 animate-pulse rounded-3xl bg-white" />
        ) : (
          <div className="mt-6">
            {tab === "overview" && (
              <div className="grid gap-6 lg:grid-cols-12">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">Student ID Verification Queue</h2>
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                      {pendingStudents.length} Pending
                    </span>
                  </div>

                  {pendingStudents.length === 0 ? (
                    <p className="mt-6 text-center text-xs text-slate-400">
                      All student ID requests have been reviewed!
                    </p>
                  ) : (
                    <div className="mt-4 divide-y divide-slate-100">
                      {pendingStudents.map((stu) => (
                        <div key={stu.id} className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center">
                          <div>
                            <p className="text-sm font-bold text-slate-900">{stu.fullName}</p>
                            <p className="text-xs text-slate-500">
                              {stu.email} • {stu.department || "Student"}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                              ID: {stu.studentId || "N/A"}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {stu.universityIdUrl && (
                              <button
                                type="button"
                                onClick={() => handleViewPrivateId(stu)}
                                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                View ID
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleVerifyUser(stu.id, "APPROVED")}
                              className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => setRejectModal({ open: true, user: stu, reason: "ID details unclear or mismatched" })}
                              className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
                  <h2 className="text-base font-bold text-slate-900">Recent Campus Bookings</h2>
                  <div className="mt-4 space-y-3">
                    {(statsData?.recentBookings || []).map((ord) => (
                      <div key={ord.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900">{ord.item?.title}</p>
                          <p className="truncate text-[11px] text-slate-500">
                            {ord.borrower?.fullName} → {ord.lender?.fullName} • ₹{ord.totalAmount}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                          {ord.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {tab === "users" && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-base font-bold text-slate-900">All Campus Accounts ({users.length})</h2>
                <div className="mt-4 divide-y divide-slate-100">
                  {users.map((u) => (
                    <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {u.fullName}{" "}
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold">{u.role}</span>
                          {u.isSuspended && (
                            <span className="ml-1.5 rounded bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                              SUSPENDED
                            </span>
                          )}
                        </p>
                        <p className="text-slate-500">
                          {u.email} • ID: {u.studentId || "—"} • Verification: <strong>{u.verificationStatus}</strong> • ★ {Number(u.avgRating).toFixed(1)}
                        </p>
                      </div>
                      {u.role !== "ADMIN" && (
                        <div className="flex flex-wrap gap-2">
                          {u.universityIdUrl && (
                            <button
                              type="button"
                              onClick={() => handleViewPrivateId(u)}
                              className="rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              View ID
                            </button>
                          )}
                          {u.verificationStatus !== "APPROVED" && (
                            <button
                              type="button"
                              onClick={() => handleVerifyUser(u.id, "APPROVED")}
                              className="rounded-xl bg-emerald-600 px-3 py-1.5 font-semibold text-white"
                            >
                              Approve ID
                            </button>
                          )}
                          {u.verificationStatus !== "REJECTED" && (
                            <button
                              type="button"
                              onClick={() => setRejectModal({ open: true, user: u, reason: "ID flagged by admin" })}
                              className="rounded-xl border border-amber-200 px-3 py-1.5 font-semibold text-amber-700"
                            >
                              Reject ID
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleSuspend(u)}
                            className={`rounded-xl px-3 py-1.5 font-semibold ${
                              u.isSuspended
                                ? "bg-blue-600 text-white"
                                : "border border-rose-200 text-rose-600 hover:bg-rose-50"
                            }`}
                          >
                            {u.isSuspended ? "Unsuspend" : "Suspend"}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "items" && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-base font-bold text-slate-900">Listing Moderation ({items.length})</h2>
                <div className="mt-4 divide-y divide-slate-100">
                  {items.map((item) => (
                    <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{item.title}</p>
                        <p className="text-slate-500">
                          {item.category} • ₹{item.price} • Owner: {item.owner?.fullName} • Reports: {item.reportCount}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleModerateItem(item, {
                              isActive: !item.isActive,
                              moderationNote: item.isActive ? "Paused during moderation check" : "Approved by Admin",
                            })
                          }
                          className="rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-[#2563EB]"
                        >
                          {item.isActive ? "Disable" : "Enable"}
                        </button>
                        {!item.isArchived && (
                          <button
                            type="button"
                            onClick={() =>
                              handleModerateItem(item, {
                                isArchived: true,
                                moderationNote: "Archived by Campus Admin",
                              })
                            }
                            className="rounded-xl border border-rose-200 px-3 py-1.5 font-semibold text-rose-600"
                          >
                            Archive
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "disputes" && (
              <div className="space-y-4">
                {disputes.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                    Zero open or historical disputes!
                  </div>
                ) : (
                  disputes.map((d) => {
                    let aiParsed = null;
                    if (d.aiAnalysis) {
                      try {
                        aiParsed = JSON.parse(d.aiAnalysis);
                      } catch {
                        aiParsed = null;
                      }
                    }
                    return (
                      <div key={d.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                                {d.issueType}
                              </span>
                              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                                {d.status}
                              </span>
                            </div>
                            <h3 className="mt-2 text-base font-bold text-slate-900">
                              {d.booking?.item?.title}
                            </h3>
                            <p className="text-xs text-slate-500">
                              Borrower: {d.booking?.borrower?.fullName} • Lender: {d.booking?.lender?.fullName}
                            </p>
                            <p className="mt-2 text-xs text-slate-700">{d.description}</p>
                            {d.textEvidence && (
                              <p className="mt-1 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600">
                                <strong>Text Evidence:</strong> {d.textEvidence}
                              </p>
                            )}
                          </div>

                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleRunAiDispute(d.id)}
                              className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                            >
                              ✦ AI Mediation Brief
                            </button>
                            {d.status !== "RESOLVED" && (
                              <button
                                type="button"
                                onClick={() =>
                                  setResolveModal({
                                    open: true,
                                    dispute: d,
                                    status: "RESOLVED",
                                    resolutionNotes: aiParsed?.recommendedAction || "",
                                    compensationAmt: String(aiParsed?.suggestedCompensationAmt ?? 0),
                                  })
                                }
                                className="rounded-xl bg-[#2563EB] px-3 py-1.5 text-xs font-bold text-white"
                              >
                                Resolve
                              </button>
                            )}
                          </div>
                        </div>

                        {aiParsed && (
                          <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 text-xs text-indigo-950">
                            <p className="font-bold">
                              ✦ UniAi Mediation ({aiParsed.severity} Severity • Suggested Compensation: ₹{aiParsed.suggestedCompensationAmt})
                            </p>
                            <p className="mt-1">{aiParsed.summary}</p>
                            <p className="mt-1 font-semibold text-indigo-800">Recommendation: {aiParsed.recommendedAction}</p>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {tab === "categories" && (
              <div className="grid gap-6 lg:grid-cols-12">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
                  <h2 className="text-base font-bold text-slate-900">Campus Categories</h2>
                  <form onSubmit={handleAddCategory} className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      placeholder="New category name..."
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                    <button type="submit" className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white">
                      Add
                    </button>
                  </form>
                  <div className="mt-4 divide-y divide-slate-100 text-xs">
                    {categories.map((c) => (
                      <div key={c.id} className="flex items-center justify-between py-2.5">
                        <span className="font-semibold text-slate-800">{c.name}</span>
                        <button
                          type="button"
                          onClick={() => handleToggleCategory(c)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            c.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {c.isActive ? "Active" : "Disabled"}
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
                  <h2 className="text-base font-bold text-slate-900">Admin Audit Log</h2>
                  <div className="mt-4 max-h-96 divide-y divide-slate-100 overflow-y-auto text-xs">
                    {auditLogs.length === 0 ? (
                      <p className="py-6 text-center text-slate-400">No admin audit actions recorded yet.</p>
                    ) : (
                      auditLogs.map((log) => (
                        <div key={log.id} className="py-2.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#0F244D]">{log.action}</span>
                            <span className="text-[11px] text-slate-400">
                              {new Date(log.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-slate-600">
                            {log.admin?.fullName} • {log.targetType} ({log.targetId.slice(0, 8)}…)
                            {log.details ? ` — ${log.details}` : ""}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Private ID Image Modal */}
      {idModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                University ID: {idModal.user?.fullName}
              </h3>
              <button
                type="button"
                onClick={() => {
                  if (idModal.url) URL.revokeObjectURL(idModal.url);
                  setIdModal({ open: false, user: null, url: "" });
                }}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <img src={idModal.url} alt="Student ID" className="mt-3 max-h-80 w-full rounded-2xl object-contain" />
          </div>
        </div>
      )}

      {/* Reject ID Reason Modal */}
      {rejectModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await handleVerifyUser(rejectModal.user.id, "REJECTED", rejectModal.reason);
              setRejectModal({ open: false, user: null, reason: "" });
            }}
            className="max-h-[90dvh] w-full max-w-sm space-y-3 overflow-y-auto rounded-3xl bg-white p-5 text-xs shadow-2xl sm:p-6"
          >
            <h3 className="text-base font-extrabold text-slate-900">
              Reject ID: {rejectModal.user?.fullName}
            </h3>
            <textarea
              rows={3}
              required
              value={rejectModal.reason}
              onChange={(e) => setRejectModal((p) => ({ ...p, reason: e.target.value }))}
              placeholder="Enter reason shown to student..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRejectModal({ open: false, user: null, reason: "" })}
                className="flex-1 rounded-xl border border-slate-200 py-2 font-bold"
              >
                Cancel
              </button>
              <button type="submit" className="flex-1 rounded-xl bg-rose-600 py-2 font-bold text-white">
                Confirm Reject
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Resolve Dispute Modal */}
      {resolveModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form onSubmit={handleResolveDispute} className="max-h-[90dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-3xl bg-white p-5 text-xs shadow-2xl sm:p-6">
            <h3 className="text-base font-extrabold text-slate-900">Resolve Dispute</h3>
            {resolveModal.error && (
              <div className="rounded-xl bg-rose-50 p-2.5 font-semibold text-rose-700">{resolveModal.error}</div>
            )}
            <select
              value={resolveModal.status}
              onChange={(e) => setResolveModal((p) => ({ ...p, status: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 p-2.5 text-sm"
            >
              <option value="UNDER_REVIEW">Mark Under Review</option>
              <option value="RESOLVED">Resolve &amp; Close Dispute</option>
            </select>
            <input
              type="number"
              min={0}
              value={resolveModal.compensationAmt}
              onChange={(e) => setResolveModal((p) => ({ ...p, compensationAmt: e.target.value }))}
              placeholder="Compensation Amount (₹)"
              className="w-full rounded-xl border border-slate-200 p-2.5 text-sm"
            />
            <textarea
              rows={3}
              required
              value={resolveModal.resolutionNotes}
              onChange={(e) => setResolveModal((p) => ({ ...p, resolutionNotes: e.target.value }))}
              placeholder="Admin resolution summary..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setResolveModal({ open: false, dispute: null, status: "RESOLVED", resolutionNotes: "", compensationAmt: "0" })}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 font-bold"
              >
                Cancel
              </button>
              <button type="submit" className="flex-1 rounded-xl bg-[#2563EB] py-2.5 font-bold text-white">
                Save Resolution
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
