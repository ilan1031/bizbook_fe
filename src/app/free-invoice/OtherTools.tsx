import React from "react";
import { TOOL_PAGES } from "./tools";

// Links between the free makers, so each page (and search engines) can reach the others.
export default function OtherTools({ current }: { current: string }) {
  const links = [{ path: "/free-invoice", label: "Free invoice generator" }, ...TOOL_PAGES].filter((t) => t.path !== current);
  return (
    <section aria-labelledby="more-tools">
      <h2 id="more-tools">More free tools from BizBooks</h2>
      <ul>
        {links.map((t) => (
          <li key={t.path}>
            <a href={t.path}>{t.label}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
