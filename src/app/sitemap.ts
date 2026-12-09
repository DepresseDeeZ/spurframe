import type { MetadataRoute } from "next";
import { CATEGORIES, UNIQUE_TOOLS } from "@/lib/tools/registry";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://umangraval.me/spurframe";
  const staticRoutes = [
    "",
    "/tools",
    "/recent",
    "/favorites",
    "/settings",
    "/video-studio",
    "/privacy",
    "/terms",
    "/refunds",
    "/cookies",
    "/unsubscribe",
    "/contact",
  ].map((path) => ({ url: `${base}${path}` }));

  const categoryRoutes = CATEGORIES.map((cat) => ({
    url: `${base}/category/${cat.id}`,
  }));

  const toolRoutes = UNIQUE_TOOLS.map((tool) => ({
    url: `${base}/tools/${tool.slug}`,
  }));

  return [...staticRoutes, ...categoryRoutes, ...toolRoutes];
}
