"use client";

// Projects: what you are working on for each customer, how many hours have
// gone in, and what is not yet billed. Billing is done with an ordinary
// invoice; here you mark the time as billed on it.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const findCustomers = (v: any, depth = 0): any[] => {
  if (!v || depth > 4) return [];
  if (Array.isArray(v)) return v.length && v[0] && (v[0].contact_id || v[0].customer_id) ? v : [];
  if (typeof v === "object") for (const k of Object.keys(v)) { const r = findCustomers(v[k], depth + 1); if (r.length) return r; }
  return [];
};
const blank = { name: "", customer_id: "", billing: "hourly", hourly_rate: "", fixed_fee: "", budget_hours: "" };

export default function ProjectsPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("projects", "create");
  const canEdit = perms?.can("projects", "edit");
  const canBill = perms?.can("projects", "approve");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [customers, setCustomers] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState<any>(null);
  const [fieldErr, setFieldErr] = useState("");
  const [billing, setBilling] = useState<any>(null);
  const [invoiceId, setInvoiceId] = useState("");
  const [invoices, setInvoices] = useState<any[]>([]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/time/projects", params: { org_id: orgId } });
      setRows(res.data?.data || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load projects");
      setRows([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!orgId) return;
    apiService({ method: "GET", url: "/api/v1/customers", params: { organization_id: orgId, limit: 500 } })
      .then((res) => setCustomers(findCustomers(res.data)))
      .catch(() => setCustomers([]));
  }, [orgId]);

  const save = async () => {
    setFieldErr("");
    const num = (v: any) => (v === "" ? undefined : v);
    try {
      await apiService({ method: "POST", url: "/api/v1/time/projects", data: { org_id: orgId, ...form, hourly_rate: num(form.hourly_rate), fixed_fee: num(form.fixed_fee), budget_hours: num(form.budget_hours) } });
      setForm(null);
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't save");
    }
  };
  const setStatus = async (p: any, status: string) => {
    try {
      await apiService({ method: "PATCH", url: `/api/v1/time/projects/${p._id}`, data: { org_id: orgId, status } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't update", "error");
    }
  };
  const openBill = async (p: any) => {
    setFieldErr("");
    setInvoiceId("");
    setBilling(p);
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/invoices", params: { organization_id: orgId, customer_id: p.customer_id || undefined, limit: 100 } });
      const list = res.data?.data?.invoices || res.data?.data || res.data?.invoices || [];
      setInvoices(Array.isArray(list) ? list.filter((i: any) => i.invoice_id && (!p.customer_id || i.customer_id === p.customer_id)) : []);
    } catch {
      setInvoices([]);
    }
  };
  const bill = async () => {
    setFieldErr("");
    try {
      const res = await apiService({ method: "POST", url: "/api/v1/time/bill", data: { org_id: orgId, project_id: billing._id, invoice_id: invoiceId } });
      showMessage?.(res.data?.message || "Marked as billed", "success");
      setBilling(null);
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't mark the time as billed");
    }
  };
  const set = (k: string) => (e: any) => setForm({ ...form, [k]: e.target.value });

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Time tracking</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Projects</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => { setForm({ ...blank }); setFieldErr(""); }} sx={{ textTransform: "none", fontWeight: 600 }}>New project</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>{["PROJECT", "CUSTOMER", "RATE", "HOURS", "BUDGET USED", "UNBILLED", "STATUS", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={8} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={8} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No projects yet.</TableCell></TableRow>}
              {rows?.map((p) => (
                <TableRow key={p._id} hover>
                  <TableCell sx={cellSx}>{p.name}</TableCell>
                  <TableCell sx={cellSx}>{p.customer_name || "–"}</TableCell>
                  <TableCell sx={cellSx}>{p.billing === "hourly" ? `${formatINR(p.hourly_rate)}/h` : `${formatINR(p.fixed_fee)} fixed`}</TableCell>
                  <TableCell sx={cellSx}>{p.total_hours}</TableCell>
                  <TableCell sx={cellSx}>{p.budget_used_percent === null ? "–" : `${p.budget_used_percent}%`}</TableCell>
                  <TableCell sx={cellSx}>{p.unbilled_hours} h{p.billing === "hourly" ? ` · ${formatINR(p.unbilled_amount)}` : ""}</TableCell>
                  <TableCell sx={cellSx}><Chip size="small" color={p.status === "active" ? "success" : "default"} label={p.status} /></TableCell>
                  <TableCell sx={cellSx} align="right">
                    {canBill && p.unbilled_hours > 0 && <Button size="small" onClick={() => openBill(p)} sx={{ textTransform: "none" }}>Mark as billed</Button>}
                    {canEdit && p.status === "active" && <Button size="small" onClick={() => setStatus(p, "completed")} sx={{ textTransform: "none" }}>Complete</Button>}
                    {canEdit && p.status !== "active" && <Button size="small" onClick={() => setStatus(p, "active")} sx={{ textTransform: "none" }}>Reopen</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <Dialog open={!!form} onClose={() => setForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>New project</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
              <TextField size="small" label="Project name" value={form.name} onChange={set("name")} />
              <TextField select size="small" label="Customer" value={form.customer_id} onChange={set("customer_id")}>
                <MenuItem value="">None</MenuItem>
                {customers.map((c) => <MenuItem key={c.contact_id || c.customer_id} value={c.contact_id || c.customer_id}>{c.contact_name}</MenuItem>)}
              </TextField>
              <TextField select size="small" label="Billing" value={form.billing} onChange={set("billing")}>
                <MenuItem value="hourly">By the hour</MenuItem>
                <MenuItem value="fixed">Fixed fee</MenuItem>
              </TextField>
              {form.billing === "hourly" ? (
                <TextField size="small" label="Hourly rate (₹)" value={form.hourly_rate} onChange={set("hourly_rate")} inputProps={{ inputMode: "decimal" }} />
              ) : (
                <TextField size="small" label="Fixed fee (₹)" value={form.fixed_fee} onChange={set("fixed_fee")} inputProps={{ inputMode: "decimal" }} />
              )}
              <TextField size="small" label="Budget hours (optional)" value={form.budget_hours} onChange={set("budget_hours")} inputProps={{ inputMode: "decimal" }} />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={save} sx={{ textTransform: "none" }}>Save</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!billing} onClose={() => setBilling(null)} fullWidth maxWidth="xs">
        <DialogTitle>Mark {billing?.name} as billed</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
            <Typography sx={{ fontSize: "13px" }}>{billing?.unbilled_hours} unbilled hours{billing?.billing === "hourly" ? ` (${formatINR(billing?.unbilled_amount)})` : ""}. Make the invoice first, then pick it here.</Typography>
            <TextField select size="small" label="Invoice" value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)}>
              {invoices.map((i: any) => <MenuItem key={i.invoice_id} value={i.invoice_id}>{i.invoice_number}</MenuItem>)}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBilling(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" disabled={!invoiceId} onClick={bill} sx={{ textTransform: "none" }}>Mark as billed</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
