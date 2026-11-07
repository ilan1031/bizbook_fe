"use client";

// Landed cost: add freight, duty and handling to the value of the stock a bill
// brought in, shared over its items by value or quantity.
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
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const blank = () => ({ bill_number: "", date: dayjs().format("YYYY-MM-DD"), account_id: "", allocation: "value", charges: [{ description: "Freight", amount: "" }] });

export default function LandedCostPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("landedCost", "create");
  const canDelete = perms?.can("landedCost", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [list, setList] = useState<any[] | null>(null);
  const [lookups, setLookups] = useState<any>({ bills: [], accounts: [] });
  const [error, setError] = useState<string>("");
  const [form, setForm] = useState<any>(null);
  const [formError, setFormError] = useState<string>("");
  const [preview, setPreview] = useState<any>(null);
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
        apiService({ method: "GET", url: "/api/v1/inventory/landed-cost", params: { org_id: orgId } }),
        apiService({ method: "GET", url: "/api/v1/inventory/landed-cost/lookups", params: { org_id: orgId } }),
      ]);
      setList(l.data?.data || []);
      setLookups(lk.data?.data || { bills: [], accounts: [] });
    } catch (e: any) {
      setError(e?.message || "Couldn't load landed costs");
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const payload = (extra = {}) => ({
    org_id: orgId, bill_number: form.bill_number, date: form.date, account_id: form.account_id, allocation: form.allocation,
    charges: form.charges.map((c) => ({ description: c.description, amount: Number(c.amount) })), ...extra,
  });

  const runPreview = async () => {
    setFormError("");
    setPreview(null);
    try {
      const res = await apiService({ method: "POST", url: "/api/v1/inventory/landed-cost", data: payload({ dry_run: true }) });
      setPreview(res.data?.data || null);
    } catch (e: any) {
      setFormError(e?.message || "Couldn't work out the split");
    }
  };

  const book = async () => {
    setBusy(true);
    setFormError("");
    try {
      const res = await apiService({ method: "POST", url: "/api/v1/inventory/landed-cost", data: payload() });
      showMessage?.(res.data?.message || "Booked", "success");
      setForm(null);
      setPreview(null);
      await load();
    } catch (e: any) {
      setFormError(e?.message || "Couldn't book the landed cost");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (r: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/inventory/landed-cost/${r._id}`, params: { org_id: orgId } });
      showMessage?.("Removed", "success");
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't remove", "error");
    }
  };

  const setCharge = (i: number, patch: any) => setForm((f) => ({ ...f, charges: f.charges.map((c, k) => (k === i ? { ...c, ...patch } : c)) }));
  const change = (patch: any) => {
    setPreview(null);
    setForm((f) => ({ ...f, ...patch }));
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Inventory</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Landed cost</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => { setFormError(""); setPreview(null); setForm(blank()); }} sx={{ textTransform: "none", fontWeight: 600 }}>Add landed cost</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Alert severity="info" sx={{ mb: 2 }}>
          Freight, duty and handling are part of what the goods really cost you. Adding them here raises the value of the stock from that bill, so cost of goods sold is right when it sells. A cost for stock that has already been sold should be booked as an expense instead.
        </Alert>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>NUMBER</TableCell>
                <TableCell sx={headCellSx}>DATE</TableCell>
                <TableCell sx={headCellSx}>BILL</TableCell>
                <TableCell sx={headCellSx}>COSTS</TableCell>
                <TableCell sx={headCellSx} align="right">TOTAL</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {!list && <TableRow><TableCell colSpan={6} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {list && list.length === 0 && <TableRow><TableCell colSpan={6} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No landed costs yet.</TableCell></TableRow>}
              {list?.map((r) => (
                <TableRow key={r._id} hover>
                  <TableCell sx={cellSx}>{r.landed_cost_number}</TableCell>
                  <TableCell sx={cellSx}>{dayjs(r.date).format("DD-MM-YYYY")}</TableCell>
                  <TableCell sx={cellSx}>{r.bill_number}{r.vendor_name && <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{r.vendor_name}</Typography>}</TableCell>
                  <TableCell sx={cellSx}>{r.charges.map((c) => c.description || "Cost").join(", ")}<Typography sx={{ fontSize: "12px", color: "#6c718a" }}>shared by {r.allocation === "qty" ? "quantity" : "value"}</Typography></TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(r.total)}</TableCell>
                  <TableCell sx={cellSx} align="right">
                    {canDelete && <IconButton size="small" aria-label={`Remove ${r.landed_cost_number}`} onClick={() => remove(r)}><DeleteOutlineIcon fontSize="small" /></IconButton>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>Add landed cost</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField select size="small" label="Bill" value={form.bill_number} onChange={(e) => change({ bill_number: (e.target as any).value })} fullWidth>
                {lookups.bills.map((b) => (
                  <MenuItem key={b.bill_number} value={b.bill_number}>{b.bill_number} · {b.vendor_name || "vendor"} · {dayjs(b.date).format("DD-MM-YYYY")} · {formatINR(b.total)}</MenuItem>
                ))}
              </TextField>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField size="small" type="date" label="Date" value={form.date} onChange={(e) => change({ date: (e.target as any).value })} InputLabelProps={{ shrink: true }} fullWidth />
                <TextField select size="small" label="Share by" value={form.allocation} onChange={(e) => change({ allocation: (e.target as any).value })} fullWidth>
                  <MenuItem value="value">Value of each item</MenuItem>
                  <MenuItem value="qty">Quantity of each item</MenuItem>
                </TextField>
              </Stack>
              <TextField select size="small" label="Paid from / owed to" value={form.account_id} onChange={(e) => change({ account_id: (e.target as any).value })} fullWidth>
                {lookups.accounts.map((a) => <MenuItem key={a.account_id} value={a.account_id}>{a.account_name}</MenuItem>)}
              </TextField>
              <Typography sx={{ fontWeight: 600, fontSize: "14px" }}>Costs</Typography>
              {form.charges.map((c, i) => (
                <Stack key={i} direction="row" spacing={1}>
                  <TextField size="small" label="Description" value={c.description} onChange={(e) => { setPreview(null); setCharge(i, { description: (e.target as any).value }); }} fullWidth />
                  <TextField size="small" label="Amount" value={c.amount} onChange={(e) => { setPreview(null); setCharge(i, { amount: (e.target as any).value }); }} sx={{ width: 140 }} />
                  {form.charges.length > 1 && <IconButton size="small" aria-label="Remove cost" onClick={() => change({ charges: form.charges.filter((_, k) => k !== i) })}><DeleteOutlineIcon fontSize="small" /></IconButton>}
                </Stack>
              ))}
              <Button size="small" onClick={() => change({ charges: [...form.charges, { description: "", amount: "" }] })} sx={{ textTransform: "none", alignSelf: "flex-start" }}>Add another cost</Button>
              {preview && (
                <Paper variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={headCellSx}>ITEM</TableCell>
                        <TableCell sx={headCellSx} align="right">{form.allocation === "qty" ? "QTY" : "VALUE"}</TableCell>
                        <TableCell sx={headCellSx} align="right">ADDED COST</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {preview.lines.map((l) => (
                        <TableRow key={l.item_id}>
                          <TableCell sx={cellSx}>{l.item_name}</TableCell>
                          <TableCell sx={cellSx} align="right">{form.allocation === "qty" ? l.qty : formatINR(l.base)}</TableCell>
                          <TableCell sx={cellSx} align="right">{formatINR(l.amount)}</TableCell>
                        </TableRow>
                      ))}
                      <TableRow>
                        <TableCell colSpan={2} sx={{ fontWeight: 700 }}>Total added to stock value</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">{formatINR(preview.total)}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </Paper>
              )}
              {formError && <Alert severity="error">{formError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="outlined" onClick={runPreview} disabled={!form?.bill_number} sx={{ textTransform: "none" }}>Preview split</Button>
          <Button variant="contained" onClick={book} disabled={busy || !preview || !form?.account_id} sx={{ textTransform: "none", fontWeight: 600 }}>Book it</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
