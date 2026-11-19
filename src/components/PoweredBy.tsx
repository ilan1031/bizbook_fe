"use client";
import { Box, Link as MuiLink, Typography } from "@mui/material";

// The credit line shown at the foot of every page.
export default function PoweredBy({ legal = true }: { legal?: boolean }) {
  return (
    <Box component="footer" sx={{ textAlign: "center", py: 1.5, px: 2, color: "#6c718a", fontSize: "12px" }}>
      <Typography component="span" sx={{ fontSize: "12px" }}>
        Powered by{" "}
        <MuiLink href="https://www.abielan.in" target="_blank" rel="noopener noreferrer" underline="hover" sx={{ fontWeight: 600 }}>
          Abielan Tech
        </MuiLink>
      </Typography>
      {legal && (
        <Typography component="span" sx={{ fontSize: "12px" }}>
          {" · "}
          <MuiLink href="/legal/terms" underline="hover" color="inherit">Terms</MuiLink>
          {" · "}
          <MuiLink href="/legal/privacy" underline="hover" color="inherit">Privacy</MuiLink>
          {" · "}
          <MuiLink href="/settings/privacy" underline="hover" color="inherit">My data</MuiLink>
        </Typography>
      )}
    </Box>
  );
}
