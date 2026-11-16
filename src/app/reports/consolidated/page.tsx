"use client";

// All organisations at a glance: sales, purchases, expenses and profit for a
// period, and what is owed to and by each business right now. Totals are
// kept separate for each currency.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, CircularProgress, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { formatINR, cellSx, headCellSx } from "../ReportShell";

export default function ConsolidatedPage(_props?: any) {
  const [from, setFrom] = useState(dayjs().startOf("month").format("YYYY-MM-DD"));
  const [to, setTo] = useState(dayjs().format("YYYY-MM-DD"));
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/consolidated/summary", params: { from, to } });
      setData(res.data?.data);
    } catch (e: any) {
      setError(e?.message || "Couldn't build the summary");
    }
  }, [from, to]);
  useEffect(() => {
    load();
  }, [load]);

  const csv = async () => {
    const res = await apiService({ method: "GET", url: "/api/v1/consolidated/summary", params: { from, to, format: "csv" }, responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = `all-organisations-${from}-to-${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const money = (v: number, currency: string) => (currency === "INR" ? formatINR(v) : `${currency} ${Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
  const cols = [["sales", "SALES"], ["purchases", "PURCHASES"], ["expenses", "EXPENSES"], ["profit", "PROFIT"], ["receivable", "OWED TO YOU"], ["payable", "YOU OWE"]];

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Reports</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>All organisations</Typography>
        </Box>
        <Button variant="outlined" onClick={csv} disabled={!data} sx={{ textTransform: "none" }}>Download CSV</Button>
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
          <TextField size="small" type="date" label="From" value={from} onChange={(e) => setFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
          <TextField size="small" type="date" label="To" value={to} onChange={(e) => setTo(e.target.value)} InputLabelProps={{ shrink: true }} />
        </Stack>
        <TableContainer component={Paper} variant="outlined" sx={{ mb: 2 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>ORGANISATION</TableCell>
                {cols.map(([, h]) => <TableCell key={h} sx={headCellSx} align="right">{h}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {!data && !error && <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {data?.organisations.map((o: any) => (
                <TableRow key={o.organization_id} hover>
                  <TableCell sx={cellSx}>{o.name}<Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{o.currency}</Typography></TableCell>
                  {cols.map(([k]) => <TableCell key={k} sx={{ ...cellSx, color: k === "profit" && o[k] < 0 ? "error.main" : undefined }} align="right">{money(o[k], o.currency)}</TableCell>)}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        {data && Object.entries(data.totals_by_currency).map(([currency, t]: any) => (
          <Paper key={currency} variant="outlined" sx={{ p: 1.5, mb: 1.5 }}>
            <Typography sx={{ fontWeight: 600, mb: 0.5 }}>Total in {currency} ({t.organisations} organisation{t.organisations === 1 ? "" : "s"})</Typography>
            <Typography sx={{ fontSize: "13px" }}>Sales {money(t.sales, currency)} · Purchases {money(t.purchases, currency)} · Expenses {money(t.expenses, currency)} · Profit {money(t.profit, currency)}</Typography>
            <Typography sx={{ fontSize: "13px" }}>Owed to you {money(t.receivable, currency)} · You owe {money(t.payable, currency)}</Typography>
          </Paper>
        ))}
        <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>Amounts are before tax. Owed amounts are as of today, whatever the period.</Typography>
      </Box>
    </Box>
  );
}
