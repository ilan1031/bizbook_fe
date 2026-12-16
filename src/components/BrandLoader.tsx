"use client";
import React, { useEffect, useState } from "react";
import { Box, Typography } from "@mui/material";
import { keyframes } from "@mui/material/styles";

// The app's own loading mark: three green "ledger" bars rising in turn.
const rise = keyframes`
  0%, 80%, 100% { transform: scaleY(0.35); opacity: 0.55; }
  40% { transform: scaleY(1); opacity: 1; }
`;

const BARS = ["#187C19", "#779B2A", "#9AC757"];
const SLOW_AFTER_MS = 6000;

export default function BrandLoader({ label = "Loading…", fullHeight = false }: { label?: string; fullHeight?: boolean }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <Box
      role="status"
      aria-live="polite"
      sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1.5, width: "100%", minHeight: fullHeight ? "70vh" : 160, p: 2 }}
    >
      <Box sx={{ display: "flex", alignItems: "flex-end", gap: "6px", height: 36 }}>
        {BARS.map((c, i) => (
          <Box
            key={c}
            sx={{
              width: 9,
              height: 36,
              borderRadius: "4px",
              bgcolor: c,
              transformOrigin: "bottom",
              animation: `${rise} 1.1s ${i * 0.15}s ease-in-out infinite`,
              "@media (prefers-reduced-motion: reduce)": { animation: "none" },
            }}
          />
        ))}
      </Box>
      <Typography sx={{ fontSize: 13, color: "text.secondary", textAlign: "center" }}>{label}</Typography>
      {slow && (
        <Typography sx={{ fontSize: 12, color: "text.secondary", textAlign: "center", maxWidth: 340 }}>
          The server is taking longer than usual, perhaps waking up after a quiet spell. This can take up to a minute.
        </Typography>
      )}
    </Box>
  );
}
