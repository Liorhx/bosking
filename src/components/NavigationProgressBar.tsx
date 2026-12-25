"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function NavigationProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navigating, setNavigating] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const clearTimer = window.setTimeout(() => {
      setNavigating(false);
    }, 0);
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    return () => window.clearTimeout(clearTimer);
  }, [pathname, searchParams]);

  useEffect(() => {
    function handleDocumentClick(e: MouseEvent) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      if (anchor.target === "_blank") return;

      // Skip pure same-page hash jumps like "/#collection" when already on "/"
      const [targetPath] = href.split("#");
      const currentFull = `${window.location.pathname}${window.location.search}`;
      if (
        (targetPath === "" || targetPath === window.location.pathname) &&
        href.includes("#")
      ) {
        return;
      }
      if (href === currentFull) return;

      setNavigating(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setNavigating(false), 8000);
    }

    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (!navigating) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-0 right-0 left-0 z-[100] h-1 overflow-hidden bg-[#1a150f]"
    >
      <div
        style={{ animation: "boskinBar 0.9s ease-in-out infinite" }}
        className="h-full w-2/3 bg-gradient-to-r from-[#c8a46b] via-[#fff2d4] to-[#c8a46b] shadow-[0_0_12px_#ead09a]"
      />
    </div>
  );
}
