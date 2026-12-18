import type { MetadataRoute } from "next";
import { SITE_URL } from "./seo";

// Keep crawlers out of the signed-in app, the customer portal and API paths.
const PRIVATE = [
  "/accountant", "/admin", "/api", "/approvals", "/banking", "/bot", "/common", "/crm", "/home", "/import",
  "/inventory", "/item", "/organisation/", "/organization-list", "/payroll", "/portal", "/print", "/profile",
  "/purchase", "/reports", "/sales", "/settings", "/tally", "/team", "/time", "/wealth",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
