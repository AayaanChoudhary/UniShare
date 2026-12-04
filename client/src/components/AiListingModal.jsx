import React, { useEffect, useRef, useState } from "react";
import api, { resolveMediaUrl } from "../api/axios.js";

const DEFAULT_CATEGORIES = [
  "Electronics",
  "Exam Essentials",
  "Lab & Engineering",
  "Campus Utility",
  "Books & Notes",
  "Sports & Fitness",
  "Musical Instruments",
];

const CONDITIONS = ["Mint", "Like new", "Good", "Fair"];

export default function AiListingModal({
  isOpen,
  onClose,
  onSaved,
  initialItem = null,
  categories = DEFAULT_CATEGORIES,
}) {
  const categoryOptions = categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES;
  const fileInputRef = useRef(null);
  const isEditing = Boolean(initialItem?.id);

  const [form, setForm] = useState({
    title: "",
    category: categoryOptions[0],
    condition: "Like new",
    pickupLocation: "",
    description: "",
    pricingType: "DAILY",
    price: "50",
    securityDeposit: "0",
    tags: "",
  });

  const [aiNotes, setAiNotes] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [keepImages, setKeepImages] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMeta, setAiMeta] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    setAiMeta(null);
    setAiNotes("");
    setSelectedFile(null);

    if (initialItem) {
      setForm({
        title: initialItem.title || "",
        category: initialItem.category || categoryOptions[0],
        condition: initialItem.condition || "Like new",
        pickupLocation: initialItem.pickupLocation || "",
        description: initialItem.description || "",
        pricingType: initialItem.pricingType || "DAILY",
        price: String(initialItem.price ?? 50),
        securityDeposit: String(initialItem.securityDeposit ?? 0),
        tags: Array.isArray(initialItem.tags) ? initialItem.tags.join(", ") : "",
      });
      setKeepImages(initialItem.images || []);
      setPreviewUrl(initialItem.images?.[0] ? resolveMediaUrl(initialItem.images[0]) : "");
    } else {
      setForm({
        title: "",
        category: categoryOptions[0],
        condition: "Like new",
        pickupLocation: "",
        description: "",
        pricingType: "DAILY",
        price: "50",
        securityDeposit: "0",
        tags: "",
      });
      setKeepImages([]);
      setPreviewUrl("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialItem?.id]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image (JPG, PNG, WebP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be under 5 MB.");
      return;
    }
    setError("");
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(typeof reader.result === "string" ? reader.result : "");
    reader.readAsDataURL(file);
  };

  const handleGenerateAiDraft = async () => {
    if (!selectedFile && !aiNotes.trim() && !form.title.trim()) {
      setError("Upload an item photo or enter quick notes (e.g. 'Casio calculator mint condition') first.");
      return;
    }
    setError("");
    setAiLoading(true);
    try {
      const fd = new FormData();
      if (selectedFile) fd.append("photo", selectedFile);
      fd.append("prompt", aiNotes.trim() || form.title.trim());

      const { data } = await api.post("/ai/listing-assist", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const d = data.draft;
      setForm((prev) => ({
        ...prev,
        title: d.title || prev.title,
        category: d.category || prev.category,
        condition: d.condition || prev.condition,
        description: d.description || prev.description,
        price: String(
          prev.pricingType === "HOURLY" ? d.suggestedHourlyPrice : d.suggestedDailyPrice
        ),
        securityDeposit: String(d.suggestedDeposit ?? 0),
        tags: Array.isArray(d.tags) ? d.tags.join(", ") : prev.tags,
      }));
      setAiMeta(d);
    } catch (err) {
      setError(err.response?.data?.message || "Could not generate AI draft.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.title.trim().length < 3 || form.pickupLocation.trim().length < 2) {
      setError("Please provide a valid title and campus pickup location.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("title", form.title.trim());
      fd.append("category", form.category);
      fd.append("condition", form.condition);
      fd.append("pickupLocation", form.pickupLocation.trim());
      fd.append("description", form.description.trim() || `${form.title.trim()} available on SGT campus.`);
      fd.append("pricingType", form.pricingType);
      fd.append("price", String(Math.max(0, Number(form.price) || 0)));
      fd.append("securityDeposit", String(Math.max(0, Number(form.securityDeposit) || 0)));
      fd.append("tags", form.tags);
      if (aiMeta?.pricingRationale) {
        fd.append("aiSummary", aiMeta.pricingRationale);
      }
      if (selectedFile) {
        fd.append("photos", selectedFile);
      }
      if (isEditing) {
        fd.append("keepImages", JSON.stringify(keepImages));
      }

      const { data } = isEditing
        ? await api.patch(`/items/${initialItem.id}`, fd, {
            headers: { "Content-Type": "multipart/form-data" },
          })
        : await api.post("/items", fd, {
            headers: { "Content-Type": "multipart/form-data" },
          });

      if (onSaved) onSaved(data.item, isEditing);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save listing.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-[#0F244D] to-[#1D4ED8] px-6 py-4 text-white">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase">
                ✦ UniAi Copilot
              </span>
            </div>
            <h2 className="mt-1 text-lg font-extrabold">
              {isEditing ? "Edit Listing" : "List Campus Gear in Seconds"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="max-h-[72vh] space-y-4 overflow-y-auto px-6 py-5 text-xs">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 font-semibold text-rose-700">
                {error}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Photo Upload + UniAi Auto-Fill Box */}
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-[#F5F8FF] to-[#EEF4FF] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
                  }}
                  className="flex h-28 w-full shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-indigo-200 bg-white sm:w-32"
                >
                  {previewUrl ? (
                    <img src={previewUrl} alt="Item preview" className="h-full w-full object-cover" />
                  ) : (
                    <div className="p-2 text-center text-[#2563EB]">
                      <p className="text-lg">📷</p>
                      <p className="text-[11px] font-bold">Add Photo</p>
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-[#0F244D]">
                      AI Draft Prompt (optional with photo)
                    </label>
                    {previewUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          setPreviewUrl("");
                          setKeepImages([]);
                        }}
                        className="text-[11px] font-semibold text-rose-600 hover:underline"
                      >
                        Remove photo
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    maxLength={160}
                    value={aiNotes}
                    onChange={(e) => setAiNotes(e.target.value)}
                    placeholder='e.g. "Sony noise-cancelling headphones with carry case, mint"'
                    className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateAiDraft}
                    disabled={aiLoading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60"
                  >
                    <span>{aiLoading ? "Analyzing photo & campus rates..." : "✦ Auto-Fill with UniAi"}</span>
                  </button>
                </div>
              </div>

              {aiMeta && (
                <div className="mt-3 rounded-xl border border-indigo-200/80 bg-white/90 p-3 text-[11px] text-slate-700">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-700">
                      {aiMeta.aiPowered ? "✦ UniAi Vision & Pricing Applied" : "✓ Rule-Based Draft Applied"}
                    </span>
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                      Suggested ₹{aiMeta.suggestedDailyPrice}/day
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">{aiMeta.pricingRationale}</p>
                  {aiMeta.checklist?.length > 0 && (
                    <p className="mt-1 text-slate-500">
                      <span className="font-semibold text-slate-700">Checklist:</span> {aiMeta.checklist.join(" • ")}
                    </p>
                  )}
                  {aiMeta.safetyWarning && (
                    <p className="mt-1 font-semibold text-amber-700">⚠ {aiMeta.safetyWarning}</p>
                  )}
                </div>
              )}
            </div>

            {/* Listing Form Fields */}
            <div>
              <label className="block font-bold text-slate-700">Item Title *</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={80}
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Casio fx-991EX ClassWiz Calculator"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none"
                >
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700">Condition *</label>
                <select
                  value={form.condition}
                  onChange={(e) => setForm((p) => ({ ...p, condition: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none"
                >
                  {CONDITIONS.map((cond) => (
                    <option key={cond} value={cond}>
                      {cond}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700">Campus Pickup Location *</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={form.pickupLocation}
                onChange={(e) => setForm((p) => ({ ...p, pickupLocation: e.target.value }))}
                placeholder="e.g. Block C Hostel, Ground Floor"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block font-bold text-slate-700">Description *</label>
                <span className="text-[11px] text-slate-400">{form.description.length}/600</span>
              </div>
              <textarea
                rows={3}
                required
                minLength={5}
                maxLength={600}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Included accessories, battery health, or care instructions..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600">Pricing Model</label>
                <select
                  value={form.pricingType}
                  onChange={(e) => setForm((p) => ({ ...p, pricingType: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800"
                >
                  <option value="DAILY">Per Day (24h)</option>
                  <option value="HOURLY">Per Hour</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">
                  Price (₹)
                </label>
                <input
                  type="number"
                  min={5}
                  max={5000}
                  value={form.price}
                  onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">
                  Deposit (₹, optional)
                </label>
                <input
                  type="number"
                  min={0}
                  max={20000}
                  value={form.securityDeposit}
                  onChange={(e) => setForm((p) => ({ ...p, securityDeposit: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700">Search Tags (comma-separated)</label>
              <input
                type="text"
                value={form.tags}
                onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
                placeholder="e.g. exam, casio, calculator, engineering"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-slate-100 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-xl bg-[#2563EB] py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              {submitting ? "Saving..." : isEditing ? "Save Changes" : "Publish Listing"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
