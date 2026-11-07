"use client";

// Batch and serial tracking: choose how an item's units are told apart, then
// register batches (with expiry) or serial numbers as they arrive and issue
// them as they leave. Book stock still moves with bills and invoices.
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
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
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const qty = (n: number) => Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 4 });
const fmt = (d: any) => (d ? dayjs(d).format("DD-MM-YYYY") : "–");

export default function BatchesPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("batchTracking", "create");
  const canEdit = perms?.can("batchTracking", "edit");
  const canDelete = perms?.can("batchTracking", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [items, setItems] = useState<any[]>([]);
  const [lots, setLots] = useState<any[] | null>(null);
  const [filters, setFilters] = useState<any>({ item: "", status: "in_stock", expiring: "" });
  const [error, setError] = useState<string>("");
  const [form, setForm] = useState<any>(null);
  const [issue, setIssue] = useState<any>(null);
  const [formError, setFormError] = useState<string>("");

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const [lk, l] = await Promise.all([
        apiService({ method: "GET", url: "/api/v1/inventory/batches/lookups", params: { org_id: orgId } }),
        apiService({ method: "GET", url: "/api/v1/inventory/batches", params: { org_id: orgId, item: filters.item || undefined, status: filters.status, expiring: filters.expiring || undefined } }),
      ]);
      setItems(lk.data?.data || []);
      setLots(l.data?.data || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load batches");
    }
  }, [orgId, filters]);
  useEffect(() => {
    load();
  }, [load]);

  const setTracking = async (it: any, tracking: string) => {
    try {
      await apiService({ method: "PATCH", url: `/api/v1/inventory/batches/tracking/${it._id}`, data: { org_id: orgId, tracking } });
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't change tracking", "error");
    }
  };

  const itemOf = (id: string) => items.find((i) => i._id === id);
  const receive = async () => {
    setFormError("");
    const it = itemOf(form.item_ref);
    try {
      const data: any = { org_id: orgId, item_ref: form.item_ref, received_on: form.received_on, note: form.note };
      if (it?.tracking === "serial") data.numbers = form.numbers;
      else Object.assign(data, { number: form.number, qty: Number(form.qty), mfg_date: form.mfg_date || undefined, expiry_date: form.expiry_date || undefined });
      const res = await apiService({ method: "POST", url: "/api/v1/inventory/batches", data });
      showMessage?.(res.data?.message || "Saved", "success");
      setForm(null);
      await load();
    } catch (e: any) {
      setFormError(e?.message || "Couldn't register the stock");
    }
  };

  const doIssue = async () => {
    setFormError("");
    try {
      await apiService({ method: "POST", url: `/api/v1/inventory/batches/${issue.lot._id}/issue`, data: { org_id: orgId, qty: Number(issue.qty), date: issue.date, reference: issue.reference } });
      setIssue(null);
      await load();
    } catch (e: any) {
      setFormError(e?.message || "Couldn't save");
    }
  };

  const remove = async (l: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/inventory/batches/${l._id}`, params: { org_id: orgId } });
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't remove", "error");
    }
  };

  const trackedItems = items.filter((i) => i.tracking !== "none");

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Inventory</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Batch &amp; serial tracking</Typography>
        </Box>
        {canCreate && (
          <Button variant="contained" disabled={!trackedItems.length} onClick={() => { setFormError(""); setForm({ item_ref: "", number: "", numbers: "", qty: "", mfg_date: "", expiry_date: "", received_on: dayjs().format("YYYY-MM-DD"), note: "" }); }} sx={{ textTransform: "none", fontWeight: 600 }}>
            Register stock
          </Button>
        )}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Alert severity="info" sx={{ mb: 2 }}>
          Receive goods on a bill first, then register their batch or serial numbers here. A batch can&apos;t hold more than the stock you have on hand.
        </Alert>

        <Typography sx={{ fontWeight: 600, fontSize: "14px", mb: 1 }}>How each item is tracked</Typography>
        <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>ITEM</TableCell>
                <TableCell sx={headCellSx} align="right">ON HAND</TableCell>
                <TableCell sx={headCellSx} align="right">NOT YET REGISTERED</TableCell>
                <TableCell sx={headCellSx}>TRACKING</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.length === 0 && <TableRow><TableCell colSpan={4} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 3 }}>No stock items.</TableCell></TableRow>}
              {items.map((it) => (
                <TableRow key={it._id}>
                  <TableCell sx={cellSx}>{it.name}</TableCell>
                  <TableCell sx={cellSx} align="right">{qty(it.stock_qty)} {it.unit}</TableCell>
                  <TableCell sx={cellSx} align="right">{it.tracking === "none" ? "–" : qty(it.unassigned)}</TableCell>
                  <TableCell sx={cellSx}>
                    <TextField select size="small" value={it.tracking} disabled={!canEdit} onChange={(e) => setTracking(it, (e.target as any).value)} sx={{ minWidth: 130 }} inputProps={{ "aria-label": `Tracking for ${it.name}` }}>
                      <MenuItem value="none">Not tracked</MenuItem>
                      <MenuItem value="batch">By batch</MenuItem>
                      <MenuItem value="serial">By serial no.</MenuItem>
                    </TextField>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 2 }}>
          <TextField select size="small" label="Item" value={filters.item} onChange={(e) => setFilters({ ...filters, item: (e.target as any).value })} sx={{ minWidth: 200 }}>
            <MenuItem value="">All items</MenuItem>
            {trackedItems.map((it) => <MenuItem key={it._id} value={it._id}>{it.name}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Show" value={filters.status} onChange={(e) => setFilters({ ...filters, status: (e.target as any).value })} sx={{ minWidth: 150 }}>
            <MenuItem value="in_stock">In stock</MenuItem>
            <MenuItem value="used">Used up</MenuItem>
            <MenuItem value="all">All</MenuItem>
          </TextField>
          <TextField select size="small" label="Expiry" value={filters.expiring} onChange={(e) => setFilters({ ...filters, expiring: (e.target as any).value })} sx={{ minWidth: 170 }}>
            <MenuItem value="">Any</MenuItem>
            <MenuItem value="0">Expired</MenuItem>
            <MenuItem value="30">Expiring in 30 days</MenuItem>
            <MenuItem value="90">Expiring in 90 days</MenuItem>
          </TextField>
        </Stack>

        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>NUMBER</TableCell>
                <TableCell sx={headCellSx}>ITEM</TableCell>
                <TableCell sx={headCellSx} align="right">LEFT</TableCell>
                <TableCell sx={headCellSx}>RECEIVED</TableCell>
                <TableCell sx={headCellSx}>EXPIRY</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {!lots && <TableRow><TableCell colSpan={6} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {lots && lots.length === 0 && <TableRow><TableCell colSpan={6} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>Nothing registered.</TableCell></TableRow>}
              {lots?.map((l) => (
                <TableRow key={l._id} hover>
                  <TableCell sx={cellSx}>{l.number} <Chip size="small" label={l.kind} sx={{ ml: 0.5 }} /></TableCell>
                  <TableCell sx={cellSx}>{l.item_name}</TableCell>
                  <TableCell sx={cellSx} align="right">{qty(l.qty)}{l.kind === "batch" && <Typography component="span" sx={{ fontSize: "12px", color: "#6c718a" }}> / {qty(l.received_qty)}</Typography>}</TableCell>
                  <TableCell sx={cellSx}>{fmt(l.received_on)}</TableCell>
                  <TableCell sx={cellSx}>
                    {fmt(l.expiry_date)}
                    {l.expired && <Chip size="small" color="error" label="Expired" sx={{ ml: 0.5 }} />}
                    {!l.expired && l.days_to_expiry !== null && l.days_to_expiry <= 30 && l.qty > 0 && <Chip size="small" color="warning" label={`${l.days_to_expiry} days`} sx={{ ml: 0.5 }} />}
                  </TableCell>
                  <TableCell sx={cellSx} align="right">
                    {canEdit && l.qty > 0 && <Button size="small" onClick={() => { setFormError(""); setIssue({ lot: l, qty: l.kind === "serial" ? "1" : "", date: dayjs().format("YYYY-MM-DD"), reference: "" }); }} sx={{ textTransform: "none" }}>Issue</Button>}
                    {canDelete && !l.issues?.length && <IconButton size="small" aria-label={`Remove ${l.number}`} onClick={() => remove(l)}><DeleteOutlineIcon fontSize="small" /></IconButton>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>Register stock</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField select size="small" label="Item" value={form.item_ref} onChange={(e) => setForm({ ...form, item_ref: (e.target as any).value })} fullWidth
                helperText={form.item_ref ? `${qty(itemOf(form.item_ref)?.unassigned)} not yet registered` : " "}>
                {trackedItems.map((it) => <MenuItem key={it._id} value={it._id}>{it.name} ({it.tracking})</MenuItem>)}
              </TextField>
              {itemOf(form.item_ref)?.tracking === "serial" ? (
                <TextField size="small" label="Serial numbers (one per line or comma separated)" value={form.numbers} onChange={(e) => setForm({ ...form, numbers: (e.target as any).value })} multiline minRows={3} fullWidth />
              ) : (
                <>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <TextField size="small" label="Batch number" value={form.number} onChange={(e) => setForm({ ...form, number: (e.target as any).value })} fullWidth />
                    <TextField size="small" label="Quantity" value={form.qty} onChange={(e) => setForm({ ...form, qty: (e.target as any).value })} fullWidth />
                  </Stack>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                    <TextField size="small" type="date" label="Made on" value={form.mfg_date} onChange={(e) => setForm({ ...form, mfg_date: (e.target as any).value })} InputLabelProps={{ shrink: true }} fullWidth />
                    <TextField size="small" type="date" label="Expires on" value={form.expiry_date} onChange={(e) => setForm({ ...form, expiry_date: (e.target as any).value })} InputLabelProps={{ shrink: true }} fullWidth />
                  </Stack>
                </>
              )}
              <TextField size="small" type="date" label="Received on" value={form.received_on} onChange={(e) => setForm({ ...form, received_on: (e.target as any).value })} InputLabelProps={{ shrink: true }} fullWidth />
              {formError && <Alert severity="error">{formError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={receive} disabled={!form?.item_ref} sx={{ textTransform: "none", fontWeight: 600 }}>Save</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(issue)} onClose={() => setIssue(null)} fullWidth maxWidth="xs">
        <DialogTitle>Issue {issue?.lot?.number}</DialogTitle>
        <DialogContent>
          {issue && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {issue.lot.kind === "batch" && <TextField size="small" label={`Quantity (up to ${qty(issue.lot.qty)})`} value={issue.qty} onChange={(e) => setIssue({ ...issue, qty: (e.target as any).value })} fullWidth />}
              <TextField size="small" type="date" label="Date" value={issue.date} onChange={(e) => setIssue({ ...issue, date: (e.target as any).value })} InputLabelProps={{ shrink: true }} fullWidth />
              <TextField size="small" label="Reference (invoice number)" value={issue.reference} onChange={(e) => setIssue({ ...issue, reference: (e.target as any).value })} fullWidth />
              {formError && <Alert severity="error">{formError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIssue(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={doIssue} sx={{ textTransform: "none", fontWeight: 600 }}>Issue</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
