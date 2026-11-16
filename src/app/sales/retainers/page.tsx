"use client";

// Retainer invoices: money a customer pays before the work is billed. It is
// held as unearned revenue until you use it against invoices.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const today = () => dayjs().format("YYYY-MM-DD");
// The first list in a response whose items look like customers.
const findCustomers = (v: any, depth = 0): any[] => {
  if (!v || depth > 4) return [];
  if (Array.isArray(v)) return v.length && v[0] && (v[0].contact_id || v[0].customer_id) ? v : [];
  if (typeof v === "object") for (const k of Object.keys(v)) { const r = findCustomers(v[k], depth + 1); if (r.length) return r; }
  return [];
};
const COLORS: any = { draft: "default", sent: "info", "partially paid": "warning", paid: "success", applied: "success", void: "default" };

export default function RetainersPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("retainers", "create");
  const canEdit = perms?.can("retainers", "edit");
  const canVoid = perms?.can("retainers", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [totals, setTotals] = useState<any>({ received: 0, unused: 0 });
  const [customers, setCustomers] = useState<any[]>([]);
  const [banks, setBanks] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"" | "new" | "pay" | "apply">("");
  const [current, setCurrent] = useState<any>(null);
  const [form, setForm] = useState<any>({});
  const [amounts, setAmounts] = useState<any>({});
  const [fieldErr, setFieldErr] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    setError("");
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/retainers", params: { org_id: orgId } });
      setRows(res.data?.data || []);
      setTotals(res.data?.totals || { received: 0, unused: 0 });
    } catch (e: any) {
      setError(e?.message || "Couldn't load retainer invoices");
      setRows([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const openNew = async () => {
    setFieldErr("");
    setForm({ customer_id: "", date: today(), amount: "", description: "" });
    setMode("new");
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/customers", params: { organization_id: orgId, limit: 500 } });
      setCustomers(findCustomers(res.data).map((c: any) => ({ ...c, contact_id: c.contact_id || c.customer_id })));
    } catch {
      setCustomers([]);
    }
  };
  const openPay = async (r: any) => {
    setFieldErr("");
    setCurrent(r);
    setForm({ amount: r.due || "", date: today(), account_id: "", reference: "" });
    setMode("pay");
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/COA/get-coa-list", params: { org_id: orgId } });
      const groups = (res.data?.data || []).filter((g: any) => /cash|bank/i.test(String(g._id)));
      setBanks(groups.flatMap((g: any) => g.accounts || []));
    } catch {
      setBanks([]);
    }
  };
  const openApply = async (r: any) => {
    setFieldErr("");
    setAmounts({});
    setForm({ date: today() });
    try {
      const res = await apiService({ method: "GET", url: `/api/v1/retainers/${r.retainer_number}`, params: { org_id: orgId } });
      setCurrent(res.data?.data);
      setMode("apply");
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't load", "error");
    }
  };

  const submit = async () => {
    setFieldErr("");
    try {
      if (mode === "new") await apiService({ method: "POST", url: "/api/v1/retainers", data: { org_id: orgId, ...form, amount: Number(form.amount) } });
      if (mode === "pay") await apiService({ method: "POST", url: `/api/v1/retainers/${current.retainer_number}/payments`, data: { org_id: orgId, ...form, amount: Number(form.amount) } });
      if (mode === "apply") {
        const applications = Object.entries(amounts).filter(([, v]) => Number(v) > 0).map(([invoice_id, v]) => ({ invoice_id, amount: Number(v) }));
        await apiService({ method: "POST", url: `/api/v1/retainers/${current.retainer_number}/apply`, data: { org_id: orgId, date: form.date, applications } });
      }
      setMode("");
      showMessage?.("Saved", "success");
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't save");
    }
  };
  const voidIt = async (r: any) => {
    try {
      await apiService({ method: "POST", url: `/api/v1/retainers/${r.retainer_number}/void`, data: { org_id: orgId } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't void", "error");
    }
  };
  const set = (k: string) => (e: any) => setForm({ ...form, [k]: e.target.value });

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Sales</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Retainer invoices</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={openNew} sx={{ textTransform: "none", fontWeight: 600 }}>New retainer invoice</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Typography sx={{ fontSize: "13px", color: "#6c718a", mb: 2 }}>Received {formatINR(totals.received)} · Not yet used on invoices {formatINR(totals.unused)}</Typography>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>{["NUMBER", "CUSTOMER", "DATE", "AMOUNT", "RECEIVED", "UNUSED", "STATUS", ""].map((h) => <TableCell key={h} sx={headCellSx} align={["AMOUNT", "RECEIVED", "UNUSED"].includes(h) ? "right" : "left"}>{h}</TableCell>)}</TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={8} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={8} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No retainer invoices yet.</TableCell></TableRow>}
              {rows?.map((r) => (
                <TableRow key={r._id} hover>
                  <TableCell sx={cellSx}>{r.retainer_number}</TableCell>
                  <TableCell sx={cellSx}>{r.customer_name}</TableCell>
                  <TableCell sx={cellSx}>{dayjs(r.date).format("DD-MM-YYYY")}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(r.amount)}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(r.received)}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(r.unused)}</TableCell>
                  <TableCell sx={cellSx}><Chip size="small" color={COLORS[r.status] || "default"} label={r.status} /></TableCell>
                  <TableCell sx={cellSx} align="right">
                    {canEdit && r.status !== "void" && r.due > 0 && <Button size="small" onClick={() => openPay(r)} sx={{ textTransform: "none" }}>Record payment</Button>}
                    {canEdit && r.unused > 0 && <Button size="small" onClick={() => openApply(r)} sx={{ textTransform: "none" }}>Apply to invoices</Button>}
                    {canVoid && ["draft", "sent"].includes(r.status) && <Button size="small" color="error" onClick={() => voidIt(r)} sx={{ textTransform: "none" }}>Void</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <Dialog open={!!mode} onClose={() => setMode("")} fullWidth maxWidth="xs">
        <DialogTitle>{mode === "new" ? "New retainer invoice" : mode === "pay" ? `Record payment · ${current?.retainer_number}` : `Apply · ${current?.retainer_number}`}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
            {mode === "new" && (
              <>
                <TextField select size="small" label="Customer" value={form.customer_id || ""} onChange={set("customer_id")}>
                  {customers.map((c) => <MenuItem key={c.contact_id} value={c.contact_id}>{c.contact_name}</MenuItem>)}
                </TextField>
                <TextField size="small" label="Amount (₹)" value={form.amount} onChange={set("amount")} inputProps={{ inputMode: "decimal" }} helperText="Up to 2 decimals" />
                <TextField size="small" type="date" label="Date" value={form.date} onChange={set("date")} InputLabelProps={{ shrink: true }} />
                <TextField size="small" label="Description" value={form.description} onChange={set("description")} />
              </>
            )}
            {mode === "pay" && (
              <>
                <TextField size="small" label="Amount received (₹)" value={form.amount} onChange={set("amount")} inputProps={{ inputMode: "decimal" }} helperText={`Up to ${formatINR(current?.due)} is still due`} />
                <TextField size="small" type="date" label="Date" value={form.date} onChange={set("date")} InputLabelProps={{ shrink: true }} />
                <TextField select size="small" label="Deposit to" value={form.account_id || ""} onChange={set("account_id")}>
                  {banks.map((a) => <MenuItem key={a.account_id} value={a.account_id}>{a.account_name}</MenuItem>)}
                </TextField>
                <TextField size="small" label="Reference (optional)" value={form.reference} onChange={set("reference")} />
              </>
            )}
            {mode === "apply" && (
              <>
                <Typography sx={{ fontSize: "13px" }}>{formatINR(current?.unused)} of the money received is unused.</Typography>
                <TextField size="small" type="date" label="Date" value={form.date} onChange={set("date")} InputLabelProps={{ shrink: true }} />
                {(current?.open_invoices || []).length === 0 && <Alert severity="info">This customer has no open invoices.</Alert>}
                {(current?.open_invoices || []).map((i: any) => (
                  <TextField key={i.invoice_id} size="small" label={`${i.invoice_number} · due ${formatINR(i.balance ?? i.total)}`} value={amounts[i.invoice_id] ?? ""} onChange={(e) => setAmounts({ ...amounts, [i.invoice_id]: e.target.value })} inputProps={{ inputMode: "decimal" }} />
                ))}
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMode("")} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={submit} sx={{ textTransform: "none" }}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
