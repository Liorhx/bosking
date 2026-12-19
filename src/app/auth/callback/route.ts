import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { fetchGooglePhoneNumber } from "@/lib/google-people";
import { syncUserProfile } from "@/lib/profile-sync";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next") || "/account";
  const next = rawNext.startsWith("/") ? rawNext : "/account";

  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocalEnv = process.env.NODE_ENV === "development";
  const redirectBase =
    !isLocalEnv && forwardedHost ? `https://${forwardedHost}` : origin;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!code || !url || !key) {
    return NextResponse.redirect(
      `${redirectBase}/login?error=missing_auth_code`
    );
  }

  const response = NextResponse.redirect(`${redirectBase}${next}`);

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(
      `${redirectBase}/login?error=${encodeURIComponent(error.message)}`
    );
  }

  if (data.user) {
    const googlePhone = await fetchGooglePhoneNumber(
      data.session?.provider_token
    );
    await syncUserProfile(data.user, googlePhone);
  }

  return response;
}
