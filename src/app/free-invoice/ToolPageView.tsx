import React from "react";
import Link from "next/link";
import FreeInvoiceApp from "./FreeInvoiceApp";
import OtherTools from "./OtherTools";
import { STEPS } from "./content";
import { ToolPage, toolPage } from "./tools";
import { ORGANIZATION, SITE_URL, jsonLd, pageMetadata } from "../seo";
import s from "./freeInvoice.module.css";

export const toolMetadata = (path: string) => {
  const t = toolPage(path);
  return pageMetadata(t.path, t.title, t.description, t.keywords);
};

// Steps written for this document ("Add your details" … "Download the PDF").
const steps = (t: ToolPage) => STEPS.map((step) => ({ ...step, text: step.text.replace(/\binvoice\b/g, t.docTitle.toLowerCase()) }));

// Plain server-rendered text below the generator, readable without running the app.
function ToolText({ t }: { t: ToolPage }) {
  return (
    <div className={s.info}>
      <section aria-labelledby="about">
        <h2 id="about">{t.about.heading}</h2>
        {t.about.paragraphs.map((p) => (
          <p key={p.slice(0, 24)} style={{ marginBottom: 12 }}>{p}</p>
        ))}
      </section>
      <section aria-labelledby="include">
        <h2 id="include">{t.include.heading}</h2>
        <ul>
          {t.include.items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="how">
        <h2 id="how">How to make a {t.docTitle.toLowerCase()} online</h2>
        <ol className={s.steps}>
          {steps(t).map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="faq">
        <h2 id="faq">Frequently asked questions</h2>
        {t.faq.map((item) => (
          <details key={item.q}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </section>
      <section aria-labelledby="by">
        <h2 id="by">Made by Abielan Tech</h2>
        <p>
          This {t.label.toLowerCase()} is free and made by <a href="https://www.abielan.in">Abielan Tech</a>, the team behind{" "}
          <Link href="/">BizBooks GST accounting software</Link>.
        </p>
      </section>
      <OtherTools current={t.path} />
    </div>
  );
}

export default function ToolPageView({ path }: { path: string }) {
  const t = toolPage(path);
  const structured = jsonLd([
    ORGANIZATION,
    {
      "@type": "WebApplication",
      name: `BizBooks ${t.label}`,
      url: `${SITE_URL}${t.path}`,
      description: t.description,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Any (web browser)",
      inLanguage: "en-IN",
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR", description: "A free account can download 3 documents." },
      publisher: { "@id": ORGANIZATION["@id"] },
    },
    { "@type": "FAQPage", mainEntity: t.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "BizBooks", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: t.label, item: `${SITE_URL}${t.path}` },
      ],
    },
  ]);
  const { docTitle, h1, h1Accent, lead, toolName, cta } = t;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structured }} />
      <FreeInvoiceApp variant={{ docTitle, h1, h1Accent, lead, toolName, cta }}>
        <ToolText t={t} />
      </FreeInvoiceApp>
    </>
  );
}
