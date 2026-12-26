"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Edit3, Plus, Trash2, X } from "lucide-react";
import { formatINR } from "@/lib/constants";
import type { Product } from "@/types";

interface AdminProductsTabProps {
  products: Product[];
  loading: boolean;
  onProductsChanged: () => void;
}

const IMAGE_PRESETS = [
  { label: "Sniper 50ml", value: "/perfumes/boskin-sniper.webp" },
  { label: "Phantom 50ml", value: "/perfumes/boskin-phantom.webp" },
  { label: "Venom 50ml", value: "/perfumes/boskin-venom.webp" },
  { label: "Royal 50ml", value: "/perfumes/boskin-royal.webp" },
  { label: "Sniper 30ml", value: "/perfumes/boskin-sniper-30ml.webp" },
  { label: "Phantom 30ml", value: "/perfumes/boskin-phantom-30ml.webp" },
  { label: "Venom 30ml", value: "/perfumes/boskin-venom-30ml.webp" },
  { label: "Royal 30ml", value: "/perfumes/boskin-royal-30ml.webp" },
];

interface VariantDraft {
  id: string;
  size_ml: string;
  price_inr: string;
  compare_at_inr: string;
  stock: string;
}

function formatSizeLabel(size: string | number): string {
  const s = String(size).trim();
  return s.toLowerCase().endsWith("ml") ? s : `${s}ml`;
}

