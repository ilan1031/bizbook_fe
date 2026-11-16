"use client";

// Shown while the superadmin has another account's organisation open in
// view-only mode. The server refuses every change in this mode; the banner
// just says so and offers the way back.
import React, { useEffect, useState } from "react";
import { Box, Button } from "@mui/material";

export const startViewAs = (organizationId: string | number, label: string) => {
  const prev = localStorage.getItem("organization_id") || "";
  if (!localStorage.getItem("view_as_org")) localStorage.setItem("view_as_prev_org", prev);
  localStorage.setItem("view_as_org", String(organizationId));
  localStorage.setItem("view_as_label", label || String(organizationId));
  localStorage.setItem("organization_id", String(organizationId));
};

export const stopViewAs = () => {
  const prev = localStorage.getItem("view_as_prev_org") || "";
  ["view_as_org", "view_as_label", "view_as_prev_org"].forEach((k) => localStorage.removeItem(k));
  if (prev) localStorage.setItem("organization_id", prev);
  else localStorage.removeItem("organization_id");
};

export default function ViewAsBanner() {
  const [label, setLabel] = useState<string>("");

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLabel(localStorage.getItem("view_as_org") ? localStorage.getItem("view_as_label") || "another account" : "");
  }, []);

  if (!label) return null;
  return (
    <Box
      role="status"
      sx={{ bgcolor: "#7a3e00", color: "#fff", px: 2, py: 0.75, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 2, flexWrap: "wrap", position: "relative", zIndex: 1400 }}
    >
      <span>
        Viewing <b>{label}</b> in view-only mode. Changes are not possible, and the account&apos;s owner is not told.
      </span>
      <Button
        size="small"
        variant="contained"
        color="inherit"
        sx={{ textTransform: "none", color: "#7a3e00", py: 0 }}
        onClick={() => {
          stopViewAs();
          window.location.href = "/admin/accounts";
        }}
      >
        Exit view-only
      </Button>
    </Box>
  );
}
