"use client";

// Late-payment interest: what each overdue invoice would earn at a chosen
// yearly rate. A report only: nothing is posted to the books.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, CircularProgress, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { formatINR, cellSx, headCellSx } from "../ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);

export default function LateInterestPage(_props?: any) {
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rate, setRate] = useState("18");
  const [grace, setGrace] = useState("0");
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    setError("");
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/receivables/late-interest", params: { org_id: orgId, rate, grace } });
      setData(res.data?.data);
    } catch (e: any) {
      setError(e?.message || "Couldn't load the report");
    }
  }, [orgId, rate, grace]);
  useEffect(() => {
    load();
  }, [load]);

  const download = async () => {
    const res = await apiService({ method: "GET", url: "/api/v1/receivables/late-interest", params: { org_id: orgId, rate, grace, format: "csv" }, responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = "late-interest.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Reports</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Late payment interest</Typography>
        </Box>
        <Button variant="outlined" onClick={download} disabled={!data} sx={{ textTransform: "none" }}>Download CSV</Button>
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }} sx={{ mb: 2 }}>
          <TextField size="small" label="Interest rate (% a year)" value={rate} onChange={(e) => setRate(e.target.value)} inputProps={{ inputMode: "decimal" }} helperText="Between 0.1 and 100" />
          <TextField size="small" label="Grace days" value={grace} onChange={(e) => setGrace(e.target.value)} inputProps={{ inputMode: "numeric" }} helperText="Whole days after the due date" />
          {data && <Typography sx={{ fontSize: "13px", color: "#6c718a" }}>As of {dayjs(data.as_of).format("DD-MM-YYYY")} · {data.totals.invoices} invoices · {formatINR(data.totals.balance)} overdue · <b>{formatINR(data.totals.interest)}</b> interest</Typography>}
        </Stack>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                {["INVOICE", "CUSTOMER", "DUE", "DAYS LATE", "CHARGED DAYS", "BALANCE", "INTEREST"].map((h) => <TableCell key={h} sx={headCellSx} align={["BALANCE", "INTEREST"].includes(h) ? "right" : "left"}>{h}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {!data && !error && <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {data && data.invoices.length === 0 && <TableRow><TableCell colSpan={7} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No overdue invoices.</TableCell></TableRow>}
              {data?.invoices.map((r: any) => (
                <TableRow key={r.invoice_number} hover>
                  <TableCell sx={cellSx}>{r.invoice_number}</TableCell>
                  <TableCell sx={cellSx}>{r.customer_name}</TableCell>
                  <TableCell sx={cellSx}>{dayjs(r.due_date).format("DD-MM-YYYY")}</TableCell>
                  <TableCell sx={cellSx}>{r.days_overdue}</TableCell>
                  <TableCell sx={cellSx}>{r.chargeable_days}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(r.balance)}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(r.interest)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </Box>
  );
}
