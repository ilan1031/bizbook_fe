import { ImageResponse } from "next/og";

// The picture shown when a public page is shared, drawn at build time.
export const alt = "BizBooks: free GST invoice generator by Abielan Tech";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, color: "#fff", background: "linear-gradient(135deg, #0C4A0E, #187C19 55%, #3FA34D)" }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>BizBooks</div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 700, marginTop: 30, lineHeight: 1.15 }}>Free online invoice generator</div>
        <div style={{ display: "flex", fontSize: 36, marginTop: 24, color: "#C4ED53" }}>GST invoices and quotations for India, as PDF</div>
        <div style={{ display: "flex", fontSize: 26, marginTop: 50, opacity: 0.85 }}>Made by Abielan Tech</div>
      </div>
    ),
    size
  );
}
