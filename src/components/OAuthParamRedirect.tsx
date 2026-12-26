"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function OAuthParamRedirect() {
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    if (code) {
      router.replace(`/auth/callback?code=${encodeURIComponent(code)}&next=/account`);
      return;
    }
    const err = params.get("error_description") || params.get("error");
    if (err) {
      router.replace(`/login?error=${encodeURIComponent(err)}`);
    }
  }, [router]);

  return null;
}
