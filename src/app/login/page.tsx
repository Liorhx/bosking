"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowRight, KeyRound, Mail } from "lucide-react";
import { UserAlertBanner } from "@/components/UserAlertBanner";
import { formatUserError, type UserFriendlyError } from "@/lib/friendly-error";
import { createClient } from "@/lib/supabase/client";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackError = searchParams.get("error");
  const rawRedirect = searchParams.get("redirect") || "/account";
  const nextPath = rawRedirect.startsWith("/") ? rawRedirect : "/account";

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<UserFriendlyError | null>(
    callbackError
      ? formatUserError(decodeURIComponent(callbackError), "auth")
      : null
  );

  async function handleGoogleLogin() {
    setError(null);
    setLoading(true);

    const supabase = createClient();
    if (!supabase) {
      setError(formatUserError("not configured", "auth"));
      setLoading(false);
      return;
    }

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          nextPath
        )}`,
        scopes:
          "openid email profile https://www.googleapis.com/auth/user.phonenumbers.read",
      },
    });

    if (oauthError) {
      setError(formatUserError(oauthError.message, "auth"));
      setLoading(false);
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage("");
    setLoading(true);

    const supabase = createClient();
    if (!supabase) {
      setError(formatUserError("not configured", "auth"));
      setLoading(false);
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        shouldCreateUser: true,
      },
    });

    setLoading(false);

    if (otpError) {
      setError(formatUserError(otpError.message, "auth"));
      return;
    }

    setStep("otp");
    setMessage(`6-digit code sent to ${normalizedEmail}.`);
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    if (!supabase) {
      setError(formatUserError("not configured", "auth"));
      setLoading(false);
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const cleanToken = otp.replace(/\D/g, "").slice(0, 6);

    if (cleanToken.length !== 6) {
      setError(formatUserError("Enter the 6-digit code.", "auth"));
      setLoading(false);
      return;
    }

    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: normalizedEmail,
      token: cleanToken,
      type: "email",
    });

    if (verifyError) {
      setLoading(false);
      setError(formatUserError(verifyError.message, "auth"));
      return;
    }

    await fetch("/api/auth/sync-profile", { method: "POST" }).catch(() => {});
    setLoading(false);

    router.push(nextPath);
    router.refresh();
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-8 sm:px-6 sm:py-12">
      <div className="rounded-3xl border border-[#2a241d] bg-[#141210] p-5 shadow-2xl sm:p-7">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-[#f5efe6]">
            Sign In
          </h1>
          <p className="mt-1.5 text-xs text-[#a69984]">
            Continue with Google or enter your email for a 6-digit code.
          </p>
        </div>

        <div className="mt-4">
          <UserAlertBanner
            variant="inline"
            error={error}
            onDismiss={() => setError(null)}
          />
        </div>

        {message && (
          <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs text-emerald-200">
            {message}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-full border border-[#3a3228] bg-[#0b0a09] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#f5efe6] transition hover:border-[#c8a46b] disabled:opacity-60"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24">
            <path
              fill="#EA4335"
              d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.39 0 3.39 2.64 1.44 6.51l3.66 2.84C5.96 6.77 8.73 5 12 5z"
            />
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-1.99 3.72-4.92 3.72-8.69z"
            />
            <path
              fill="#FBBC05"
              d="M5.1 14.65A7.19 7.19 0 0 1 4.72 12c0-.92.16-1.81.38-2.65L1.44 6.51A11.97 11.97 0 0 0 0 12c0 1.93.46 3.75 1.44 5.49l3.66-2.84z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.7-2.87c-1.08.72-2.45 1.16-4.23 1.16-3.27 0-6.04-2.2-7.03-5.16L1.44 17.49C3.39 21.36 7.39 24 12 24z"
            />
          </svg>
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-widest text-[#7c705f]">
          <div className="h-px flex-1 bg-[#2a241d]" />
          <span>Or Email OTP</span>
          <div className="h-px flex-1 bg-[#2a241d]" />
        </div>

        {step === "email" ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs text-[#cbb896]">
                <Mail className="h-3.5 w-3.5 text-[#c8a46b]" />
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-4 py-3 text-sm text-[#f5efe6] focus:border-[#c8a46b] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#c8a46b] py-3 text-xs font-bold uppercase tracking-[0.18em] text-[#0b0a09] transition hover:bg-[#ead09a] disabled:opacity-60"
            >
              {loading ? "Sending..." : "Send 6-Digit Code"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs text-[#cbb896]">
                <KeyRound className="h-3.5 w-3.5 text-[#c8a46b]" />
                Code sent to {email}
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="••••••"
                className="w-full rounded-xl border border-[#2a241d] bg-[#0b0a09] px-4 py-3 text-center font-mono text-2xl tracking-[0.45em] text-[#ead09a] focus:border-[#c8a46b] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#c8a46b] py-3 text-xs font-bold uppercase tracking-[0.18em] text-[#0b0a09] transition hover:bg-[#ead09a] disabled:opacity-60"
            >
              {loading ? "Verifying..." : "Verify & Sign In"}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtp("");
                setMessage("");
                setError(null);
              }}
              className="w-full text-center text-xs text-[#a69984] hover:text-[#ead09a]"
            >
              Change email
            </button>
          </form>
        )}
      </div>

      <Link
        href="/track"
        className="mt-5 text-center text-xs text-[#a69984] hover:text-[#ead09a]"
      >
        Track an order without signing in →
      </Link>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-12 text-center text-xs text-[#a69984]">
          Loading...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
