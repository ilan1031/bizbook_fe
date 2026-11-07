"use client";

// Stock transfers: move stock from one warehouse to another. Quantity only;
// the books are unchanged because the business owns the same goods either way.
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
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
const blank = () => ({ date: dayjs().format("YYYY-MM-DD"), from: "", to: "", note: "", lines: [{ item_ref: "", qty: "" }] });

export default function TransfersPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("stockTransfers", "create");
  const canDelete = perms?.can("stockTransfers", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [list, setList] = useState<any[] | null>(null);
  const [lookups, setLookups] = useState<any>({ warehouses: [], items: [] });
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
      const [l, lk] = await Promise.all([
        apiService({ method: "GET", url: "/api/v1/inventory/transfers", params: { org_id: orgId } }),
        apiService({ method: "GET", url: "/api/v1/inventory/transfers/lookups", params: { org_id: orgId } }),
      ]);
      setList(l.data?.data || []);
      setLookups(lk.data?.data || { warehouses: [], items: [] });
    } catch (e: any) {
      setError(e?.message || "Couldn't load transfers");
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const setLine = (i: number, patch: any) => setForm((f: any) => ({ ...f, lines: f.lines.map((l: any, k: number) => (k === i ? { ...l, ...patch } : l)) }));
  const heldAtSource = (itemRef: string) => {
    const it = lookups.items.find((x: any) => x._id === itemRef);
    return it && form?.from ? it.held[form.from] ?? 0 : null;
  };

  const book = async () => {
    setBusy(true);
    setFormError("");
    try {
      const res = await apiService({
        method: "POST",
        url: "/api/v1/inventory/transfers",
        data: { org_id: orgId, date: form.date, from_warehouse_id: form.from, to_warehouse_id: form.to, note: form.note, lines: form.lines.map((l: any) => ({ item_ref: l.item_ref, qty: Number(l.qty) })) },
      });
      showMessage?.(res.data?.message || "Saved", "success");
      setForm(null);
      await load();
    } catch (e: any) {
      setFormError(e?.message || "Couldn't save the transfer");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (t: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/inventory/transfers/${t._id}`, params: { org_id: orgId } });
      showMessage?.("Removed", "success");
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't remove", "error");
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Inventory</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Stock transfers</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => { setFormError(""); setForm(blank()); }} sx={{ textTransform: "none", fontWeight: 600 }}>New transfer</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>NUMBER</TableCell>
                <TableCell sx={headCellSx}>DATE</TableCell>
                <TableCell sx={headCellSx}>FROM → TO</TableCell>
                <TableCell sx={headCellSx}>ITEMS</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {!list && <TableRow><TableCell colSpan={5} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {list && list.length === 0 && <TableRow><TableCell colSpan={5} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No transfers yet.</TableCell></TableRow>}
              {list?.map((t) => (
                <TableRow key={t._id} hover>
                  <TableCell sx={cellSx}>{t.transfer_number}</TableCell>
                  <TableCell sx={cellSx}>{dayjs(t.date).format("DD-MM-YYYY")}</TableCell>
                  <TableCell sx={cellSx}>{t.from_name} → {t.to_name}{t.note && <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{t.note}</Typography>}</TableCell>
                  <TableCell sx={cellSx}>{t.lines.map((l: any) => `${l.item_name} × ${qty(l.qty)}`).join(", ")}</TableCell>
                  <TableCell sx={cellSx} align="right">
                    {canDelete && <IconButton size="small" aria-label={`Remove ${t.transfer_number}`} onClick={() => remove(t)}><DeleteOutlineIcon fontSize="small" /></IconButton>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>New stock transfer</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField size="small" type="date" label="Date" value={form.date} onChange={(e) => setForm({ ...form, date: (e.target as any).value })} InputLabelProps={{ shrink: true }} fullWidth />
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField select size="small" label="From" value={form.from} onChange={(e) => setForm({ ...form, from: (e.target as any).value })} fullWidth>
                  {lookups.warehouses.map((w: any) => <MenuItem key={w._id} value={w._id}>{w.name}</MenuItem>)}
                </TextField>
                <TextField select size="small" label="To" value={form.to} onChange={(e) => setForm({ ...form, to: (e.target as any).value })} fullWidth>
                  {lookups.warehouses.filter((w: any) => w._id !== form.from).map((w: any) => <MenuItem key={w._id} value={w._id}>{w.name}</MenuItem>)}
                </TextField>
              </Stack>
              {form.lines.map((l: any, i: number) => {
                const held = heldAtSource(l.item_ref);
                return (
                  <Stack key={i} direction="row" spacing={1}>
                    <TextField select size="small" label="Item" value={l.item_ref} onChange={(e) => setLine(i, { item_ref: (e.target as any).value })} fullWidth helperText={held === null ? " " : `${qty(held)} available`}>
                      {lookups.items.map((it: any) => <MenuItem key={it._id} value={it._id}>{it.name}</MenuItem>)}
                    </TextField>
                    <TextField size="small" label="Qty" value={l.qty} onChange={(e) => setLine(i, { qty: (e.target as any).value })} sx={{ width: 110 }} />
                    {form.lines.length > 1 && <IconButton size="small" aria-label="Remove line" onClick={() => setForm({ ...form, lines: form.lines.filter((_: any, k: number) => k !== i) })}><DeleteOutlineIcon fontSize="small" /></IconButton>}
                  </Stack>
                );
              })}
              <Button size="small" onClick={() => setForm({ ...form, lines: [...form.lines, { item_ref: "", qty: "" }] })} sx={{ textTransform: "none", alignSelf: "flex-start" }}>Add another item</Button>
              <TextField size="small" label="Note" value={form.note} onChange={(e) => setForm({ ...form, note: (e.target as any).value })} fullWidth />
              {formError && <Alert severity="error">{formError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={book} disabled={busy || !form?.from || !form?.to} sx={{ textTransform: "none", fontWeight: 600 }}>Save transfer</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
