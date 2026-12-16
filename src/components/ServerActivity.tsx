"use client";
import React, { useEffect, useState } from "react";
import { Box, LinearProgress, Paper, Typography } from "@mui/material";
import { onPendingChange } from "../services/pending";

// A thin bar at the top while the server is answering, and a note if it is slow.
// Quick calls (under 0.4s) show nothing, so screens don't flicker.
export default function ServerActivity() {
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => onPendingChange((n) => setBusy(n > 0)), []);

  useEffect(() => {
    if (!busy) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShown(false);
      setSlow(false);
      return undefined;
    }
    const a = setTimeout(() => setShown(true), 400);
    const b = setTimeout(() => setSlow(true), 6000);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [busy]);

  if (!shown) return null;
  return (
    <>
      <Box sx={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: (t) => t.zIndex.tooltip + 1, pointerEvents: "none" }}>
        <LinearProgress aria-label="Waiting for the server" sx={{ height: 3, bgcolor: "transparent", "& .MuiLinearProgress-bar": { bgcolor: "#9AC757" } }} />
      </Box>
      {slow && (
        <Paper elevation={6} role="status" sx={{ position: "fixed", bottom: 16, left: "50%", transform: "translateX(-50%)", zIndex: (t) => t.zIndex.snackbar, px: 2, py: 1.25, maxWidth: "calc(100vw - 32px)" }}>
          <Typography sx={{ fontSize: 13 }}>Still working — the server is taking longer than usual.</Typography>
        </Paper>
      )}
    </>
  );
}
