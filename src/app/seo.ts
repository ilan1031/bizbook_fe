// Search-engine settings shared by the public pages, sitemap.xml and robots.txt.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://bizbook.abielan.in").replace(/\/+$/, "");

export const ORGANIZATION = {
  "@type": "Organization",
  "@id": "https://www.abielan.in/#organization",
  name: "Abielan Technology",
  alternateName: ["Abielan", "Abielan Tech"],
  url: "https://www.abielan.in/",
  sameAs: [
    "https://www.linkedin.com/company/abielan-technology",
    "https://www.instagram.com/abielantech",
    "https://github.com/abielan-technology",
    "https://www.youtube.com/@abielantech",
    "https://www.crunchbase.com/organization/abielan-technology",
    "https://clutch.co/profile/abielan-technology",
  ],
  brand: [
    { "@type": "Brand", name: "Abielan", url: "https://www.abielan.in/" },
    { "@type": "Brand", name: "BizBooks", url: "https://bizbook.abielan.in" },
    { "@type": "Brand", name: "Amai", url: "https://amai.abielan.in" },
  ],
};

// Metadata for one public page: title, description, canonical address and share-card tags.
export function pageMetadata(path: string, title: string, description: string, keywords: string[]) {
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    keywords,
    alternates: { canonical: path },
    robots: { index: true, follow: true },
    openGraph: { type: "website" as const, url: path, siteName: "BizBooks", locale: "en_IN", title, description },
    twitter: { card: "summary_large_image" as const, title, description },
  };
}

// JSON-LD for a <script> tag; "<" is escaped so text can never close the tag.
export const jsonLd = (graph: object[]) => JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
