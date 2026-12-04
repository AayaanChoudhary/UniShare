import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios.js";
import ItemCard from "../components/ItemCard.jsx";
import Navbar from "../components/Navbar.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function Profile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, refreshUser } = useAuth();

  const isOwnProfile = !id || id === "me" || id === currentUser?.id;
  const targetId = isOwnProfile ? "me" : id;

  const [profile, setProfile] = useState(null);
  const [items, setItems] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [aiTrust, setAiTrust] = useState(null);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    fullName: "",
    phone: "",
    department: "",
    academicYear: "",
    studentId: "",
    bio: "",
  });
  const [idFile, setIdFile] = useState(null);
  const [idPreviewUrl, setIdPreviewUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const [profRes, trustRes] = await Promise.all([
        api.get(`/auth/users/${targetId}`),
        api.get(`/ai/trust-summary/${targetId}`),
      ]);
      const u = profRes.data.user;
      setProfile(u);
      setItems(profRes.data.items || []);
      setReviews(profRes.data.reviews || []);
      setAiTrust(trustRes.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }, [targetId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (!isOwnProfile || !profile) return;
    setDraft({
      fullName: currentUser?.fullName || profile.fullName || "",
      phone: currentUser?.phone || "",
      department: currentUser?.department || profile.department || "",
      academicYear: currentUser?.academicYear || profile.academicYear || "",
      studentId: currentUser?.studentId || profile.studentId || "",
      bio: currentUser?.bio || profile.bio || "",
    });
  }, [isOwnProfile, profile, currentUser]);

  // Securely fetch private ID document image with auth token
  useEffect(() => {
    let objectUrl = "";
    const idUrl = currentUser?.universityIdUrl;
    if (isOwnProfile && idUrl?.startsWith("/api/auth/id-document/")) {
      api
        .get(idUrl.replace(/^\/api/, ""), { responseType: "blob" })
        .then((res) => {
          objectUrl = URL.createObjectURL(res.data);
          setIdPreviewUrl(objectUrl);
        })
        .catch(() => {});
    } else if (isOwnProfile && idUrl?.startsWith("http")) {
      setIdPreviewUrl(idUrl);
    }
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [isOwnProfile, currentUser?.universityIdUrl]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.patch("/auth/me", draft);
      await refreshUser();
      await loadProfile();
      setEditing(false);
      setNotice("Profile updated!");
      setTimeout(() => setNotice(""), 2500);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleUploadId = async (e) => {
    e.preventDefault();
    if (!idFile) return;
    setError("");
    setUploadingId(true);
    try {
      const fd = new FormData();
      fd.append("idDocument", idFile);
      const { data } = await api.post("/auth/upload-id", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await refreshUser();
      setIdFile(null);
      setNotice(data.message);
      setTimeout(() => setNotice(""), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "ID upload failed.");
    } finally {
      setUploadingId(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFD]">
        <Navbar />
        <div className="mx-auto max-w-5xl p-8">
          <div className="h-72 animate-pulse rounded-3xl bg-white" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#F8FAFD]">
        <Navbar />
        <div className="mx-auto max-w-3xl p-10 text-center text-sm text-slate-500">
          {error || "Profile not found."}
        </div>
      </div>
    );
  }

  const displayUser = isOwnProfile && currentUser ? { ...profile, ...currentUser } : profile;

  return (
    <div className="min-h-screen bg-[#F8FAFD] text-slate-900" style={{ fontFamily: "'Inter', sans-serif" }}>
      <Navbar title={isOwnProfile ? "My Profile" : displayUser.fullName} />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-7 sm:px-6">
        {notice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
            {notice}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {/* Hero Profile Card */}
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#0F244D] via-[#1D4ED8] to-[#4338CA] px-4 py-5 text-white sm:px-6 sm:py-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-white/30 bg-white/15 text-xl font-extrabold sm:h-16 sm:w-16 sm:text-2xl">
                  {(displayUser.fullName || "S").slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl font-extrabold">{displayUser.fullName}</h1>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        displayUser.verificationStatus === "APPROVED"
                          ? "bg-emerald-400 text-slate-950"
                          : displayUser.verificationStatus === "REJECTED"
                          ? "bg-rose-400 text-slate-950"
                          : "bg-amber-300 text-slate-950"
                      }`}
                    >
                      {displayUser.verificationStatus === "APPROVED"
                        ? "✓ Verified Student"
                        : `ID ${displayUser.verificationStatus}`}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-blue-100">
                    {displayUser.university} • {displayUser.department || "Department not set"}
                    {displayUser.academicYear ? ` • ${displayUser.academicYear}` : ""}
                  </p>
                </div>
              </div>

              {isOwnProfile && (
                <button
                  type="button"
                  onClick={() => setEditing((p) => !p)}
                  className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#0F244D] hover:bg-blue-50"
                >
                  {editing ? "Cancel Edit" : "Edit Profile"}
                </button>
              )}
            </div>
          </div>

          <div className="p-4 sm:p-6">
            <p className="text-sm text-slate-600">
              {displayUser.bio || "No campus bio added yet."}
            </p>

            {/* Trust Stats */}
            <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-slate-100 bg-slate-50 p-3 text-center sm:gap-4 sm:p-4">
              <div>
                <p className="text-lg font-extrabold text-slate-900 sm:text-2xl">
                  {Number(displayUser.avgRating ?? 5).toFixed(1)} <span className="text-amber-400">★</span>
                </p>
                <p className="text-xs text-slate-500">Peer Rating</p>
              </div>
              <div className="border-x border-slate-200">
                <p className="text-2xl font-extrabold text-[#2563EB]">{displayUser.completedCount || 0}</p>
                <p className="text-xs text-slate-500">Completed Rentals</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-emerald-600">
                  {Math.round(displayUser.onTimeReturnRate ?? 100)}%
                </p>
                <p className="text-xs text-slate-500">On-Time Returns</p>
              </div>
            </div>

            {/* AI Trust Summary */}
            {aiTrust && (
              <div className="mt-5 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-indigo-900">✦ AI Trust Profile: {aiTrust.badge}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                    {aiTrust.aiPowered ? "UniAi Analyzed" : "Trust Metrics"}
                  </span>
                </div>
                <p className="mt-1.5 text-slate-700">{aiTrust.summary}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(aiTrust.highlights || []).map((h) => (
                    <span key={h} className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-800">
                      ✓ {h}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Edit Form */}
            {editing && isOwnProfile && (
              <form onSubmit={handleSaveProfile} className="mt-6 grid gap-3 border-t border-slate-100 pt-5 text-xs sm:grid-cols-2">
                <div>
                  <label className="font-bold text-slate-700">Full Name</label>
                  <input
                    type="text"
                    required
                    value={draft.fullName}
                    onChange={(e) => setDraft((p) => ({ ...p, fullName: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Phone (10 digits)</label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={draft.phone}
                    onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value.replace(/\D/g, "").slice(0, 10) }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Department</label>
                  <input
                    type="text"
                    value={draft.department}
                    onChange={(e) => setDraft((p) => ({ ...p, department: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Academic Year</label>
                  <input
                    type="text"
                    value={draft.academicYear}
                    onChange={(e) => setDraft((p) => ({ ...p, academicYear: e.target.value }))}
                    placeholder="e.g. 3rd Year"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Student ID / Roll No.</label>
                  <input
                    type="text"
                    value={draft.studentId}
                    onChange={(e) => setDraft((p) => ({ ...p, studentId: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Bio</label>
                  <input
                    type="text"
                    maxLength={300}
                    value={draft.bio}
                    onChange={(e) => setDraft((p) => ({ ...p, bio: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-[#2563EB] px-5 py-2.5 font-bold text-white hover:bg-[#1D4ED8]"
                  >
                    {saving ? "Saving..." : "Save Profile Changes"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Private University ID Verification Box (Own Profile) */}
        {isOwnProfile && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  University ID Document Verification
                </h2>
                <p className="text-xs text-slate-500">
                  Required before booking or listing items. Stored privately and visible only to Campus Admins.
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                Status: {displayUser.verificationStatus}
              </span>
            </div>

            {displayUser.idRejectionReason && displayUser.verificationStatus === "REJECTED" && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                Admin note: {displayUser.idRejectionReason}
              </div>
            )}

            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
              {idPreviewUrl && (
                <img
                  src={idPreviewUrl}
                  alt="Uploaded University ID"
                  className="h-28 w-full max-w-[11rem] rounded-xl border border-slate-200 object-cover sm:w-44"
                />
              )}

              <form onSubmit={handleUploadId} className="flex min-w-0 flex-1 flex-wrap items-center gap-3 text-xs">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setIdFile(e.target.files?.[0] || null)}
                  className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 sm:w-auto"
                />
                <button
                  type="submit"
                  disabled={!idFile || uploadingId}
                  className="w-full rounded-xl bg-[#2563EB] px-4 py-2.5 font-bold text-white hover:bg-[#1D4ED8] disabled:opacity-50 sm:w-auto"
                >
                  {uploadingId ? "Uploading..." : idPreviewUrl ? "Re-Upload ID Card" : "Upload ID Card"}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Reviews & Listings */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
            <h2 className="text-base font-extrabold text-slate-900">
              Peer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="mt-4 text-xs text-slate-400">No reviews yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {reviews.map((rev) => (
                  <div key={rev.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{rev.reviewer?.fullName}</span>
                      <span className="font-bold text-amber-500">{"★".repeat(rev.rating)}</span>
                    </div>
                    {rev.booking?.item?.title && (
                      <p className="mt-0.5 text-[11px] font-semibold text-[#2563EB]">{rev.booking.item.title}</p>
                    )}
                    <p className="mt-1.5 text-slate-600">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-7">
            <h2 className="mb-3 text-base font-extrabold text-slate-900">
              Active Campus Listings ({items.length})
            </h2>
            {items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                No active listings right now.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {items.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={{ ...item, owner: displayUser }}
                    onClick={() => navigate(`/items/${item.id}`)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
