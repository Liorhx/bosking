"use client";

import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="w-full rounded-3xl border border-[#2a241d] bg-[#141210] p-6 shadow-2xl sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-red-400/40 bg-red-500/10 text-red-300">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold uppercase text-[#f5efe6]">
          Quick Refresh Needed
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#a69984] sm:text-sm">
          Something didn&apos;t load smoothly on this page — usually due to a
          brief internet drop or a stale screen. Refreshing fixes this right away.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => {
              reset();
              window.location.reload();
            }}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#c8a46b] px-6 py-2.5 text-xs font-bold uppercase tracking-[0.16em] text-[#0b0a09] transition hover:bg-[#ead09a]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Page
          </button>
          <Link
            href="/"
            className="rounded-full border border-[#2a241d] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#ead09a] hover:border-[#c8a46b]"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
