"use client";
import React, { useLayoutEffect, useRef, useState } from "react";
import { Invoice, Party, amountInWords, rupees, taxKind, totals } from "./invoiceCalc";

// The invoice as shown in the preview and printed to PDF. Plain inline styles (so the PDF maker
// draws it exactly), a fixed A4 width, and every value as a text node (never raw HTML).
export const DOC_WIDTH = 794;
// One A4 page is 794 x 1122.5 px at this width; the watermark is placed once per page.
export const PAGE_HEIGHT = 1122;
const WM_W = 300;
const WM_H = Math.round((WM_W * 480) / 334);

const niceDate = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return iso || "";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
};
const qty = (s: string) => {
  const x = Number(s);
  return Number.isFinite(x) ? x.toLocaleString("en-IN", { maximumFractionDigits: 4 }) : s;
};
const money = (p: number) => rupees(p);

const PartyBlock = ({ title, p, color, minimal }: { title: string; p: Party; color: string; minimal: boolean }) => {
  const place = [p.city, p.state, p.pincode].filter(Boolean).join(", ");
  return (
    <div style={{ flex: 1, background: minimal ? "transparent" : "#F7F8F7", border: minimal ? "1px solid #D9D9D9" : "none", borderRadius: 6, padding: "12px 14px", minWidth: 0 }}>
      <div style={{ fontSize: 10, letterSpacing: 1, textTransform: "uppercase", color, fontWeight: 700, marginBottom: 6 }}>{title}</div>
      <div style={{ fontSize: 14, fontWeight: 700, wordBreak: "break-word" }}>{p.name || "—"}</div>
      {p.address && <div style={{ fontSize: 12, color: "#444", whiteSpace: "pre-line", wordBreak: "break-word" }}>{p.address}</div>}
      {place && <div style={{ fontSize: 12, color: "#444" }}>{place}</div>}
      {p.gstin && <div style={{ fontSize: 12, color: "#444" }}>GSTIN: {p.gstin}</div>}
      {p.pan && <div style={{ fontSize: 12, color: "#444" }}>PAN: {p.pan}</div>}
      {p.email && <div style={{ fontSize: 12, color: "#444", wordBreak: "break-all" }}>{p.email}</div>}
      {p.phone && <div style={{ fontSize: 12, color: "#444" }}>{p.phone}</div>}
    </div>
  );
};

