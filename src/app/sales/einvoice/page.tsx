"use client";

// E-invoice file: B2B invoices prepared for the government's e-invoice portal
// (IRP) bulk upload. The portal issues the IRN and QR code; this page builds
// and checks the file.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Checkbox, Chip, CircularProgress, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);

export default function EInvoicePage(_props?: any) {
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/einvoice", params: { org_id: orgId } });
      setRows(res.data?.data || []);
      setPicked([]);
    } catch (e: any) {
      setError(e?.message || "Couldn't load invoices");
      setRows([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const download = async () => {
    setError("");
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/einvoice/export", params: { org_id: orgId, invoice_ids: picked.join(",") }, responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `e-invoices-${dayjs().format("YYYYMMDD")}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      setError(e?.message || "Couldn't build the file");
    }
  };
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const ready = (rows || []).filter((r) => r.ready);

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Sales</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>E-invoice file (IRN)</Typography>
        </Box>
        <Button variant="contained" disabled={!picked.length} onClick={download} sx={{ textTransform: "none", fontWeight: 600 }}>Download file for the portal</Button>
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2 }}>{error}</Alert>}
        <Alert severity="info" sx={{ mb: 2 }}>Only invoices to customers with a GSTIN, from the last 90 days. Upload the file at the e-invoice portal&apos;s bulk generation page to get each IRN and QR code; BizBooks doesn&apos;t generate them.</Alert>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox"><Checkbox size="small" disabled={!ready.length} checked={ready.length > 0 && picked.length === ready.length} onChange={(e) => setPicked(e.target.checked ? ready.map((r) => r.invoice_id) : [])} inputProps={{ "aria-label": "Select all" }} /></TableCell>
                {["INVOICE", "CUSTOMER", "GSTIN", "DATE", "VALUE", "STATUS"].map((h) => <TableCell key={h} sx={headCellSx} align={h === "VALUE" ? "right" : "left"}>{h}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={7} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No B2B invoices in the last 90 days.</TableCell></TableRow>}
              {rows?.map((r) => (
                <TableRow key={r.invoice_id} hover>
                  <TableCell padding="checkbox"><Checkbox size="small" disabled={!r.ready} checked={picked.includes(r.invoice_id)} onChange={() => toggle(r.invoice_id)} inputProps={{ "aria-label": `Select ${r.invoice_number}` }} /></TableCell>
                  <TableCell sx={cellSx}>{r.invoice_number}</TableCell>
                  <TableCell sx={cellSx}>{r.customer_name}</TableCell>
                  <TableCell sx={{ ...cellSx, fontFamily: "monospace" }}>{r.gstin}</TableCell>
                  <TableCell sx={cellSx}>{dayjs(r.date).format("DD-MM-YYYY")}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(r.total)}</TableCell>
                  <TableCell sx={cellSx}>{r.ready ? <Chip size="small" color="success" label="Ready" /> : <Typography sx={{ fontSize: "12px", color: "error.main" }}>Needs {r.missing.join(", ")}</Typography>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </Box>
  );
}
