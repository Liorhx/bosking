import os from "node:os";
import type { NextConfig } from "next";

function getLocalDevOrigins(): string[] {
  const origins = new Set<string>([
    "localhost",
    "127.0.0.1",
    "172.20.10.7",
  ]);
  try {
    const nets = os.networkInterfaces();
    for (const iface of Object.values(nets)) {
      for (const info of iface ?? []) {
        if (info.family === "IPv4" && !info.internal) {
          origins.add(info.address);
        }
      }
    }
  } catch {
    // ignore network interface lookup errors
  }
  return Array.from(origins);
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: getLocalDevOrigins(),
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2678400,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
