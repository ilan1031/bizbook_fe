import React from "react";
import { FAQ, STEPS } from "./content";
import OtherTools from "./OtherTools";
import s from "./freeInvoice.module.css";

// Plain server-rendered text below the generator, readable without running the app.
export default function SeoContent() {
  return (
    <div className={s.info}>
      <section aria-labelledby="how">
        <h2 id="how">How to make a GST invoice online</h2>
        <ol className={s.steps}>
          {STEPS.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="what">
        <h2 id="what">Free invoice and quotation maker for Indian businesses</h2>
        <p>
          Use this free online invoice generator to make a GST invoice, a proforma invoice or a quotation in rupees. It handles
          HSN and SAC codes, discounts, extra charges and round-off, writes the total in words in the Indian lakh and crore
          style, and gives you a PDF to send to your client. It is made by <a href="https://www.abielan.in">Abielan Tech</a>, the
          team behind <a href="/">BizBooks accounting software</a>.
        </p>
      </section>
      <section aria-labelledby="faq">
        <h2 id="faq">Frequently asked questions</h2>
        {FAQ.map((item) => (
          <details key={item.q}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </section>
      <OtherTools current="/free-invoice" />
    </div>
  );
}
