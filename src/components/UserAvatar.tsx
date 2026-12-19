"use client";

import Image from "next/image";
import { useState } from "react";

export function getInitials(
  fullName?: string | null,
  email?: string | null
): string {
  const cleaned = fullName?.trim();
  if (cleaned) {
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    if (parts.length === 1 && parts[0].length > 0) {
      return parts[0][0].toUpperCase();
    }
  }

  const localPart = email?.split("@")[0]?.trim() || "";
  if (localPart) {
    const emailParts = localPart.split(/[._-]+/).filter(Boolean);
    if (emailParts.length >= 2) {
      return `${emailParts[0][0]}${emailParts[emailParts.length - 1][0]}`.toUpperCase();
    }
    return localPart[0].toUpperCase();
  }

  return "B";
}

export function UserAvatar({
  avatarUrl,
  fullName,
  email,
  size = "sm",
}: {
  avatarUrl?: string | null;
  fullName?: string | null;
  email?: string | null;
  size?: "sm" | "lg";
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const initials = getInitials(fullName, email);

  const dims =
    size === "lg" ? "h-12 w-12 text-base" : "h-6 w-6 text-[10px]";

  if (avatarUrl && !imgFailed) {
    return (
      <Image
        src={avatarUrl}
        alt={fullName || email || "User avatar"}
        width={size === "lg" ? 48 : 24}
        height={size === "lg" ? 48 : 24}
        onError={() => setImgFailed(true)}
        className={`${dims} shrink-0 rounded-full border border-[#c8a46b]/70 object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={`${dims} inline-flex shrink-0 items-center justify-center rounded-full border border-[#c8a46b]/70 bg-[#c8a46b]/20 font-bold tracking-wider text-[#ead09a]`}
    >
      {initials}
    </span>
  );
}
