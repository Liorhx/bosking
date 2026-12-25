import type { MetadataRoute } from "next";
import { getSeoSiteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSeoSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/products/", "/bulk-order", "/contact", "/track"],
        disallow: ["/admin", "/api/", "/account", "/checkout", "/auth/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
