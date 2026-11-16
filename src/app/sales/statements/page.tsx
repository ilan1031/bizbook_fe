"use client";

// Customer statement of account: invoices, payments and credit notes between
// two dates, with a running balance. Print it or download it as CSV.
import React, { useEffect, useState } from "react";
import { Alert, Autocomplete, Box, Button, CircularProgress, Paper, Stack, Tab, Tabs, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);

// The first list in a response whose items look like customers.
const findCustomers = (v: any, depth = 0): any[] => {
  if (!v || depth > 4) return [];
  if (Array.isArray(v)) return v.length && v[0] && (v[0].contact_id || v[0].customer_id || (v[0]._id && v[0].contact_name)) ? v : [];
  if (typeof v === "object") for (const k of Object.keys(v)) { const r = findCustomers(v[k], depth + 1); if (r.length) return r; }
  return [];
};

export default function StatementsPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const [kind, setKind] = useState<"customer" | "vendor">("customer");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [customers, setCustomers] = useState<any[]>([]);
  const [customer, setCustomer] = useState<any>(null);
  const [from, setFrom] = useState(dayjs().startOf("month").format("YYYY-MM-DD"));
  const [to, setTo] = useState(dayjs().format("YYYY-MM-DD"));
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  useEffect(() => {
    if (!orgId) return;
    setCustomer(null);
    setData(null);
    apiService({ method: "GET", url: kind === "customer" ? "/api/v1/customers" : "/api/v1/vendors", params: { organization_id: orgId, limit: 500 } })
      .then((res) => setCustomers(findCustomers(res.data).map((c: any) => ({ id: kind === "customer" ? c.contact_id || c.customer_id : c._id, name: c.contact_name }))))
      .catch(() => setCustomers([]));
  }, [orgId, kind]);

  const run = async () => {
    if (!customer) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiService({ method: "GET", url: `/api/v1/statements/${kind}/${encodeURIComponent(customer.id)}`, params: { org_id: orgId, from, to } });
      setData(res.data?.data);
    } catch (e: any) {
      setError(e?.message || "Couldn't build the statement");
      setData(null);
    } finally {
      setLoading(false);
    }
  };
  const email = async () => {
    try {
      const res = await apiService({ method: "POST", url: `/api/v1/statements/customer/${encodeURIComponent(customer.id)}/email`, data: { org_id: orgId, from, to } });
      showMessage?.(res.data?.message || "Sent", "success");
    } catch (e: any) {
      setError(e?.message || "Couldn't send the statement");
    }
  };
  const csv = async () => {
    try {
      const res = await apiService({ method: "GET", url: `/api/v1/statements/${kind}/${encodeURIComponent(customer.id)}`, params: { org_id: orgId, from, to, format: "csv" }, responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `statement-${customer.name}-${from}-to-${to}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      setError(e?.message || "Couldn't download");
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box className="no-print" sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5 }}>
        <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Sales</Typography>
        <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Customer statements</Typography>
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        <Tabs className="no-print" value={kind} onChange={(_e, v) => setKind(v)} sx={{ mb: 2 }}>
          <Tab value="customer" label="Customers" />
          <Tab value="vendor" label="Vendors" />
        </Tabs>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack className="no-print" direction={{ xs: "column", md: "row" }} spacing={2} sx={{ mb: 2 }} alignItems={{ md: "center" }}>
          <Autocomplete size="small" sx={{ minWidth: 260 }} options={customers} getOptionLabel={(o) => o.name || ""} value={customer} onChange={(_e, v) => setCustomer(v)} isOptionEqualToValue={(a, b) => a.id === b.id} renderInput={(p) => <TextField {...p} label={kind === "customer" ? "Customer" : "Vendor"} />} />
          <TextField size="small" type="date" label="From" value={from} onChange={(e) => setFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
          <TextField size="small" type="date" label="To" value={to} onChange={(e) => setTo(e.target.value)} InputLabelProps={{ shrink: true }} />
          <Button variant="contained" disabled={!customer || loading} onClick={run} sx={{ textTransform: "none", fontWeight: 600 }}>{loading ? "Building…" : "Show statement"}</Button>
          {data && <Button variant="outlined" onClick={() => window.print()} sx={{ textTransform: "none" }}>Print</Button>}
          {data && kind === "customer" && perms?.can("statements", "create") && <Button variant="outlined" onClick={email} sx={{ textTransform: "none" }}>Email to customer</Button>}
          {data && <Button variant="outlined" onClick={csv} sx={{ textTransform: "none" }}>Download CSV</Button>}
        </Stack>
        {loading && <CircularProgress size={22} />}
        {data && (
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography sx={{ fontSize: "16px", fontWeight: 600 }}>Statement of account</Typography>
            <Typography sx={{ fontSize: "13px", color: "#6c718a", mb: 1.5 }}>{(data.customer || data.vendor)?.name} · {dayjs(data.from).format("DD-MM-YYYY")} to {dayjs(data.to).format("DD-MM-YYYY")}</Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>{["DATE", "TYPE", "NUMBER", "BILLED", "PAID / CREDITED", "BALANCE"].map((h) => <TableCell key={h} sx={headCellSx} align={["BILLED", "PAID / CREDITED", "BALANCE"].includes(h) ? "right" : "left"}>{h}</TableCell>)}</TableRow>
                </TableHead>
                <TableBody>
                  <TableRow>
                    <TableCell sx={cellSx} colSpan={5}><b>Opening balance</b></TableCell>
                    <TableCell sx={cellSx} align="right"><b>{formatINR(data.opening_balance)}</b></TableCell>
                  </TableRow>
                  {data.rows.length === 0 && <TableRow><TableCell colSpan={6} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center" }}>No activity in this period.</TableCell></TableRow>}
                  {data.rows.map((r: any, i: number) => (
                    <TableRow key={i}>
                      <TableCell sx={cellSx}>{dayjs(r.date).format("DD-MM-YYYY")}</TableCell>
                      <TableCell sx={cellSx}>{r.type}</TableCell>
                      <TableCell sx={cellSx}>{r.number}</TableCell>
                      <TableCell sx={cellSx} align="right">{r.debit ? formatINR(r.debit) : ""}</TableCell>
                      <TableCell sx={cellSx} align="right">{r.credit ? formatINR(r.credit) : ""}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(r.balance)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell sx={cellSx} colSpan={3}><b>Totals</b></TableCell>
                    <TableCell sx={cellSx} align="right"><b>{formatINR(data.totals.billed)}</b></TableCell>
                    <TableCell sx={cellSx} align="right"><b>{formatINR(data.totals.received)}</b></TableCell>
                    <TableCell sx={cellSx} align="right"><b>{formatINR(data.closing_balance)}</b></TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
            <Typography sx={{ fontSize: "12px", color: "#6c718a", mt: 1 }}>{kind === "customer" ? "Closing balance is what the customer owes" : "Closing balance is what you owe the vendor"} ({formatINR(data.closing_balance)}). A negative balance means the other side is in credit.</Typography>
          </Paper>
        )}
      </Box>
      <style>{`@media print { .no-print { display: none !important; } }`}</style>
    </Box>
  );
}
