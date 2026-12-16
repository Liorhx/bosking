"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const isLiveSupabase = Boolean(supabase);

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleGoogleLogin() {
    setError("");
    setLoading(true);

    if (!supabase) {
      // Local preview fallback before .env.local keys are configured
      localStorage.setItem(
        "bosking_demo_user",
        JSON.stringify({
          email: "demo@bosking.in",
          fullName: "Aarav Mehta",
          provider: "google_preview",
        })
      );
      router.push("/account");
      router.refresh();
      return;
    }

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/account`,
      },
    });

    if (oauthError) {
      setError(oauthError.message);
      setLoading(false);
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    const normalizedEmail = email.trim().toLowerCase();

    if (!supabase) {
      setStep("otp");
      setMessage(
        "Local Preview Mode: Enter 6-digit code 123456 to test login (add Supabase keys in .env.local for real email OTPs)."
      );
      setLoading(false);
      return;
    }

    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        shouldCreateUser: true,
      },
    });

    setLoading(false);

    if (otpError) {
      setError(otpError.message);
      return;
    }

    setStep("otp");
    setMessage(
      `A 6-digit verification code has been sent to ${normalizedEmail}.`
    );
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const normalizedEmail = email.trim().toLowerCase();
    const cleanToken = otp.replace(/\D/g, "").slice(0, 6);

    if (cleanToken.length !== 6) {
      setError("Please enter the full 6-digit OTP code.");
      setLoading(false);
      return;
    }

    if (!supabase) {
      if (cleanToken !== "123456") {
        setError("In Local Preview Mode, use test code 123456.");
        setLoading(false);
        return;
      }
      localStorage.setItem(
        "bosking_demo_user",
        JSON.stringify({
          email: normalizedEmail,
          fullName: normalizedEmail.split("@")[0],
          provider: "email_otp_preview",
        })
      );
      router.push("/account");
      router.refresh();
      return;
    }

    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: normalizedEmail,
      token: cleanToken,
      type: "email",
    });

    setLoading(false);

    if (verifyError) {
      setError(verifyError.message);
      return;
    }

    router.push("/account");
    router.refresh();
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-8 sm:px-6 sm:py-12">
      <div className="rounded-3xl border border-[#2a241d] bg-[#141210] p-5 shadow-2xl sm:p-7">
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#c8a46b]">
            Bosking Member Access
          </p>
          <h1 className="mt-2 font-display text-4xl text-[#f5efe6]">
            Login or Sign Up
          </h1>
          <p className="mt-2 text-xs text-[#a69984]">
            Passwordless access via Google or 6-Digit Email OTP. No phone
            number needed until checkout.
          </p>
        </div>

        {!isLiveSupabase && (
          <div className="mt-5 rounded-xl border border-[#c8a46b]/40 bg-[#1b160f] p-3 text-[11px] text-[#e6cfa2]">
            <strong>Preview Mode Active:</strong> Connect your free Supabase
            project in <code className="text-white">.env.local</code> for live
            Google OAuth &amp; real Email OTP delivery.
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-xs text-red-200">
            {error}
          </div>
        )}

        {message && (
          <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs text-emerald-200">
            {message}
          </div>
        )}

        {/* Google Login */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-full border border-[#3a3228] bg-[#0b0a09] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#f5efe6] transition hover:border-[#c8a46b] disabled:opacity-60"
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

        <div className="my-6 flex items-center gap-3 text-[11px] uppercase tracking-widest text-[#7c705f]">
          <div className="h-px flex-1 bg-[#2a241d]" />
          <span>Or Email 6-Digit OTP</span>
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
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#c8a46b] py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#0b0a09] transition hover:bg-[#ead09a] disabled:opacity-60"
            >
              {loading ? "Sending Code..." : "Send 6-Digit OTP"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs text-[#cbb896]">
                <KeyRound className="h-3.5 w-3.5 text-[#c8a46b]" />
                Enter 6-Digit Code sent to {email}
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
              className="w-full rounded-full bg-[#c8a46b] py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#0b0a09] transition hover:bg-[#ead09a] disabled:opacity-60"
            >
              {loading ? "Verifying..." : "Verify & Sign In"}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtp("");
                setMessage("");
                setError("");
              }}
              className="w-full text-center text-xs text-[#a69984] hover:text-[#ead09a]"
            >
              Use a different email address
            </button>
          </form>
        )}

        <div className="mt-6 flex items-center justify-center gap-2 border-t border-[#2a241d] pt-4 text-[11px] text-[#7c705f]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#c8a46b]" />
          <span>100% Passwordless · Phone collected only at checkout</span>
        </div>
      </div>

      <Link
        href="/track"
        className="mt-6 text-center text-xs text-[#a69984] hover:text-[#ead09a]"
      >
        Just checking an order? Track your shipment without logging in →
      </Link>
    </div>
  );
}
