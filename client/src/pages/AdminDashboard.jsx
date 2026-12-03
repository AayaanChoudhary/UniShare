import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getOrders } from "../utils/store.js";

const INITIAL_PENDING_STUDENTS = [
  {
    id: "stu-1",
    name: "Karanveer Gill",
    email: "karanveer.2401@sgtuniversity.org",
    department: "B.Tech CSE • 2nd Year",
    studentId: "SGT20241088",
    status: "Pending",
  },
  {
    id: "stu-2",
    name: "Mehak Kapoor",
    email: "mehak.2314@sgtuniversity.org",
    department: "Faculty of Dental Sciences",
    studentId: "SGT20230452",
    status: "Pending",
  },
  {
    id: "stu-3",
    name: "Harshvardhan Rao",
    email: "harsh.2455@sgtuniversity.org",
    department: "BBA • 1st Year",
    studentId: "SGT20250911",
    status: "Pending",
  },
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [students, setStudents] = useState(INITIAL_PENDING_STUDENTS);
  const orders = getOrders();

  const pendingCount = students.filter((s) => s.status === "Pending").length;

  const handleStudentAction = (id, status) => {
    setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem("unishare_auth");
      localStorage.removeItem("unishare_role");
    } catch {
      // Ignore storage errors
    }
    navigate("/admin/login");
  };

  return (
    <div
      className="min-h-screen bg-[#F4F7FC] text-slate-900"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="rounded-lg bg-[#0F244D] px-2.5 py-1 text-xs font-extrabold text-white">
              ADMIN
            </span>
            <span className="text-base font-extrabold tracking-tight text-[#0F244D]">
              UniShare Campus Control
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/home")}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Student View
            </button>
            <button
              type="button"
              onClick={handleLogout}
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
          Verify student IDs, monitor active campus bookings, and enforce zero-dispute policy.
        </p>

        {/* KPI Cards */}
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Verified Students</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {1420 + students.filter((s) => s.status === "Approved").length}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Pending ID Approvals</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-600">{pendingCount}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Tracked Bookings</p>
            <p className="mt-1 text-2xl font-extrabold text-[#2563EB]">{orders.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Dispute-Free Rate</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-600">99.6%</p>
          </div>
        </div>

        {/* Two Column Management */}
        <div className="mt-7 grid gap-6 lg:grid-cols-12">
          {/* Student Verification Queue */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Student ID Verification Queue</h2>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                {pendingCount} Pending
              </span>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {students.map((stu) => (
                <div
                  key={stu.id}
                  className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">{stu.name}</p>
                    <p className="text-xs text-slate-500">
                      {stu.email} • {stu.department}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      ID: {stu.studentId}
                    </p>
                  </div>

                  {stu.status === "Pending" ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStudentAction(stu.id, "Approved")}
                        className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStudentAction(stu.id, "Rejected")}
                        className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        Reject
                      </button>
                    </div>
                  ) : (
                    <span
                      className={`self-start rounded-full px-3 py-1 text-xs font-semibold sm:self-auto ${
                        stu.status === "Approved"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-600"
                      }`}
                    >
                      {stu.status}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Recent Campus Orders */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
            <h2 className="text-base font-bold text-slate-900">Recent Campus Transactions</h2>
            <div className="mt-4 space-y-3">
              {orders.slice(0, 5).map((ord) => (
                <div
                  key={ord.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">{ord.title}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {ord.peerLabel}: {ord.peerName} • {ord.location}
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
      </main>
    </div>
  );
}
