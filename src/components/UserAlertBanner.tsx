"use client";

import { AlertCircle, RefreshCw, X } from "lucide-react";
import type { UserFriendlyError } from "@/lib/friendly-error";

interface UserAlertBannerProps {
  error: UserFriendlyError | null;
  onDismiss: () => void;
  variant?: "floating" | "inline";
}

export function UserAlertBanner({
  error,
  onDismiss,
  variant = "floating",
}: UserAlertBannerProps) {
  if (!error) return null;

  if (variant === "inline") {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-500/45 bg-red-950/50 p-3.5 text-xs text-red-100"
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
            <div className="space-y-1">
              <p className="font-semibold text-white">{error.title}</p>
              <p className="text-red-100/90">{error.message}</p>
              {error.actionHint && (
                <p className="text-[11px] text-red-200/80">{error.actionHint}</p>
              )}
              {error.showRefresh && (
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-white/20"
                >
                  <RefreshCw className="h-3 w-3" />
                  Refresh Page
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close message"
            className="rounded-md p-1 text-red-200/70 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed bottom-4 left-1/2 z-50 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 rounded-2xl border border-red-400/50 bg-[#1a1110]/95 p-4 text-xs text-red-100 shadow-[0_18px_50px_rgba(0,0,0,0.85)] backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-white">{error.title}</p>
            <p className="leading-relaxed text-red-100/95">{error.message}</p>
            {error.actionHint && (
              <p className="text-[11px] leading-relaxed text-[#ead09a]">
                {error.actionHint}
              </p>
            )}
            {error.showRefresh && (
              <div className="pt-1.5">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#c8a46b] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0b0a09] transition hover:bg-[#ead09a]"
                >
                  <RefreshCw className="h-3 w-3" />
                  Refresh Page
                </button>
              </div>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error"
          className="rounded-full p-1 text-red-200/75 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
