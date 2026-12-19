"use client";

import { useState } from "react";
import { Mail, MessageCircle, Package, Phone, Send } from "lucide-react";
import {
  SUPPORT_EMAIL,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_PHONE_RAW,
  SUPPORT_WHATSAPP_URL,
} from "@/lib/constants";

const SCENTS = ["Sniper", "Phantom", "Venom", "Royal", "Mixed Set"];

export default function BulkOrderPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [quantity, setQuantity] = useState("25–50 Bottles");
  const [selectedScents, setSelectedScents] = useState<string[]>(["Sniper", "Royal"]);
  const [notes, setNotes] = useState("");

  function toggleScent(scent: string) {
    setSelectedScents((prev) =>
      prev.includes(scent) ? prev.filter((s) => s !== scent) : [...prev, scent]
    );
  }

  function handleWhatsAppSubmit(e: React.FormEvent) {
    e.preventDefault();
    const message = [
      "Hi Boskin, I would like a Bulk Order quote:",
      `Name / Company: ${name || "Not provided"}`,
      `Phone: ${phone || "Not provided"}`,
      `Quantity: ${quantity}`,
      `Fragrances: ${selectedScents.join(", ") || "Any"}`,
      notes ? `Notes: ${notes}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    window.open(
      `https://wa.me/91${SUPPORT_PHONE_RAW}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-10">
      <div className="border-b border-[#2a241d] pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#c8a46b]">
          Weddings · Corporate · Events
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold uppercase text-[#f5efe6] sm:text-4xl">
          Bulk Orders
        </h1>
        <p className="mt-1.5 max-w-2xl text-xs text-[#a69984] sm:text-sm">
          Special pricing on orders of 10+ bottles (50ml) for wedding favors,
          corporate gifting, and retail partners.
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleWhatsAppSubmit}
          className="space-y-4 rounded-2xl border border-[#2a241d] bg-[#141210] p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[#ead09a]">
            <Package className="h-4 w-4" />
            <span>Request Bulk Quote</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs text-[#cbb896]">
                Your Name / Company *
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav / Studio Events"
                className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-[#cbb896]">
                Phone Number *
              </label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#cbb896]">
              Estimated Quantity
            </label>
            <select
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
            >
              <option value="10–25 Bottles">10–25 Bottles</option>
              <option value="25–50 Bottles">25–50 Bottles</option>
              <option value="50–100 Bottles">50–100 Bottles</option>
              <option value="100+ Bottles">100+ Bottles</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#cbb896]">
              Preferred Fragrances
            </label>
            <div className="flex flex-wrap gap-2">
              {SCENTS.map((scent) => {
                const active = selectedScents.includes(scent);
                return (
                  <button
                    key={scent}
                    type="button"
                    onClick={() => toggleScent(scent)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "border-[#c8a46b] bg-[#c8a46b]/15 text-[#ead09a]"
                        : "border-[#2a241d] bg-[#0b0a09] text-[#a69984]"
                    }`}
                  >
                    {scent}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#cbb896]">
              Delivery City / Notes
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Event date, city, custom gift wrapping..."
              className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-3.5 py-2.5 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#c8a46b] py-3 text-xs font-bold uppercase tracking-[0.18em] text-[#0b0a09] transition hover:bg-[#ead09a]"
          >
            <Send className="h-4 w-4" />
            Send Inquiry on WhatsApp
          </button>
        </form>

        <aside className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-[#2a241d] bg-[#141210] p-5">
            <h2 className="font-display text-xl font-bold uppercase text-[#ead09a]">
              Direct Bulk Desk
            </h2>
            <p className="mt-1.5 text-xs text-[#a69984]">
              Need an urgent quote for weddings or corporate gifting? Reach us
              directly:
            </p>

            <div className="mt-4 space-y-3 text-xs">
              <a
                href={SUPPORT_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-950/25 px-4 py-3 font-semibold text-emerald-300 transition hover:bg-emerald-950/45"
              >
                <span className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4" />
                  Chat on WhatsApp
                </span>
                <span>{SUPPORT_PHONE_DISPLAY}</span>
              </a>

              <a
                href={`tel:+91${SUPPORT_PHONE_RAW}`}
                className="flex items-center justify-between rounded-xl border border-[#2a241d] bg-[#0b0a09] px-4 py-3 text-[#f5efe6] transition hover:border-[#c8a46b]"
              >
                <span className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-[#c8a46b]" />
                  Call Us
                </span>
                <span>{SUPPORT_PHONE_DISPLAY}</span>
              </a>

              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                  "Bulk Order Inquiry - Boskin"
                )}`}
                className="flex items-center justify-between rounded-xl border border-[#2a241d] bg-[#0b0a09] px-4 py-3 text-[#f5efe6] transition hover:border-[#c8a46b]"
              >
                <span className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[#c8a46b]" />
                  Email
                </span>
                <span>{SUPPORT_EMAIL}</span>
              </a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
