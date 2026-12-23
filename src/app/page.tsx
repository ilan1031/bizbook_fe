import LandingEntry from "../components/landing/LandingEntry";
import { LANDING_FAQ } from "../components/landing/faq";
import { ORGANIZATION, SITE_URL, jsonLd, pageMetadata } from "./seo";

// The public landing page. Signed-in users are sent on to their first page by AuthGuard.
const DESCRIPTION =
  "BizBooks by Abielan is GST accounting software for Indian businesses: invoices, purchases, inventory, banking, payroll and GST returns. Free invoice generator.";

const page = pageMetadata("/", "BizBooks by Abielan | GST Accounting & Invoicing Software for India", DESCRIPTION, [
  "GST accounting software",
  "GST invoice software India",
  "free invoice generator",
  "quotation maker",
]);

// Proves ownership of the site to Google Search Console; removing it un-verifies the property.
export const metadata = { ...page, verification: { google: "RnB8oLBQtZh7BQn7nxJYbvp7Blsrx8Fq1BYlQX6U81o" } };

const STRUCTURED = jsonLd([
  ORGANIZATION,
  { "@type": "WebSite", name: "BizBooks", alternateName: "BizBooks by Abielan", url: `${SITE_URL}/`, publisher: { "@id": ORGANIZATION["@id"] } },
  { "@type": "FAQPage", mainEntity: LANDING_FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
  { "@type": "SoftwareApplication", "@id": `${SITE_URL}/#app`, name: "BizBooks", alternateName: "BizBooks by Abielan", sameAs: "https://www.abielan.in/bizbooks", url: `${SITE_URL}/`, description: DESCRIPTION, applicationCategory: "BusinessApplication", operatingSystem: "Any (web browser)", publisher: { "@id": ORGANIZATION["@id"] } },
]);

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: STRUCTURED }} />
      <LandingEntry />
    </>
  );
}
