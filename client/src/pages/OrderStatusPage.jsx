import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";
import Navbar from "../components/Navbar.jsx";
import PinConditionModal from "../components/PinConditionModal.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const STEPS = ["REQUESTED", "APPROVED", "ACTIVE", "RETURNED"];
const STEP_LABELS = {
  REQUESTED: "Requested",
  APPROVED: "Approved",
  ACTIVE: "In Use",
  RETURNED: "Returned",
};

const STATUS_BADGE_STYLES = {
  REQUESTED: "bg-amber-50 text-amber-700",
  APPROVED: "bg-blue-50 text-blue-700",
  ACTIVE: "bg-emerald-50 text-emerald-700",
  OVERDUE: "bg-rose-100 text-rose-700",
  RETURNED: "bg-slate-100 text-slate-700",
  CANCELLED: "bg-rose-50 text-rose-600",
  DISPUTED: "bg-purple-100 text-purple-700",
};

function StepTracker({ status }) {
  const mapped = status === "OVERDUE" ? "ACTIVE" : status;
  const activeIndex = Math.max(0, STEPS.indexOf(mapped));

  return (
    <div className="mt-5">
      <div className="grid grid-cols-4 items-center">
        {STEPS.map((key, idx) => {
          const isCompleted = idx < activeIndex || status === "RETURNED";
          const isCurrent = idx === activeIndex && status !== "RETURNED" && status !== "CANCELLED";

          return (
            <div key={key} className="relative flex flex-col items-center">
              {idx > 0 && (
                <div
                  className={`absolute top-3.5 right-1/2 h-0.5 w-full -translate-y-1/2 ${
                    idx <= activeIndex ? "bg-[#2563EB]" : "bg-slate-200"
                  }`}
                />
              )}
              <div
                className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                  isCompleted || isCurrent ? "bg-[#2563EB] text-white" : "bg-slate-100 text-slate-500"
                } ${isCurrent ? "ring-4 ring-blue-100" : ""}`}
              >
                {isCompleted ? "✓" : idx + 1}
              </div>
              <span className={`mt-1.5 text-center text-[10px] font-medium sm:text-[11px] ${isCurrent ? "font-bold text-slate-900" : "text-slate-500"}`}>
                {STEP_LABELS[key]}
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
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState("borrowing");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Modals state
  const [pinModal, setPinModal] = useState({ open: false, mode: "pickup", booking: null });
  const [disputeModal, setDisputeModal] = useState({ open: false, booking: null, issueType: "DAMAGED", description: "", textEvidence: "", error: "" });
  const [reviewModal, setReviewModal] = useState({ open: false, booking: null, rating: 5, comment: "", error: "" });
  const [extModal, setExtModal] = useState({ open: false, booking: null, extraHours: 2, error: "" });

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/bookings");
      setBookings(data.bookings || []);
    } catch {
      setError("Could not load bookings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const showTempNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3200);
  };

  const visibleOrders = useMemo(() => {
    return bookings.filter((b) =>
      activeTab === "borrowing" ? b.borrowerId === user?.id : b.lenderId === user?.id
    );
  }, [bookings, activeTab, user?.id]);

  const handleBookingAction = async (bookingId, action, payload = {}) => {
    setError("");
    try {
      const { data } = await api.patch(`/bookings/${bookingId}/${action}`, payload);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? data.booking : b)));
      showTempNotice(data.message || "Booking updated.");
    } catch (err) {
      setError(err.response?.data?.message || "Action failed.");
    }
  };

  const handleExtensionSubmit = async (e) => {
    e.preventDefault();
    if (!extModal.booking) return;
    setExtModal((p) => ({ ...p, error: "" }));
    try {
      const { data } = await api.post(`/bookings/${extModal.booking.id}/extensions`, {
        extraHours: extModal.extraHours,
      });
      showTempNotice(data.message);
      setExtModal({ open: false, booking: null, extraHours: 2, error: "" });
      loadBookings();
    } catch (err) {
      setExtModal((p) => ({ ...p, error: err.response?.data?.message || "Could not request extension." }));
    }
  };

  const handleExtensionRespond = async (bookingId, extId, action) => {
    setError("");
    try {
      const { data } = await api.patch(`/bookings/${bookingId}/extensions/${extId}`, { action });
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? data.booking : b)));
      showTempNotice(data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Could not process extension.");
    }
  };

  const handleDisputeSubmit = async (e) => {
    e.preventDefault();
    if (!disputeModal.booking) return;
    setDisputeModal((p) => ({ ...p, error: "" }));
    try {
      const { data } = await api.post("/disputes", {
        bookingId: disputeModal.booking.id,
        issueType: disputeModal.issueType,
        description: disputeModal.description,
        textEvidence: disputeModal.textEvidence,
      });
      showTempNotice(data.message);
      setDisputeModal({ open: false, booking: null, issueType: "DAMAGED", description: "", textEvidence: "", error: "" });
      loadBookings();
    } catch (err) {
      setDisputeModal((p) => ({ ...p, error: err.response?.data?.message || "Could not submit dispute." }));
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewModal.booking) return;
    setReviewModal((p) => ({ ...p, error: "" }));
    try {
      const { data } = await api.post("/disputes/reviews", {
        bookingId: reviewModal.booking.id,
        rating: reviewModal.rating,
        comment: reviewModal.comment,
      });
      showTempNotice(data.message);
      setReviewModal({ open: false, booking: null, rating: 5, comment: "", error: "" });
      loadBookings();
    } catch (err) {
      setReviewModal((p) => ({ ...p, error: err.response?.data?.message || "Could not submit review." }));
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFD] text-slate-900" style={{ fontFamily: "'Inter', sans-serif" }}>
      <Navbar title="Order Status" />

      <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Order status</h1>
            <p className="mt-1 text-sm text-slate-500">
              Track every booking from request to PIN handover, AI condition report, and peer review.
            </p>
          </div>
        </div>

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

        <div className="mt-5 inline-flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("borrowing")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
              activeTab === "borrowing" ? "bg-[#2563EB] text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Borrowing ({bookings.filter((b) => b.borrowerId === user?.id).length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("lending")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
              activeTab === "lending" ? "bg-[#2563EB] text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Lending ({bookings.filter((b) => b.lenderId === user?.id).length})
          </button>
        </div>

        {loading ? (
          <div className="mt-5 space-y-4">
            {[1, 2].map((k) => (
              <div key={k} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No {activeTab} transactions yet.
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {visibleOrders.map((order) => {
              const isBorrower = order.borrowerId === user?.id;
              const peer = isBorrower ? order.lender : order.borrower;
              const alreadyReviewed = (order.reviews || []).some((r) => r.reviewerId === user?.id);
              const pendingExt = (order.extensions || []).find((e) => e.status === "PENDING");
              const aiReport = order.aiConditionReportParsed;

              return (
                <div key={order.id} className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2.5 sm:gap-4">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">{order.item?.title}</h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {isBorrower ? "Owner" : "Borrower"}:{" "}
                        <button
                          type="button"
                          onClick={() => peer?.id && navigate(`/profile/${peer.id}`)}
                          className="font-semibold text-[#2563EB] hover:underline"
                        >
                          {peer?.fullName}
                        </button>{" "}
                        • {order.item?.pickupLocation}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {order.durationHours}h slot:{" "}
                        {new Date(order.startTime).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })} →{" "}
                        {new Date(order.endTime).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        STATUS_BADGE_STYLES[order.status] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>

                  {!["CANCELLED", "DISPUTED"].includes(order.status) && <StepTracker status={order.status} />}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center gap-4">
                      <span>
                        <span className="text-slate-500">Rent </span>
                        <span className="font-semibold text-slate-800">₹{order.rentalAmount}</span>
                      </span>
                      <span>
                        <span className="text-slate-500">Fee (10%) </span>
                        <span className="font-semibold text-slate-800">₹{order.commissionAmount}</span>
                      </span>
                      <span>
                        <span className="text-slate-500">Total </span>
                        <span className="font-bold text-slate-900">₹{order.totalAmount}</span>
                      </span>
                    </div>

                    {isBorrower && order.status === "APPROVED" && (
                      <span className="rounded-lg bg-[#2563EB] px-3 py-1 font-mono text-xs font-bold text-white">
                        Pickup PIN: {order.pickupPin}
                      </span>
                    )}
                    {isBorrower && ["ACTIVE", "OVERDUE"].includes(order.status) && (
                      <span className="rounded-lg bg-emerald-600 px-3 py-1 font-mono text-xs font-bold text-white">
                        Return PIN: {order.returnPin}
                      </span>
                    )}
                  </div>

                  {/* Condition Reports & AI Diff */}
                  {(order.pickupConditionNotes || order.returnConditionNotes || aiReport) && (
                    <div className="mt-3 space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs">
                      {order.pickupConditionNotes && (
                        <p className="text-slate-600">
                          <span className="font-bold text-slate-800">Pickup Report:</span> {order.pickupConditionNotes}
                        </p>
                      )}
                      {order.returnConditionNotes && (
                        <p className="text-slate-600">
                          <span className="font-bold text-slate-800">Return Report:</span> {order.returnConditionNotes}
                        </p>
                      )}
                      {aiReport && (
                        <div className="mt-1 rounded-lg border border-indigo-100 bg-indigo-50/80 px-2.5 py-2 text-[11px] text-indigo-900">
                          <span className="font-bold">
                            ✦ AI Condition Score: {aiReport.integrityScore ?? "—"}/100 ({aiReport.status || "CHECKED"})
                          </span>{" "}
                          — {aiReport.summary}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Pending Extension Banner */}
                  {pendingExt && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs">
                      <span className="font-semibold text-amber-900">
                        Extension requested until {new Date(pendingExt.requestedEndTime).toLocaleString()} (+₹{pendingExt.extraCharge})
                      </span>
                      {!isBorrower && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleExtensionRespond(order.id, pendingExt.id, "APPROVED")}
                            className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExtensionRespond(order.id, pendingExt.id, "REJECTED")}
                            className="rounded-lg border border-rose-200 bg-white px-3 py-1 font-bold text-rose-600"
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    {isBorrower ? (
                      <>
                        {["ACTIVE", "OVERDUE"].includes(order.status) && !pendingExt && (
                          <button
                            type="button"
                            onClick={() => setExtModal({ open: true, booking: order, extraHours: 2 })}
                            className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Request Extension
                          </button>
                        )}
                        {["REQUESTED", "APPROVED"].includes(order.status) && (
                          <button
                            type="button"
                            onClick={() => handleBookingAction(order.id, "cancel")}
                            className="rounded-xl border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            Cancel
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        {order.status === "REQUESTED" && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleBookingAction(order.id, "approve")}
                              className="rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                            >
                              Approve Request
                            </button>
                            <button
                              type="button"
                              onClick={() => handleBookingAction(order.id, "decline")}
                              className="rounded-xl border border-rose-200 px-3.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                            >
                              Decline
                            </button>
                          </>
                        )}
                        {order.status === "APPROVED" && (
                          <button
                            type="button"
                            onClick={() => setPinModal({ open: true, mode: "pickup", booking: order })}
                            className="rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                          >
                            Confirm Pickup (PIN)
                          </button>
                        )}
                        {["ACTIVE", "OVERDUE"].includes(order.status) && (
                          <button
                            type="button"
                            onClick={() => setPinModal({ open: true, mode: "return", booking: order })}
                            className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            Confirm Return (PIN)
                          </button>
                        )}
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => navigate(`/chat?bookingId=${order.id}`)}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Chat
                    </button>

                    {["ACTIVE", "OVERDUE", "RETURNED"].includes(order.status) && !order.dispute && (
                      <button
                        type="button"
                        onClick={() =>
                          setDisputeModal({
                            open: true,
                            booking: order,
                            issueType: "DAMAGED",
                            description: "",
                            textEvidence: "",
                          })
                        }
                        className="rounded-xl border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        Report Dispute
                      </button>
                    )}

                    {order.status === "RETURNED" && !alreadyReviewed && (
                      <button
                        type="button"
                        onClick={() => setReviewModal({ open: true, booking: order, rating: 5, comment: "" })}
                        className="rounded-xl bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-600"
                      >
                        ★ Leave Review
                      </button>
                    )}

                    {order.dispute && (
                      <span className="rounded-xl bg-purple-50 px-3 py-1.5 text-xs font-bold text-purple-700">
                        Dispute: {order.dispute.status}
                        {order.dispute.resolutionNotes ? ` (${order.dispute.resolutionNotes})` : ""}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <PinConditionModal
        isOpen={pinModal.open}
        mode={pinModal.mode}
        booking={pinModal.booking}
        onClose={() => setPinModal({ open: false, mode: "pickup", booking: null })}
        onConfirmed={(res) => {
          showTempNotice(res.message);
          loadBookings();
        }}
      />

      {/* Extension Modal */}
      {extModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form onSubmit={handleExtensionSubmit} className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <h3 className="text-base font-extrabold text-slate-900">Request Time Extension</h3>
            <p className="mt-1 text-xs text-slate-500">{extModal.booking?.item?.title}</p>
            {extModal.error && (
              <div className="mt-3 rounded-xl bg-rose-50 p-2.5 text-xs font-semibold text-rose-700">{extModal.error}</div>
            )}
            <div className="mt-4 grid grid-cols-4 gap-2">
              {[2, 4, 6, 24].map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => setExtModal((p) => ({ ...p, extraHours: hrs }))}
                  className={`rounded-xl py-2 text-xs font-bold ${
                    extModal.extraHours === hrs ? "bg-[#2563EB] text-white" : "border border-slate-200 bg-slate-50"
                  }`}
                >
                  +{hrs}h
                </button>
              ))}
            </div>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setExtModal({ open: false, booking: null, extraHours: 2, error: "" })}
                className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button type="submit" className="flex-1 rounded-xl bg-[#2563EB] py-2 text-xs font-bold text-white">
                Send Request
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Dispute Modal */}
      {disputeModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form onSubmit={handleDisputeSubmit} className="max-h-[90dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-3xl bg-white p-5 text-xs shadow-2xl sm:p-6">
            <h3 className="text-base font-extrabold text-slate-900">Report Booking Issue</h3>
            {disputeModal.error && (
              <div className="rounded-xl bg-rose-50 p-2.5 font-semibold text-rose-700">{disputeModal.error}</div>
            )}
            <select
              value={disputeModal.issueType}
              onChange={(e) => setDisputeModal((p) => ({ ...p, issueType: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 p-2.5 text-sm"
            >
              <option value="DAMAGED">Item Damaged</option>
              <option value="LOST">Item Lost / Missing Parts</option>
              <option value="NOT_RETURNED">Not Returned On Time</option>
              <option value="OTHER">Other Issue</option>
            </select>
            <textarea
              rows={3}
              required
              minLength={10}
              value={disputeModal.description}
              onChange={(e) => setDisputeModal((p) => ({ ...p, description: e.target.value }))}
              placeholder="Describe what happened..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
            <textarea
              rows={2}
              value={disputeModal.textEvidence}
              onChange={(e) => setDisputeModal((p) => ({ ...p, textEvidence: e.target.value }))}
              placeholder="Text evidence (chat timestamps, condition discrepancies, meetup notes)..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs"
            />
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDisputeModal({ open: false, booking: null, issueType: "DAMAGED", description: "", textEvidence: "", error: "" })}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 font-bold"
              >
                Cancel
              </button>
              <button type="submit" className="flex-1 rounded-xl bg-rose-600 py-2.5 font-bold text-white">
                Submit Dispute
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Review Modal */}
      {reviewModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form onSubmit={handleReviewSubmit} className="max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-3xl bg-white p-5 text-xs shadow-2xl sm:p-6">
            <h3 className="text-base font-extrabold text-slate-900">Rate Your Campus Experience</h3>
            {reviewModal.error && (
              <div className="rounded-xl bg-rose-50 p-2.5 font-semibold text-rose-700">{reviewModal.error}</div>
            )}
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewModal((p) => ({ ...p, rating: star }))}
                  className={`text-2xl ${star <= reviewModal.rating ? "text-amber-400" : "text-slate-300"}`}
                >
                  ★
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              required
              minLength={3}
              value={reviewModal.comment}
              onChange={(e) => setReviewModal((p) => ({ ...p, comment: e.target.value }))}
              placeholder="How was the punctuality, condition, and handover?"
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setReviewModal({ open: false, booking: null, rating: 5, comment: "", error: "" })}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 font-bold"
              >
                Cancel
              </button>
              <button type="submit" className="flex-1 rounded-xl bg-[#2563EB] py-2.5 font-bold text-white">
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
