"use client";

// Fixed assets: the register, monthly depreciation posted to the books, the
// schedule of each asset, and disposal.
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
const EMPTY = { name: "", description: "", purchase_date: dayjs().format("YYYY-MM-DD"), cost: "", salvage_value: "0", method: "straight_line", useful_life_months: "60", rate: "15", asset_account_id: "", expense_account_id: "" };

const Select = ({ label, value, onChange, options }: any) => (
  <TextField select fullWidth size="small" label={label} value={value} onChange={(e) => onChange((e.target as any).value)}>
    {options.map((o) => (
      <MenuItem key={o.account_id} value={o.account_id}>{o.account_name}</MenuItem>
    ))}
  </TextField>
);

export default function FixedAssetsPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("fixedAssets", "create");
  const canEdit = perms?.can("fixedAssets", "edit");
  const canDelete = perms?.can("fixedAssets", "delete");

  const [orgId, setOrgId] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  const [form, setForm] = useState<any>(null); // add / edit
  const [formError, setFormError] = useState<string>("");
  const [runOpen, setRunOpen] = useState<boolean>(false);
  const [upTo, setUpTo] = useState<string>(dayjs().endOf("month").format("YYYY-MM-DD"));
  const [preview, setPreview] = useState<any>(null);
  const [schedule, setSchedule] = useState<any>(null);
  const [disposing, setDisposing] = useState<any>(null);
  const [dispose, setDispose] = useState<any>({ date: dayjs().format("YYYY-MM-DD"), proceeds: "0", proceeds_account_id: "", gain_loss_account_id: "" });
  const [disposeError, setDisposeError] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/fixed-assets", params: { org_id: orgId, up_to: dayjs().endOf("month").format("YYYY-MM-DD") } });
      setData(res.data?.data || null);
    } catch (e: any) {
      setError(e?.message || "Couldn't load the fixed assets");
    } finally {
      setLoading(false);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setBusy(true);
    setFormError("");
    try {
      const body = { org_id: orgId, ...form };
      if (form._id) await apiService({ method: "PATCH", url: `/api/v1/fixed-assets/${form._id}`, data: body });
      else await apiService({ method: "POST", url: "/api/v1/fixed-assets", data: body });
      showMessage?.(form._id ? "Saved" : "Asset added", "success");
      setForm(null);
      await load();
    } catch (e: any) {
      setFormError(e?.message || "Couldn't save");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (a: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/fixed-assets/${a._id}`, params: { org_id: orgId } });
      showMessage?.("Deleted", "success");
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't delete", "error");
    }
  };

  const openRun = async () => {
    setRunOpen(true);
    await refreshPreview(upTo);
  };
  const refreshPreview = async (date: string) => {
    setPreview(null);
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/fixed-assets/depreciation/preview", params: { org_id: orgId, up_to: date } });
      setPreview(res.data?.data || null);
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't work out the depreciation", "error");
    }
  };
  const run = async () => {
    setBusy(true);
    try {
      const res = await apiService({ method: "POST", url: "/api/v1/fixed-assets/depreciation/run", data: { org_id: orgId, up_to: upTo } });
      showMessage?.(res.data?.message || "Posted", "success");
      setRunOpen(false);
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't post depreciation", "error");
    } finally {
      setBusy(false);
    }
  };

  const openSchedule = async (a: any) => {
    setSchedule({ asset: a, rows: null });
    try {
      const res = await apiService({ method: "GET", url: `/api/v1/fixed-assets/${a._id}/schedule`, params: { org_id: orgId } });
      setSchedule({ asset: a, rows: res.data?.data?.schedule || [] });
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't load the schedule", "error");
      setSchedule(null);
    }
  };

  const doDispose = async () => {
    setBusy(true);
    setDisposeError("");
    try {
      await apiService({ method: "POST", url: `/api/v1/fixed-assets/${disposing._id}/dispose`, data: { org_id: orgId, ...dispose } });
      showMessage?.("Asset disposed of", "success");
      setDisposing(null);
      await load();
    } catch (e: any) {
      setDisposeError(e?.message || "Couldn't dispose of the asset");
    } finally {
      setBusy(false);
    }
  };

  const accounts = data?.accounts || { asset: [], expense: [], proceeds: [], income: [], loss: [] };
  const set = (k: string) => (v: any) => setForm((f) => ({ ...f, [k]: v }));
  const locked = form?._id && !form.can_change_figures;
  const bookValue = disposing ? disposing.book_value : 0;
  const gain = disposing ? Number(dispose.proceeds || 0) - bookValue : 0;

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 1.5, justifyContent: "space-between", alignItems: { md: "center" } }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Accountant</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Fixed assets</Typography>
        </Box>
        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
          {canEdit && (
            <Button variant="outlined" onClick={openRun} sx={{ textTransform: "none" }}>
              Post depreciation{data?.totals?.due_amount ? ` (${formatINR(data.totals.due_amount)} due)` : ""}
            </Button>
          )}
          {canCreate && (
            <Button variant="contained" onClick={() => { setFormError(""); setForm({ ...EMPTY }); }} sx={{ textTransform: "none", fontWeight: 600 }}>
              Add asset
            </Button>
          )}
        </Stack>
      </Box>

      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {data && (
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
            {[["COST", data.totals.cost], ["DEPRECIATION SO FAR", data.totals.accumulated], ["BOOK VALUE", data.totals.book_value]].map(([label, value]) => (
              <Paper key={label as string} variant="outlined" sx={{ p: 2, flex: 1 }}>
                <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{label}</Typography>
                <Typography sx={{ fontSize: "20px", fontWeight: 600 }}>{formatINR(value)}</Typography>
              </Paper>
            ))}
          </Stack>
        )}
        <Alert severity="info" sx={{ mb: 2 }}>
          Book the purchase the usual way (a bill, an expense or a journal to the asset account). The register works out the depreciation and posts it month by month.
        </Alert>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>ASSET</TableCell>
                <TableCell sx={headCellSx}>BOUGHT</TableCell>
                <TableCell sx={headCellSx} align="right">COST</TableCell>
                <TableCell sx={headCellSx} align="right">BOOK VALUE</TableCell>
                <TableCell sx={headCellSx}>DEPRECIATION</TableCell>
                <TableCell sx={headCellSx}>STATUS</TableCell>
                <TableCell sx={headCellSx} align="right">ACTIONS</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && (
                <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>
              )}
              {!loading && data?.assets.length === 0 && (
                <TableRow><TableCell colSpan={7} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No fixed assets yet.</TableCell></TableRow>
              )}
              {data?.assets.map((a) => (
                <TableRow key={a._id} hover>
                  <TableCell sx={cellSx}>
                    <Typography sx={{ fontSize: "13px", fontWeight: 600 }}>{a.name}</Typography>
                    <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{a.asset_id}</Typography>
                  </TableCell>
                  <TableCell sx={cellSx}>{dayjs(a.purchase_date).format("DD-MM-YYYY")}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(a.cost)}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(a.book_value)}</TableCell>
                  <TableCell sx={cellSx}>
                    {a.method === "wdv" ? `${a.rate}% a year (written down)` : `${a.useful_life_months} months, straight line`}
                    <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>
                      {a.months_posted}/{a.months_total} months posted{a.due_months > 0 ? ` · ${a.due_months} due` : ""}
                    </Typography>
                  </TableCell>
                  <TableCell sx={cellSx}>
                    <Chip size="small" variant="outlined" color={a.status === "disposed" ? "default" : "success"} label={a.status === "disposed" ? `Disposed ${dayjs(a.disposal.date).format("DD-MM-YYYY")}` : "In use"} />
                  </TableCell>
                  <TableCell sx={cellSx} align="right">
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
                      <Button size="small" onClick={() => openSchedule(a)} sx={{ textTransform: "none" }}>Schedule</Button>
                      {canEdit && a.status === "active" && <Button size="small" onClick={() => { setFormError(""); setForm({ ...a, cost: String(a.cost), salvage_value: String(a.salvage_value), useful_life_months: String(a.useful_life_months), rate: String(a.rate) }); }} sx={{ textTransform: "none" }}>Edit</Button>}
                      {canDelete && a.status === "active" && <Button size="small" color="warning" onClick={() => { setDisposeError(""); setDispose({ date: dayjs().format("YYYY-MM-DD"), proceeds: "0", proceeds_account_id: "", gain_loss_account_id: "" }); setDisposing(a); }} sx={{ textTransform: "none" }}>Dispose</Button>}
                      {canDelete && a.months_posted === 0 && a.status === "active" && <Button size="small" color="error" onClick={() => remove(a)} sx={{ textTransform: "none" }}>Delete</Button>}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      {/* Add / edit */}
      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>{form?._id ? "Edit asset" : "Add a fixed asset"}</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {locked && <Alert severity="info">Depreciation has been posted, so only the name and description can change.</Alert>}
              <TextField size="small" label="Name" value={form.name} onChange={(e) => set("name")((e.target as any).value)} fullWidth />
              <TextField size="small" label="Description (optional)" value={form.description} onChange={(e) => set("description")((e.target as any).value)} fullWidth />
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField size="small" type="date" label="Purchase date" value={form.purchase_date} disabled={locked} onChange={(e) => set("purchase_date")((e.target as any).value)} InputLabelProps={{ shrink: true }} fullWidth />
                <TextField size="small" label="Cost" value={form.cost} disabled={locked} onChange={(e) => set("cost")((e.target as any).value)} fullWidth />
                <TextField size="small" label="Salvage value" value={form.salvage_value} disabled={locked} onChange={(e) => set("salvage_value")((e.target as any).value)} fullWidth />
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField select size="small" label="Method" value={form.method} disabled={locked} onChange={(e) => set("method")((e.target as any).value)} fullWidth>
                  <MenuItem value="straight_line">Straight line</MenuItem>
                  <MenuItem value="wdv">Written-down value</MenuItem>
                </TextField>
                {form.method === "wdv" ? (
                  <TextField size="small" label="Yearly rate %" value={form.rate} disabled={locked} onChange={(e) => set("rate")((e.target as any).value)} fullWidth />
                ) : (
                  <TextField size="small" label="Useful life (months)" value={form.useful_life_months} disabled={locked} onChange={(e) => set("useful_life_months")((e.target as any).value)} fullWidth />
                )}
              </Stack>
              <Select label="Asset account" value={form.asset_account_id} onChange={set("asset_account_id")} options={accounts.asset} />
              <Select label="Depreciation expense account" value={form.expense_account_id} onChange={set("expense_account_id")} options={accounts.expense} />
              {formError && <Alert severity="error">{formError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={busy} sx={{ textTransform: "none", fontWeight: 600 }}>Save</Button>
        </DialogActions>
      </Dialog>

      {/* Post depreciation */}
      <Dialog open={runOpen} onClose={() => setRunOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Post depreciation</DialogTitle>
        <DialogContent>
          <TextField size="small" type="date" label="Up to (month end)" value={upTo} onChange={(e) => { setUpTo((e.target as any).value); refreshPreview((e.target as any).value); }} InputLabelProps={{ shrink: true }} sx={{ mt: 1, mb: 2 }} />
          {!preview && <CircularProgress size={22} />}
          {preview && preview.items.length === 0 && <Alert severity="success">Nothing is due up to this date.</Alert>}
          {preview && preview.items.length > 0 && (
            <Table size="small">
              <TableBody>
                {preview.items.map((i) => (
                  <TableRow key={i._id}>
                    <TableCell sx={cellSx}>{i.name}<Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{i.months} month{i.months === 1 ? "" : "s"}: {i.from} to {i.to}</Typography></TableCell>
                    <TableCell sx={cellSx} align="right">{formatINR(i.amount)}</TableCell>
                  </TableRow>
                ))}
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Total to post</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">{formatINR(preview.total)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}
          <Typography sx={{ fontSize: "12px", color: "#6c718a", mt: 2 }}>One journal is posted per asset per month, dated the last day of the month.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRunOpen(false)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={run} disabled={busy || !preview || preview.items.length === 0} sx={{ textTransform: "none", fontWeight: 600 }}>Post</Button>
        </DialogActions>
      </Dialog>

      {/* Schedule */}
      <Dialog open={Boolean(schedule)} onClose={() => setSchedule(null)} fullWidth maxWidth="md">
        <DialogTitle>Depreciation schedule · {schedule?.asset.name}</DialogTitle>
        <DialogContent>
          {!schedule?.rows && <CircularProgress size={22} />}
          {schedule?.rows && (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={headCellSx}>MONTH</TableCell>
                    <TableCell sx={headCellSx} align="right">DEPRECIATION</TableCell>
                    <TableCell sx={headCellSx} align="right">ACCUMULATED</TableCell>
                    <TableCell sx={headCellSx} align="right">BOOK VALUE</TableCell>
                    <TableCell sx={headCellSx}>POSTED</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {schedule.rows.map((r) => (
                    <TableRow key={r.month}>
                      <TableCell sx={cellSx}>{dayjs(r.date).format("MMM YYYY")}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(r.amount)}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(r.accumulated)}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(r.book_value)}</TableCell>
                      <TableCell sx={cellSx}>{r.posted ? <Chip size="small" color="success" variant="outlined" label={r.journal_id} /> : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setSchedule(null)} sx={{ textTransform: "none" }}>Close</Button></DialogActions>
      </Dialog>

      {/* Dispose */}
      <Dialog open={Boolean(disposing)} onClose={() => setDisposing(null)} fullWidth maxWidth="sm">
        <DialogTitle>Dispose of {disposing?.name}</DialogTitle>
        <DialogContent>
          {disposing && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Typography sx={{ fontSize: "13px", color: "#6c718a" }}>Book value today: <b>{formatINR(bookValue)}</b>. Post depreciation up to the month before the sale first.</Typography>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField size="small" type="date" label="Date" value={dispose.date} onChange={(e) => setDispose({ ...dispose, date: (e.target as any).value })} InputLabelProps={{ shrink: true }} fullWidth />
                <TextField size="small" label="Sale proceeds" value={dispose.proceeds} onChange={(e) => setDispose({ ...dispose, proceeds: (e.target as any).value })} fullWidth />
              </Stack>
              {Number(dispose.proceeds || 0) > 0 && <Select label="Money went into" value={dispose.proceeds_account_id} onChange={(v) => setDispose({ ...dispose, proceeds_account_id: v })} options={accounts.proceeds} />}
              {gain !== 0 && (
                <Select
                  label={gain > 0 ? `Gain of ${formatINR(gain)} goes to` : `Loss of ${formatINR(Math.abs(gain))} goes to`}
                  value={dispose.gain_loss_account_id}
                  onChange={(v) => setDispose({ ...dispose, gain_loss_account_id: v })}
                  options={gain > 0 ? accounts.income : accounts.loss}
                />
              )}
              {disposeError && <Alert severity="error">{disposeError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDisposing(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" color="warning" onClick={doDispose} disabled={busy} sx={{ textTransform: "none", fontWeight: 600 }}>Dispose</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
