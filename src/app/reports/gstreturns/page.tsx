"use client";

// GST returns prepared from the books for a month: GSTR-1 (sales listed for the
// portal, with CSV and portal JSON downloads) and GSTR-3B (tax on sales set
// against input credit). Check them here, then upload on the GST portal.
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { formatINR, cellSx, headCellSx } from "../ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const save = (name: string, text: string, type: string) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
};

function Section({ title, rows, columns, onCsv }: { title: string; rows: any[]; columns: [string, string, boolean?][]; onCsv?: () => void }) {
  return (
    <Box sx={{ mb: 3 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 0.5 }}>
        <Typography sx={{ fontWeight: 600, fontSize: "14px" }}>{title} <Typography component="span" sx={{ color: "#6c718a", fontSize: "12px" }}>({rows.length})</Typography></Typography>
        {onCsv && <Button size="small" onClick={onCsv} sx={{ textTransform: "none" }}>Download CSV</Button>}
      </Box>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>{columns.map(([k, label, money]) => <TableCell key={k} sx={headCellSx} align={money ? "right" : "left"}>{label}</TableCell>)}</TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && <TableRow><TableCell colSpan={columns.length} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 2 }}>Nothing this month.</TableCell></TableRow>}
            {rows.map((r, i) => (
              <TableRow key={i} hover>{columns.map(([k, , money]) => <TableCell key={k} sx={cellSx} align={money ? "right" : "left"}>{money ? formatINR(r[k]) : r[k]}</TableCell>)}</TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

export default function GstReturnsPage(_props?: any) {
  const [orgId, setOrgId] = useState<string | null>(null);
  const [period, setPeriod] = useState<string>(dayjs().format("YYYY-MM"));
  const [tab, setTab] = useState<string>("gstr1");
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    setData(null);
    setError("");
    try {
      const res = await apiService({ method: "GET", url: `/api/v1/reports/${tab}`, params: { org_id: orgId, period } });
      setData(res.data?.data || null);
    } catch (e: any) {
      setError(e?.message || "Couldn't prepare the return");
    }
  }, [orgId, period, tab]);
  useEffect(() => {
    load();
  }, [load]);

  const csv = async (section: string) => {
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/reports/gstr1", params: { org_id: orgId, period, format: "csv", section }, responseType: "text" });
      save(`gstr1-${section}-${period}.csv`, String(res.data), "text/csv");
    } catch (e: any) {
      setError(e?.message || "Couldn't download");
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Reports</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>GST returns</Typography>
        </Box>
        <TextField size="small" type="month" label="Month" value={period} onChange={(e) => setPeriod((e.target as any).value)} InputLabelProps={{ shrink: true }} />
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
          <Chip label="GSTR-1 (sales)" color={tab === "gstr1" ? "primary" : "default"} onClick={() => setTab("gstr1")} />
          <Chip label="GSTR-3B (summary)" color={tab === "gstr3b" ? "primary" : "default"} onClick={() => setTab("gstr3b")} />
        </Stack>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {!data && !error && <CircularProgress size={22} />}
        {data?.warnings?.map((w: string) => <Alert key={w} severity="warning" sx={{ mb: 1 }}>{w}</Alert>)}
        {data && (
          <Alert severity="info" sx={{ mb: 2 }}>{data.notes.join(" ")}</Alert>
        )}

        {data && tab === "gstr1" && (
          <>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 3 }}>
              {[["INVOICES", String(data.totals.invoices)], ["TAXABLE VALUE", formatINR(data.totals.taxable)], ["IGST", formatINR(data.totals.igst)], ["CGST + SGST", formatINR(data.totals.cgst + data.totals.sgst)]].map(([k, v]) => (
                <Paper key={k} variant="outlined" sx={{ p: 2, flex: 1 }}><Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{k}</Typography><Typography sx={{ fontSize: "20px", fontWeight: 600 }}>{v}</Typography></Paper>
              ))}
            </Stack>
            <Box sx={{ mb: 2 }}>
              <Button variant="outlined" size="small" onClick={() => save(`gstr1-${period}.json`, JSON.stringify(data.portal_json, null, 2), "application/json")} sx={{ textTransform: "none" }}>Download JSON for the GST portal</Button>
            </Box>
            <Section title="Registered customers (B2B)" rows={data.b2b} onCsv={() => csv("b2b")} columns={[["ctin", "GSTIN"], ["customer", "Customer"], ["inum", "Invoice"], ["idt", "Date"], ["pos", "State"], ["rate", "Rate %"], ["taxable", "Taxable", true], ["igst", "IGST", true], ["cgst", "CGST", true], ["sgst", "SGST", true]]} />
            <Section title="Large inter-state sales to unregistered buyers (B2CL)" rows={data.b2cl} onCsv={() => csv("b2cl")} columns={[["inum", "Invoice"], ["idt", "Date"], ["pos", "State"], ["rate", "Rate %"], ["taxable", "Taxable", true], ["igst", "IGST", true]]} />
            <Section title="Other sales, summarised (B2CS)" rows={data.b2cs} onCsv={() => csv("b2cs")} columns={[["sply_ty", "Supply"], ["pos", "State"], ["rate", "Rate %"], ["taxable", "Taxable", true], ["igst", "IGST", true], ["cgst", "CGST", true], ["sgst", "SGST", true]]} />
            <Section title="HSN summary" rows={data.hsn} onCsv={() => csv("hsn")} columns={[["hsn", "HSN/SAC"], ["rate", "Rate %"], ["uqc", "Unit"], ["qty", "Qty"], ["taxable", "Taxable", true], ["igst", "IGST", true], ["cgst", "CGST", true], ["sgst", "SGST", true]]} />
            <Typography sx={{ fontSize: "13px", color: "#6c718a" }}>Documents issued: {data.documents.count}{data.documents.count ? ` (${data.documents.from} to ${data.documents.to})` : ""}</Typography>
          </>
        )}

        {data && tab === "gstr3b" && (
          <>
            <Section title="3.1 Outward supplies" rows={Object.entries(data.outward).map(([k, v]: any) => ({ k, ...v }))} columns={[["k", "Nature of supply"], ["taxable", "Taxable", true], ["igst", "IGST", true], ["cgst", "CGST", true], ["sgst", "SGST", true]]} />
            <Section title="4 Input tax credit (from purchase bills)" rows={Object.entries(data.itc).filter(([k]) => k !== "bills").map(([k, v]: any) => ({ k, ...v }))} columns={[["k", "ITC"], ["igst", "IGST", true], ["cgst", "CGST", true], ["sgst", "SGST", true]]} />
            <Section title="6.1 Tax to pay" rows={Object.entries(data.payment).map(([k, v]: any) => ({ k: k.toUpperCase(), ...v }))} columns={[["k", "Tax"], ["tax", "On sales", true], ["itc", "Credit", true], ["payable", "To pay", true], ["carried_forward", "Credit carried forward", true]]} />
            <Paper variant="outlined" sx={{ p: 2, maxWidth: 320 }}><Typography sx={{ fontSize: "12px", color: "#6c718a" }}>TOTAL TO PAY</Typography><Typography sx={{ fontSize: "22px", fontWeight: 600 }}>{formatINR(data.total_payable)}</Typography></Paper>
          </>
        )}
      </Box>
    </Box>
  );
}
