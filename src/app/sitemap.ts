import type { MetadataRoute } from "next";
import { SITE_URL } from "./seo";
import { TOOL_PATHS } from "./free-invoice/tools";

// Only the public pages.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/free-invoice`, changeFrequency: "weekly", priority: 0.9 },
    ...TOOL_PATHS.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${SITE_URL}/legal/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/legal/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
