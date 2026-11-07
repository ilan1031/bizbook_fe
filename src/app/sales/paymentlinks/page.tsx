"use client";

// Payment links: make a Razorpay link for an unpaid invoice, share or email it,
// and the payment is recorded automatically once the customer pays.
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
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
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const COLORS: Record<string, "default" | "success" | "warning" | "error" | "info"> = { created: "info", processing: "warning", paid: "success", cancelled: "default", expired: "default" };

export default function PaymentLinksPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("paymentLinks", "create");
  const canCancel = perms?.can("paymentLinks", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [links, setLinks] = useState<any[] | null>(null);
  const [configured, setConfigured] = useState<boolean>(true);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [error, setError] = useState<string>("");
  const [form, setForm] = useState<any>(null);
  const [formError, setFormError] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const [l, inv] = await Promise.all([
        apiService({ method: "GET", url: "/api/v1/payment-links", params: { org_id: orgId } }),
        apiService({ method: "GET", url: "/api/v1/payment-links/invoices", params: { org_id: orgId } }),
      ]);
      setLinks(l.data?.data || []);
      setConfigured(l.data?.configured !== false);
      setInvoices(inv.data?.data || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load payment links");
      setLinks([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const picked = invoices.find((i) => i.invoice_id === form?.invoice_id);

  const create = async () => {
    setBusy(true);
    setFormError("");
    try {
      const res = await apiService({ method: "POST", url: "/api/v1/payment-links", data: { org_id: orgId, invoice_id: form.invoice_id, amount: form.amount || undefined, send_email: form.send_email } });
      showMessage?.(res.data?.emailed ? "Payment link created and emailed" : "Payment link created", "success");
      setForm(null);
      await load();
    } catch (e: any) {
      setFormError(e?.message || "Couldn't create the link");
    } finally {
      setBusy(false);
    }
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      showMessage?.("Link copied", "success");
    } catch {
      showMessage?.(url, "info");
    }
  };

  const cancel = async (l: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/payment-links/${l._id}`, params: { org_id: orgId } });
      showMessage?.("Link cancelled", "success");
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't cancel", "error");
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Sales</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Payment links</Typography>
        </Box>
        {canCreate && <Button variant="contained" disabled={!configured} onClick={() => { setFormError(""); setForm({ invoice_id: "", amount: "", send_email: true }); }} sx={{ textTransform: "none", fontWeight: 600 }}>New payment link</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {!configured && <Alert severity="warning" sx={{ mb: 2 }}>Online payments aren&apos;t set up yet. Add the Razorpay keys on the server to turn payment links on.</Alert>}
        <Alert severity="info" sx={{ mb: 2 }}>
          When a customer pays through the link, the payment is recorded against the invoice for you. Links work for 14 days.
        </Alert>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>INVOICE</TableCell>
                <TableCell sx={headCellSx}>CUSTOMER</TableCell>
                <TableCell sx={headCellSx} align="right">AMOUNT</TableCell>
                <TableCell sx={headCellSx}>STATUS</TableCell>
                <TableCell sx={headCellSx}>CREATED</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {!links && <TableRow><TableCell colSpan={6} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {links && links.length === 0 && <TableRow><TableCell colSpan={6} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No payment links yet.</TableCell></TableRow>}
              {links?.map((l) => (
                <TableRow key={l._id} hover>
                  <TableCell sx={cellSx}>{l.invoice_number}</TableCell>
                  <TableCell sx={cellSx}>{l.customer_name}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(l.amount)}</TableCell>
                  <TableCell sx={cellSx}><Chip size="small" color={COLORS[l.status] || "default"} label={l.status} />{l.paid_at && <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{dayjs(l.paid_at).format("DD-MM-YYYY")}</Typography>}</TableCell>
                  <TableCell sx={cellSx}>{dayjs(l.createdAt).format("DD-MM-YYYY")}</TableCell>
                  <TableCell sx={cellSx} align="right">
                    {l.status === "created" && <Button size="small" onClick={() => copy(l.short_url)} sx={{ textTransform: "none" }}>Copy link</Button>}
                    {l.status === "created" && canCancel && <Button size="small" color="error" onClick={() => cancel(l)} sx={{ textTransform: "none" }}>Cancel</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>New payment link</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField select size="small" label="Invoice" value={form.invoice_id} onChange={(e) => setForm({ ...form, invoice_id: (e.target as any).value, amount: "" })} fullWidth>
                {invoices.map((i) => <MenuItem key={i.invoice_id} value={i.invoice_id}>{i.invoice_number} · {i.customer_name} · {formatINR(i.balance)}</MenuItem>)}
              </TextField>
              <TextField size="small" label="Amount" placeholder={picked ? String(picked.balance) : ""} helperText="Leave empty to collect the full balance" value={form.amount} onChange={(e) => setForm({ ...form, amount: (e.target as any).value })} fullWidth />
              <FormControlLabel control={<Checkbox checked={form.send_email} disabled={!picked?.email} onChange={(e) => setForm({ ...form, send_email: e.target.checked })} />} label={picked && !picked.email ? "Email it to the customer (no email on file)" : "Email it to the customer"} />
              {formError && <Alert severity="error">{formError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={create} disabled={busy || !form?.invoice_id} sx={{ textTransform: "none", fontWeight: 600 }}>Create link</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
