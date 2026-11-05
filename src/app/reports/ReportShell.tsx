"use client";

// The frame every accounting report shares: a sticky header with its filters,
// a Run and a Print button, and a centred sheet with the organisation name,
// title and period. It copes with a phone (the filters wrap; wide tables scroll
// inside the sheet) and hides the controls when printing.
import React from "react";
import { Alert, Box, Button, CircularProgress, Paper, Typography } from "@mui/material";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";

// Accounting style: negatives in brackets.
export const formatINR = (amount: any): string => {
  const value = Number(amount || 0);
  const text = `₹${Math.abs(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return value < 0 ? `(${text})` : text;
};

export const headCellSx = { fontSize: "12px", fontWeight: 600, color: "#6c718a", whiteSpace: "nowrap" as const };
export const cellSx = { fontSize: "13px", borderBottom: "1px solid #f0f0f4" };

interface ReportShellProps {
  title: string;
  period?: string;
  orgName?: string;
  filters?: React.ReactNode;
  onRun: () => void;
  loading: boolean;
  error?: string;
  hasReport: boolean;
  maxWidth?: number;
  children?: React.ReactNode;
}

export default function ReportShell({ title, period, orgName, filters, onRun, loading, error, hasReport, maxWidth = 900, children }: ReportShellProps) {
  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box
        sx={{
          position: "sticky" as const,
          top: 0,
          zIndex: 5,
          bgcolor: "white",
          borderBottom: "1px solid #e0e0e0",
          px: { xs: 1.5, md: 3 },
          py: 1.5,
          display: "flex" as const,
          alignItems: { xs: "stretch", md: "center" },
          flexDirection: { xs: "column", md: "row" },
          justifyContent: "space-between" as const,
          gap: 1.5,
          "@media print": { display: "none" as const },
        }}
      >
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Reports</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>{title}</Typography>
        </Box>
        <Box sx={{ display: "flex" as const, alignItems: "center" as const, gap: 1.5, flexWrap: "wrap" as const }}>
          {filters}
          <Button variant="contained" onClick={onRun} disabled={loading} sx={{ textTransform: "none" as const, fontWeight: 600 }}>
            Run Report
          </Button>
          <Button variant="outlined" startIcon={<PrintOutlinedIcon />} onClick={() => window.print()} disabled={!hasReport} sx={{ textTransform: "none" as const }}>
            Print
          </Button>
        </Box>
      </Box>

      <Box sx={{ p: { xs: 1.5, md: 3 }, display: "flex" as const, justifyContent: "center" as const }}>
        <Paper variant="outlined" sx={{ width: "100%", maxWidth, p: { xs: 1.5, md: 4 }, overflowX: "auto" as const }}>
          <Box sx={{ textAlign: "center" as const, mb: 3 }}>
            {orgName && (
              <Typography sx={{ fontSize: "13px", color: "#6c718a", textTransform: "uppercase" as const }}>{orgName}</Typography>
            )}
            <Typography sx={{ fontSize: "22px", fontWeight: 600 }}>{title}</Typography>
            {period && <Typography sx={{ fontSize: "13px", color: "#4C526C" }}>{period}</Typography>}
          </Box>
          {loading && (
            <Box sx={{ display: "flex" as const, justifyContent: "center" as const, py: 6 }}>
              <CircularProgress size={28} />
            </Box>
          )}
          {!loading && error && <Alert severity="error">{error}</Alert>}
          {!loading && !error && children}
        </Paper>
      </Box>
    </Box>
  );
}