export function AdminProductsTab({
  products,
  loading,
  onProductsChanged,
}: AdminProductsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSubtitle, setEditSubtitle] = useState("");
  const [editCategory, setEditCategory] = useState("Woody Oud");
  const [editConcentration, setEditConcentration] = useState("");
  const [editLongevity, setEditLongevity] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [editVariants, setEditVariants] = useState<VariantDraft[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  const [name, setName] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState("Woody Oud");
  const [concentration, setConcentration] = useState("Extrait de Parfum (35% Oil)");
  const [longevity, setLongevity] = useState("48–72 Hours");
  const [description, setDescription] = useState("");
  const [topNotes, setTopNotes] = useState("");
  const [heartNotes, setHeartNotes] = useState("");
  const [baseNotes, setBaseNotes] = useState("");
  const [sizeMl, setSizeMl] = useState("50");
  const [priceInr, setPriceInr] = useState("799");
  const [compareAtInr, setCompareAtInr] = useState("1999");
  const [stock, setStock] = useState("100");
  const [imageUrl, setImageUrl] = useState("/perfumes/boskin-royal.webp");
  const [creating, setCreating] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const startEditing = (product: Product) => {
    setEditingId(product.id);
    setEditName(product.name);
    setEditSubtitle(product.subtitle || "");
    setEditCategory(product.category || "Woody Oud");
    setEditConcentration(product.concentration || "Extrait de Parfum (35% Oil)");
    setEditLongevity(product.longevity || "48–72 Hours");
    setEditImageUrl(product.image_url || "/perfumes/boskin-royal.webp");
    setEditVariants(
      (product.variants || []).map((v) => ({
        id: v.id,
        size_ml: v.size_ml,
        price_inr: String(v.price_inr),
        compare_at_inr: String(v.compare_at_inr ?? ""),
        stock: String(v.stock),
      }))
    );
    setFeedback(null);
  };

  const handleToggleActive = async (product: Product) => {
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: product.id,
          isActive: !product.is_active,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Failed to update visibility." });
        return;
      }
      setFeedback({
        type: "success",
        text: `${product.name} is now ${!product.is_active ? "active" : "hidden"}.`,
      });
      onProductsChanged();
    } catch {
      setFeedback({ type: "error", text: "Network error toggling product visibility." });
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setSavingEdit(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId,
          name: editName.trim(),
          subtitle: editSubtitle.trim(),
          category: editCategory,
          concentration: editConcentration.trim(),
          longevity: editLongevity.trim(),
          imageUrl: editImageUrl.trim(),
          variants: editVariants.map((v) => ({
            id: v.id,
            price_inr: Number(v.price_inr) || 0,
            compare_at_inr: v.compare_at_inr ? Number(v.compare_at_inr) : null,
            stock: Number(v.stock) || 0,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Failed to save product." });
        return;
      }
      setEditingId(null);
      setFeedback({ type: "success", text: `${editName} updated and storefront cache refreshed.` });
      onProductsChanged();
    } catch {
      setFeedback({ type: "error", text: "Network error updating product." });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!window.confirm(`Delete ${product.name}? This will remove it from catalog.`)) {
      return;
    }
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/products", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: product.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Could not delete product." });
        return;
      }
      if (editingId === product.id) setEditingId(null);
      setFeedback({ type: "success", text: `${product.name} deleted.` });
      onProductsChanged();
    } catch {
      setFeedback({ type: "error", text: "Network error deleting product." });
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          subtitle: subtitle.trim(),
          category,
          concentration: concentration.trim(),
          longevity: longevity.trim(),
          description: description.trim(),
          topNotes: topNotes
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          heartNotes: heartNotes
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          baseNotes: baseNotes
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          sizeMl: Number(sizeMl) || 50,
          priceInr: Number(priceInr) || 799,
          compareAtInr: compareAtInr ? Number(compareAtInr) : 1999,
          stock: Number(stock) || 100,
          imageUrl: imageUrl.trim() || "/perfumes/boskin-royal.webp",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Failed to add perfume." });
        return;
      }
      setName("");
      setSubtitle("");
      setDescription("");
      setTopNotes("");
      setHeartNotes("");
      setBaseNotes("");
      setFeedback({
        type: "success",
        text: `Added ${data.product?.name ?? "perfume"} to Boskin catalog.`,
      });
      onProductsChanged();
    } catch {
      setFeedback({ type: "error", text: "Network error adding perfume." });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-current opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-base font-semibold uppercase tracking-[0.18em] text-[#d4af37]">
          Existing Catalog ({products.length})
        </h2>

        {loading ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
            Loading catalog...
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {products.map((product) => {
              const isEditing = editingId === product.id;
              const imgSrc =
                product.image_url || "/perfumes/boskin-royal.webp";
              return (
                <div
                  key={product.id}
                  className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-black">
                        <Image
                          src={imgSrc}
                          alt={product.name}
                          fill
                          sizes="64px"
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-white">
                            {product.name}
                          </h3>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              product.is_active
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-zinc-700/60 text-zinc-300"
                            }`}
                          >
                            {product.is_active ? "Active" : "Hidden"}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400">{product.subtitle}</p>
                        <p className="text-[11px] text-zinc-500">
                          {product.category} · {product.concentration} ·{" "}
                          {product.longevity}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(product)}
                        className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-white/10"
                      >
                        {product.is_active ? "Hide" : "Show"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          isEditing ? setEditingId(null) : startEditing(product)
                        }
                        className="rounded-lg border border-white/10 p-1.5 text-zinc-300 hover:border-[#d4af37] hover:text-[#d4af37]"
                        title="Edit product"
                      >
                        {isEditing ? (
                          <X className="h-4 w-4" />
                        ) : (
                          <Edit3 className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(product)}
                        className="rounded-lg border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-500/15"
                        title="Delete product"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {!isEditing ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {(product.variants || []).map((v) => (
                        <div
                          key={v.id}
                          className="flex items-center justify-between rounded-xl border border-white/5 bg-black/40 px-3 py-2 text-xs"
                        >
                          <span className="font-semibold text-[#d4af37]">
                            {formatSizeLabel(v.size_ml)}
                          </span>
                          <span className="text-white">
                            {formatINR(v.price_inr)}{" "}
                            {v.compare_at_inr ? (
                              <span className="text-zinc-500 line-through">
                                {formatINR(v.compare_at_inr)}
                              </span>
                            ) : null}
                          </span>
                          <span className="text-zinc-400">Stock: {v.stock}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <form onSubmit={handleSaveEdit} className="space-y-3 border-t border-white/10 pt-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block space-y-1 text-[11px] text-zinc-400">
                          <span>Name</span>
                          <input
                            required
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full rounded-lg border border-white/10 bg-black/60 px-3 py-2 text-xs text-white"
                          />
                        </label>
                        <label className="block space-y-1 text-[11px] text-zinc-400">
                          <span>Subtitle</span>
                          <input
                            value={editSubtitle}
                            onChange={(e) => setEditSubtitle(e.target.value)}
                            className="w-full rounded-lg border border-white/10 bg-black/60 px-3 py-2 text-xs text-white"
                          />
                        </label>
                        <label className="block space-y-1 text-[11px] text-zinc-400">
                          <span>Concentration</span>
                          <input
                            value={editConcentration}
                            onChange={(e) => setEditConcentration(e.target.value)}
                            className="w-full rounded-lg border border-white/10 bg-black/60 px-3 py-2 text-xs text-white"
                          />
                        </label>
                        <label className="block space-y-1 text-[11px] text-zinc-400">
                          <span>Longevity</span>
                          <input
                            value={editLongevity}
                            onChange={(e) => setEditLongevity(e.target.value)}
                            className="w-full rounded-lg border border-white/10 bg-black/60 px-3 py-2 text-xs text-white"
                          />
                        </label>
                        <label className="block space-y-1 text-[11px] text-zinc-400 sm:col-span-2">
                          <span>Image Path / URL</span>
                          <div className="flex gap-2">
                            <select
                              value={
                                IMAGE_PRESETS.some((p) => p.value === editImageUrl)
                                  ? editImageUrl
                                  : ""
                              }
                              onChange={(e) => {
                                if (e.target.value) setEditImageUrl(e.target.value);
                              }}
                              className="rounded-lg border border-white/10 bg-black/60 px-2.5 py-2 text-xs text-white"
                            >
                              <option value="">Custom</option>
                              {IMAGE_PRESETS.map((preset) => (
                                <option key={preset.value} value={preset.value}>
                                  {preset.label}
                                </option>
                              ))}
                            </select>
                            <input
                              value={editImageUrl}
                              onChange={(e) => setEditImageUrl(e.target.value)}
                              className="flex-1 rounded-lg border border-white/10 bg-black/60 px-3 py-2 text-xs text-white"
                            />
                          </div>
                        </label>
                      </div>

                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                          Variants
                        </p>
                        {editVariants.map((variant, idx) => (
                          <div
                            key={variant.id}
                            className="grid grid-cols-4 gap-2 rounded-lg border border-white/5 bg-black/40 p-2 text-xs"
                          >
                            <div className="flex items-center font-semibold text-[#d4af37]">
                              {formatSizeLabel(variant.size_ml)}
                            </div>
                            <input
                              type="number"
                              value={variant.price_inr}
                              onChange={(e) => {
                                const next = [...editVariants];
                                next[idx] = { ...variant, price_inr: e.target.value };
                                setEditVariants(next);
                              }}
                              placeholder="Price"
                              className="rounded border border-white/10 bg-zinc-900 px-2 py-1 text-white"
                            />
                            <input
                              type="number"
                              value={variant.compare_at_inr}
                              onChange={(e) => {
                                const next = [...editVariants];
                                next[idx] = {
                                  ...variant,
                                  compare_at_inr: e.target.value,
                                };
                                setEditVariants(next);
                              }}
                              placeholder="MRP"
                              className="rounded border border-white/10 bg-zinc-900 px-2 py-1 text-white"
                            />
                            <input
                              type="number"
                              value={variant.stock}
                              onChange={(e) => {
                                const next = [...editVariants];
                                next[idx] = { ...variant, stock: e.target.value };
                                setEditVariants(next);
                              }}
                              placeholder="Stock"
                              className="rounded border border-white/10 bg-zinc-900 px-2 py-1 text-white"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={savingEdit}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4af37] px-4 py-1.5 text-xs font-bold text-black disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {savingEdit ? "Saving..." : "Save Changes"}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <form
        onSubmit={handleCreateProduct}
        className="rounded-2xl border border-white/10 bg-zinc-900/70 p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Plus className="h-4 w-4 text-[#d4af37]" />
          <h3 className="text-base font-semibold text-white">Add New Perfume</h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Perfume Name *</span>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Boskin Apex"
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Subtitle *</span>
            <input
              required
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Smoky Oud & Saffron"
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            >
              <option value="Woody Oud">Woody Oud</option>
              <option value="Fresh & Citrus">Fresh & Citrus</option>
              <option value="Amber & Spice">Amber & Spice</option>
              <option value="Smoky Leather">Smoky Leather</option>
              <option value="Sweet Gourmand">Sweet Gourmand</option>
            </select>
          </label>

          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Oil Concentration</span>
            <input
              value={concentration}
              onChange={(e) => setConcentration(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Longevity</span>
            <input
              value={longevity}
              onChange={(e) => setLongevity(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Image Preset / URL</span>
            <div className="flex gap-2">
              <select
                value={
                  IMAGE_PRESETS.some((p) => p.value === imageUrl) ? imageUrl : ""
                }
                onChange={(e) => {
                  if (e.target.value) setImageUrl(e.target.value);
                }}
                className="rounded-xl border border-white/10 bg-black/50 px-2.5 py-2.5 text-xs text-white"
              >
                <option value="">Custom</option>
                {IMAGE_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/perfumes/..."
                className="flex-1 rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
              />
            </div>
          </label>

          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Bottle Size (ml)</span>
            <input
              type="number"
              required
              value={sizeMl}
              onChange={(e) => setSizeMl(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Selling Price (₹) *</span>
            <input
              type="number"
              required
              value={priceInr}
              onChange={(e) => setPriceInr(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Compare-at MRP (₹)</span>
            <input
              type="number"
              value={compareAtInr}
              onChange={(e) => setCompareAtInr(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>

          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Stock</span>
            <input
              type="number"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Top Notes (comma separated)</span>
            <input
              value={topNotes}
              onChange={(e) => setTopNotes(e.target.value)}
              placeholder="Bergamot, Black Pepper"
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Heart Notes (comma separated)</span>
            <input
              value={heartNotes}
              onChange={(e) => setHeartNotes(e.target.value)}
              placeholder="Saffron, Rose"
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <label className="block space-y-1 text-xs text-zinc-400">
            <span>Base Notes (comma separated)</span>
            <input
              value={baseNotes}
              onChange={(e) => setBaseNotes(e.target.value)}
              placeholder="Oud, Ambergris, Musk"
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
          <label className="block space-y-1 text-xs text-zinc-400 sm:col-span-2">
            <span>Description</span>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short luxury scent profile..."
              className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-sm text-white"
            />
          </label>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-3">
            <div className="relative h-12 w-12 overflow-hidden rounded-xl border border-white/10 bg-black">
              <Image
                src={imageUrl || "/perfumes/boskin-royal.webp"}
                alt="Preview"
                fill
                sizes="48px"
                unoptimized
                className="object-cover"
              />
            </div>
            <span className="text-xs text-zinc-400">Image Preview</span>
          </div>
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-xl bg-[#d4af37] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-black hover:bg-[#e5c158] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {creating ? "Publishing..." : "Publish Perfume"}
          </button>
        </div>
      </form>
    </div>
  );
}
