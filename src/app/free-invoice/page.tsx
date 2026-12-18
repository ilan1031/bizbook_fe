import FreeInvoiceApp from "./FreeInvoiceApp";
import SeoContent from "./SeoContent";
import { FAQ } from "./content";
import { ORGANIZATION, SITE_URL, jsonLd, pageMetadata } from "../seo";

const DESCRIPTION =
  "Free online invoice generator for India: make GST invoices and quotations with CGST, SGST or IGST, amount in words, your logo and three templates, then download a PDF.";

export const metadata = pageMetadata("/free-invoice", "Free Invoice Generator Online | GST Invoice & Quotation Maker", DESCRIPTION, [
  "free invoice generator",
  "free online invoice generator",
  "GST invoice generator India",
  "free quotation maker",
]);

const STRUCTURED = jsonLd([
  ORGANIZATION,
  {
    "@type": "WebApplication",
    name: "BizBooks Free Invoice Generator",
    url: `${SITE_URL}/free-invoice`,
    description: DESCRIPTION,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Any (web browser)",
    inLanguage: "en-IN",
    offers: { "@type": "Offer", price: "0", priceCurrency: "INR", description: "A free account can download 3 invoices." },
    publisher: { "@id": ORGANIZATION["@id"] },
  },
  { "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
]);

export default function FreeInvoicePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: STRUCTURED }} />
      <FreeInvoiceApp>
        <SeoContent />
      </FreeInvoiceApp>
    </>
  );
}
