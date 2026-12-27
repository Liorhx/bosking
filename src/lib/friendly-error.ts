export type ErrorContext =
  | "checkout"
  | "payment"
  | "review"
  | "upload"
  | "auth"
  | "track"
  | "profile"
  | "general";

export interface UserFriendlyError {
  title: string;
  message: string;
  actionHint?: string;
  showRefresh: boolean;
}

const NETWORK_PATTERNS = [
  "network",
  "failed to fetch",
  "load failed",
  "connection reset",
  "err_connection",
  "timed out",
  "timeout",
  "offline",
  "econn",
];

const SESSION_PATTERNS = [
  "unauthorized",
  "sign in",
  "session",
  "jwt",
  "auth",
  "401",
  "missing_auth_code",
  "expired token",
];

const TECHNICAL_PATTERNS = [
  "schema cache",
  "permission denied",
  "supabase",
  "pgrst",
  "42501",
  "42p01",
  "23514",
  "23505",
  "42703",
  "service_role",
  "sql",
  "razorpay keys",
  "razorpay order creation failed",
  "razorpay checkout",
  "cloudinary",
  "storage bucket",
  "upload failed (5",
  "failed (50",
  "500",
  "502",
  "503",
  "unexpected",
  "syntaxerror",
  "json",
  "not configured",
];

function includesAny(text: string, patterns: string[]): boolean {
  return patterns.some((p) => text.includes(p));
}

export function formatUserError(
  rawInput: unknown,
  context: ErrorContext = "general"
): UserFriendlyError {
  const rawMessage =
    rawInput instanceof Error
      ? rawInput.message
      : typeof rawInput === "string"
        ? rawInput
        : "";
  const lower = rawMessage.toLowerCase().trim();

  if (!lower || includesAny(lower, TECHNICAL_PATTERNS)) {
    const contextMessages: Record<ErrorContext, string> = {
      checkout:
        "We hit a temporary hiccup preparing your order. Your card or UPI was not charged.",
      payment:
        "We couldn't confirm the payment screen right now. Please refresh and try again.",
      review:
        "We couldn't publish your review right now due to a temporary server issue.",
      upload:
        "We couldn't finish uploading your file right now due to a temporary server issue.",
      auth: "Sign-in ran into a temporary issue right now.",
      track: "Order tracking is temporarily busy right now.",
      profile: "We couldn't save your profile details right now.",
      general: "Something went wrong on our side right now.",
    };
    return {
      title: "Temporary Technical Issue",
      message: contextMessages[context],
      actionHint:
        "Tap Refresh Page and try again. If it continues, contact care@boskin.in.",
      showRefresh: true,
    };
  }

  if (includesAny(lower, NETWORK_PATTERNS)) {
    return {
      title: "Weak or Disconnected Internet",
      message:
        "Your connection dropped before this finished. No changes were lost.",
      actionHint:
        "Check your Wi-Fi or mobile data, then tap Refresh Page or try again.",
      showRefresh: true,
    };
  }

  if (includesAny(lower, SESSION_PATTERNS)) {
    return {
      title: "Please Refresh or Sign In",
      message: "Your sign-in session needs a quick refresh before continuing.",
      actionHint: "Tap Refresh Page or sign in again to continue.",
      showRefresh: true,
    };
  }

  // Already a friendly user-fixable validation message (e.g. phone format, clip length, coupon)
  return {
    title: "Please Check This",
    message: rawMessage,
    actionHint:
      context === "upload"
        ? "Try choosing a smaller photo or a video under 25 seconds."
        : undefined,
    showRefresh: false,
  };
}
