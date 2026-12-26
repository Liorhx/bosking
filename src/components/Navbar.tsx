"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Menu,
  Package,
  PackageSearch,
  Phone,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { OfferCountdownBar } from "@/components/OfferCountdownBar";
import { UserAvatar } from "@/components/UserAvatar";
import { createClient } from "@/lib/supabase/client";

interface NavUser {
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
}

function extractNavUser(
  user: {
    email?: string | null;
    user_metadata?: Record<string, unknown>;
  } | null
): NavUser | null {
  if (!user) return null;
  const meta = user.user_metadata || {};
  return {
    email: user.email || "",
    fullName:
      (meta.full_name as string) ||
      (meta.name as string) ||
      null,
    avatarUrl:
      (meta.avatar_url as string) ||
      (meta.picture as string) ||
      null,
  };
}

export function Navbar() {
  const { totalItems, openCart } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [navUser, setNavUser] = useState<NavUser | null>(null);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setNavUser(extractNavUser(data.session?.user ?? null));
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_e, session) => {
        setNavUser(extractNavUser(session?.user ?? null));
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const firstName =
    navUser?.fullName?.trim().split(/\s+/)[0] ||
    navUser?.email?.split("@")[0] ||
    "Account";

  return (
    <header className="sticky top-0 z-40 border-b border-[#2a241d] bg-[#0b0a09]/95 backdrop-blur-md">
      <OfferCountdownBar />

      <div className="mx-auto flex max-w-7xl items-center justify-between px-3 py-2.5 sm:px-6 sm:py-3">
        <Link
          href="/"
          className="font-display text-xl font-bold tracking-[0.26em] text-[#ead09a] sm:text-2xl sm:tracking-[0.32em]"
        >
          BOSKIN
        </Link>

        <nav className="hidden items-center gap-6 text-xs font-medium uppercase tracking-[0.15em] text-[#d6cbb8] md:flex">
          <Link href="/#collection" className="transition hover:text-[#ead09a]">
            Perfumes
          </Link>
          <Link
            href="/#trio-collection"
            className="transition hover:text-[#ead09a]"
          >
            Build 3-Pack
          </Link>
          <Link
            href="/bulk-order"
            className="flex items-center gap-1.5 transition hover:text-[#ead09a]"
          >
            <Package className="h-3.5 w-3.5 text-[#c8a46b]" />
            Bulk Order
          </Link>
          <Link
            href="/track"
            className="flex items-center gap-1.5 transition hover:text-[#ead09a]"
          >
            <PackageSearch className="h-3.5 w-3.5 text-[#c8a46b]" />
            Track Order
          </Link>
          <Link
            href="/contact"
            className="flex items-center gap-1.5 transition hover:text-[#ead09a]"
          >
            <Phone className="h-3.5 w-3.5 text-[#c8a46b]" />
            Contact
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href={navUser ? "/account" : "/login"}
            aria-label={navUser ? "My Account" : "Sign In"}
            className={`flex items-center gap-2 rounded-full border border-[#2a241d] bg-[#141210] text-xs font-medium text-[#ead09a] transition hover:border-[#c8a46b] ${
              navUser
                ? "p-1 sm:py-1 sm:pr-3.5 sm:pl-1.5"
                : "px-2.5 py-1.5 sm:px-4 sm:py-2"
            }`}
          >
            {navUser ? (
              <>
                <UserAvatar
                  avatarUrl={navUser.avatarUrl}
                  fullName={navUser.fullName}
                  email={navUser.email}
                  size="sm"
                />
                <span className="hidden max-w-24 truncate sm:inline">
                  {firstName}
                </span>
              </>
            ) : (
              <>
                <User className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign In</span>
              </>
            )}
          </Link>

          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.94 }}
            onClick={openCart}
            className="relative flex items-center gap-1.5 rounded-full bg-[#c8a46b] px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#0b0a09] transition hover:bg-[#ead09a] sm:px-4 sm:py-2"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Bag</span>
            {totalItems > 0 && (
              <span className="rounded-full bg-[#0b0a09] px-1.5 py-0.5 text-[10px] font-bold text-[#ead09a]">
                {totalItems}
              </span>
            )}
          </motion.button>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="rounded-lg border border-[#2a241d] p-1.5 text-[#ead09a] md:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-[#2a241d] bg-[#110f0d] md:hidden"
          >
            <div className="flex flex-col gap-2 px-4 py-3 text-sm text-[#e6dccb]">
              <Link
                href="/#collection"
                onClick={() => setMobileOpen(false)}
                className="py-1 hover:text-[#ead09a]"
              >
                Perfumes
              </Link>
              <Link
                href="/#trio-collection"
                onClick={() => setMobileOpen(false)}
                className="py-1 hover:text-[#ead09a]"
              >
                Build 3-Pack
              </Link>
              <Link
                href="/bulk-order"
                onClick={() => setMobileOpen(false)}
                className="py-1 hover:text-[#ead09a]"
              >
                Bulk Order
              </Link>
              <Link
                href="/track"
                onClick={() => setMobileOpen(false)}
                className="py-1 hover:text-[#ead09a]"
              >
                Track Order
              </Link>
              <Link
                href="/contact"
                onClick={() => setMobileOpen(false)}
                className="py-1 hover:text-[#ead09a]"
              >
                Contact Us
              </Link>
              <Link
                href={navUser ? "/account" : "/login"}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 py-1 hover:text-[#ead09a]"
              >
                {navUser && (
                  <UserAvatar
                    avatarUrl={navUser.avatarUrl}
                    fullName={navUser.fullName}
                    email={navUser.email}
                    size="sm"
                  />
                )}
                <span>{navUser ? `Account (${firstName})` : "Sign In"}</span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