const InvoiceDocument = React.forwardRef<HTMLDivElement, { invoice: Invoice }>(function InvoiceDocument({ invoice: d }, ref) {
  const inner = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState(1);
  // Whole pages, so the watermark sits in the middle of every page, the last one included.
  useLayoutEffect(() => {
    const h = inner.current?.offsetHeight || 0;
    setPages(Math.max(1, Math.min(8, Math.ceil(h / PAGE_HEIGHT))));
  });
  const t = totals(d);
  const kind = taxKind(d);
  const color = d.color;
  const modern = d.template === "modern";
  const minimal = d.template === "minimal";
  const showDisc = d.items.some((i) => Number(i.discountPercent) > 0);
  const showHsn = d.items.some((i) => i.hsn);
  const showGst = kind !== null;
  const rows = d.items.map((it, i) => ({ it, ln: t.lines[i] })).filter(({ it }) => it.name || Number(it.price) > 0);
  const th: React.CSSProperties = { padding: "8px 6px", fontSize: 11, textAlign: "right", fontWeight: 700, color: modern ? "#fff" : minimal ? "#222" : color, background: modern ? color : minimal ? "transparent" : color + "18", borderBottom: minimal ? `2px solid ${color}` : "none" };
  const td: React.CSSProperties = { padding: "8px 6px", fontSize: 12, textAlign: "right", borderBottom: "1px solid #E6E6E6", verticalAlign: "top" };
  const hasBank = Object.values(d.bank).some(Boolean);

  return (
    <div ref={ref} style={{ position: "relative", overflow: "hidden", width: DOC_WIDTH, minHeight: pages * PAGE_HEIGHT, boxSizing: "border-box", background: "#fff" }}>
    <div ref={inner} style={{ width: DOC_WIDTH, boxSizing: "border-box", background: "#fff", color: "#1E293B", fontFamily: "Arial, Helvetica, sans-serif", padding: modern ? 0 : "36px 40px 28px" }}>
      {modern ? (
        <div style={{ background: color, color: "#fff", padding: "28px 40px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 30, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>{d.title || "Invoice"}</div>
            <div style={{ fontSize: 12, marginTop: 6, opacity: 0.95 }}>
              {d.invoiceNumber && <>No. {d.invoiceNumber}</>}
              {d.invoiceDate && <> · Date {niceDate(d.invoiceDate)}</>}
              {d.dueDate && <> · Due {niceDate(d.dueDate)}</>}
            </div>
          </div>
          {d.logo && <img src={d.logo} alt="" style={{ maxHeight: 64, maxWidth: 180, background: "#fff", borderRadius: 4, padding: 4 }} />}
        </div>
      ) : (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, paddingBottom: 12, borderBottom: minimal ? "1px solid #BDBDBD" : `4px solid ${color}` }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: minimal ? 26 : 30, fontWeight: minimal ? 400 : 700, textTransform: "uppercase", letterSpacing: minimal ? 4 : 1, color }}>{d.title || "Invoice"}</div>
            <div style={{ fontSize: 12, marginTop: 6, color: "#444", lineHeight: 1.6 }}>
              {d.invoiceNumber && <div>{/quot|estimate/i.test(d.title || "") ? "Quotation" : "Invoice"} no: <b>{d.invoiceNumber}</b></div>}
              {d.invoiceDate && <div>Date: {niceDate(d.invoiceDate)}</div>}
              {d.dueDate && <div>Due date: {niceDate(d.dueDate)}</div>}
            </div>
          </div>
          {d.logo && <img src={d.logo} alt="" style={{ maxHeight: 70, maxWidth: 200 }} />}
        </div>
      )}

      <div style={{ padding: modern ? "20px 40px 28px" : "16px 0 0" }}>
        <div style={{ display: "flex", gap: 14, marginBottom: 16 }}>
          <PartyBlock title="Billed by" p={d.seller} color={color} minimal={minimal} />
          <PartyBlock title="Billed to" p={d.buyer} color={color} minimal={minimal} />
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
          <colgroup>
            <col style={{ width: 28 }} />
            <col />
            {showHsn && <col style={{ width: 62 }} />}
            <col style={{ width: 54 }} />
            <col style={{ width: 82 }} />
            {showDisc && <col style={{ width: 52 }} />}
            {showGst && <col style={{ width: 48 }} />}
            <col style={{ width: 92 }} />
          </colgroup>
          <thead>
            <tr>
              <th style={{ ...th, textAlign: "left" }}>#</th>
              <th style={{ ...th, textAlign: "left" }}>Item</th>
              {showHsn && <th style={th}>HSN/SAC</th>}
              <th style={th}>Qty</th>
              <th style={th}>Rate</th>
              {showDisc && <th style={th}>Disc.</th>}
              {showGst && <th style={th}>GST</th>}
              <th style={th}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ it, ln }, i) => (
              <tr key={i} style={{ pageBreakInside: "avoid", background: modern && i % 2 ? "#F7F8F7" : "transparent" }}>
                <td style={{ ...td, textAlign: "left" }}>{i + 1}</td>
                <td style={{ ...td, textAlign: "left", wordBreak: "break-word" }}>
                  <div style={{ fontWeight: 600 }}>{it.name}</div>
                  {it.description && <div style={{ fontSize: 11, color: "#555", whiteSpace: "pre-line" }}>{it.description}</div>}
                </td>
                {showHsn && <td style={td}>{it.hsn}</td>}
                <td style={td}>{qty(it.quantity)}</td>
                <td style={td}>{money(Math.round(Number(it.price) * 100))}</td>
                {showDisc && <td style={td}>{Number(it.discountPercent) > 0 ? `${Number(it.discountPercent)}%` : ""}</td>}
                {showGst && <td style={td}>{Number(it.gstRate)}%</td>}
                <td style={td}>{money(ln.taxable)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: "flex", gap: 20, marginTop: 14, alignItems: "flex-start", pageBreakInside: "avoid" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            {hasBank && (
              <div style={{ fontSize: 12, lineHeight: 1.6, marginBottom: 10 }}>
                <div style={{ fontSize: 10, letterSpacing: 1, textTransform: "uppercase", color, fontWeight: 700, marginBottom: 4 }}>Bank details</div>
                {d.bank.accountName && <div>Account name: {d.bank.accountName}</div>}
                {d.bank.bankName && <div>Bank: {d.bank.bankName}</div>}
                {d.bank.accountNumber && <div>Account no: {d.bank.accountNumber}</div>}
                {d.bank.ifsc && <div>IFSC: {d.bank.ifsc}</div>}
                {d.bank.upi && <div>UPI: {d.bank.upi}</div>}
              </div>
            )}
            {d.notes && (
              <div style={{ fontSize: 12, marginBottom: 10 }}>
                <div style={{ fontSize: 10, letterSpacing: 1, textTransform: "uppercase", color, fontWeight: 700, marginBottom: 4 }}>Notes</div>
                <div style={{ whiteSpace: "pre-line", wordBreak: "break-word" }}>{d.notes}</div>
              </div>
            )}
            {d.terms && (
              <div style={{ fontSize: 12 }}>
                <div style={{ fontSize: 10, letterSpacing: 1, textTransform: "uppercase", color, fontWeight: 700, marginBottom: 4 }}>Terms &amp; conditions</div>
                <div style={{ whiteSpace: "pre-line", wordBreak: "break-word" }}>{d.terms}</div>
              </div>
            )}
          </div>
          <div style={{ width: 290, fontSize: 12 }}>
            {[
              ["Sub-total", money(t.gross), true],
              ["Discount", "−" + money(t.discount), t.discount > 0],
              ["CGST", money(t.cgst), kind === true],
              ["SGST", money(t.sgst), kind === true],
              ["IGST", money(t.igst), kind === false],
              ...d.extraCharges.filter((c) => Number(c.amount) > 0).map((c) => [c.label || "Extra charge", money(Math.round(Number(c.amount) * 100)), true] as [string, string, boolean]),
              ["Additional discount", "−" + money(t.extraDiscount), t.extraDiscount > 0],
              ["Round off", (t.roundOff < 0 ? "−" : "") + money(Math.abs(t.roundOff)), t.roundOff !== 0],
            ]
              .filter((r) => r[2])
              .map((r, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}>
                  <span>{r[0] as string}</span>
                  <span>{r[1] as string}</span>
                </div>
              ))}
            <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 10px", marginTop: 6, background: minimal ? "transparent" : color, color: minimal ? "#111" : "#fff", borderTop: minimal ? `2px solid ${color}` : "none", fontSize: 15, fontWeight: 700 }}>
              <span>Total (INR)</span>
              <span>{money(t.total)}</span>
            </div>
            <div style={{ fontSize: 11, color: "#444", marginTop: 6 }}>
              <b>Amount in words:</b> {amountInWords(t.total)}
            </div>
          </div>
        </div>

        {d.signature && (
          <div style={{ marginTop: 18, textAlign: "right" }}>
            <img src={d.signature} alt="" style={{ maxHeight: 60, maxWidth: 180 }} />
            <div style={{ fontSize: 10, color: "#555", borderTop: "1px solid #999", display: "inline-block", paddingTop: 2, minWidth: 140, textAlign: "center" }}>Authorised signature</div>
          </div>
        )}

        <div style={{ textAlign: "center", fontSize: 10, color: "#888", marginTop: 22, paddingTop: 8, borderTop: "1px solid #E6E6E6" }}>
          Powered by{" "}
          <a href="https://www.abielan.in" style={{ color: "#888", fontWeight: 700 }}>
            Abielan Tech
          </a>{" "}
          · www.abielan.in
        </div>
      </div>
    </div>
      {/* Abielan watermark, centred on every page */}
      {Array.from({ length: pages }, (_, k) => (
        <img key={k} src="/abielan-logo.png" alt="" style={{ position: "absolute", left: (DOC_WIDTH - WM_W) / 2, top: k * PAGE_HEIGHT + (PAGE_HEIGHT - WM_H) / 2, width: WM_W, height: WM_H, opacity: 0.1, pointerEvents: "none" }} />
      ))}
    </div>
  );
});

export default InvoiceDocument;
