"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";

const META_PIXEL_ID = "29613943321603685";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

function shouldSuppressPageView(pathname: string, search: string): boolean {
  if (pathname.startsWith("/admin") || pathname.startsWith("/auth")) {
    return true;
  }
  const params = new URLSearchParams(search);
  return (
    params.has("code") ||
    params.has("token") ||
    params.has("error_description") ||
    params.has("email") ||
    params.has("phone")
  );
}

export function MetaPixel() {
  const pathname = usePathname();
  const isInitialMount = useRef(true);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (shouldSuppressPageView(pathname, window.location.search)) {
      return;
    }
    window.fbq?.("track", "PageView");
  }, [pathname]);

  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive">
        {`
          !function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t,s)}(window, document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('set', 'autoConfig', false, '${META_PIXEL_ID}');
          fbq('init', '${META_PIXEL_ID}');
          (function(){
            var p = window.location.pathname || '';
            var q = new URLSearchParams(window.location.search || '');
            var blocked = p.indexOf('/admin') === 0 || p.indexOf('/auth') === 0 || q.has('code') || q.has('token') || q.has('error_description') || q.has('email') || q.has('phone');
            if (!blocked) {
              fbq('track', 'PageView');
            }
          })();
        `}
      </Script>
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
          alt=""
        />
      </noscript>
    </>
  );
}
