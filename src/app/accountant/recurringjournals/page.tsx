"use client";

// Recurring journals: an entry that posts itself every week, month, quarter or
// year (rent, depreciation, loan interest, accruals). Due ones are posted each
// night; "Post now" posts what is due today.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Paper, Stack, Switch, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const emptyLines = () => [{ account_id: "", side: "Debit", amount: "" }, { account_id: "", side: "Credit", amount: "" }];

export default function RecurringJournalsPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("recurringJournals", "create");
  const canEdit = perms?.can("recurringJournals", "edit");
  const canDelete = perms?.can("recurringJournals", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState<any>(null);
  const [fieldErr, setFieldErr] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const [r, a] = await Promise.all([
        apiService({ method: "GET", url: "/api/v1/recurring-journals", params: { org_id: orgId } }),
        apiService({ method: "GET", url: "/api/v1/COA/get-coa-list", params: { org_id: orgId } }),
      ]);
      setRows(r.data?.data || []);
      setAccounts((a.data?.data || []).flatMap((g: any) => (g.accounts || []).map((x: any) => ({ account_id: x.account_id, account_name: x.account_name, group: g._id }))));
    } catch (e: any) {
      setError(e?.message || "Couldn't load recurring journals");
      setRows([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const totals = (lines: any[]) => {
    const sum = (side: string) => lines.filter((l) => l.side === side).reduce((t, l) => t + Math.round((Number(l.amount) || 0) * 100), 0) / 100;
    return { debit: sum("Debit"), credit: sum("Credit") };
  };
  const save = async () => {
    setFieldErr("");
    try {
      await apiService({
        method: "POST",
        url: "/api/v1/recurring-journals",
        data: { org_id: orgId, name: form.name, frequency: form.frequency, start_date: form.start_date, end_date: form.end_date || undefined, notes: form.notes, lines: form.lines.map((l: any) => ({ account_id: l.account_id, side: l.side, amount: Number(l.amount) })) },
      });
      setForm(null);
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't save");
    }
  };
  const run = async (t: any) => {
    try {
      const res = await apiService({ method: "POST", url: `/api/v1/recurring-journals/${t._id}/run`, data: { org_id: orgId } });
      showMessage?.(res.data?.message || "Done", "success");
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't post", "error");
    }
    load();
  };
  const toggle = async (t: any) => {
    try {
      await apiService({ method: "PATCH", url: `/api/v1/recurring-journals/${t._id}`, data: { org_id: orgId, active: !t.active } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't update", "error");
    }
  };
  const remove = async (t: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/recurring-journals/${t._id}`, params: { org_id: orgId } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't delete", "error");
    }
  };
  const setLine = (i: number, k: string, v: any) => setForm({ ...form, lines: form.lines.map((l: any, n: number) => (n === i ? { ...l, [k]: v } : l)) });

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Accountant</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Recurring journals</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => { setForm({ name: "", frequency: "monthly", start_date: dayjs().format("YYYY-MM-DD"), end_date: "", notes: "", lines: emptyLines() }); setFieldErr(""); }} sx={{ textTransform: "none", fontWeight: 600 }}>New recurring journal</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>{["NAME", "REPEATS", "AMOUNT", "NEXT ENTRY", "POSTED", "ON", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={7} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No recurring journals yet.</TableCell></TableRow>}
              {rows?.map((t) => (
                <TableRow key={t._id} hover>
                  <TableCell sx={cellSx}>{t.name}{t.last_error && <Typography sx={{ fontSize: "12px", color: "error.main" }}>{t.last_error}</Typography>}</TableCell>
                  <TableCell sx={cellSx}>{t.frequency}</TableCell>
                  <TableCell sx={cellSx}>{formatINR(t.amount)}</TableCell>
                  <TableCell sx={cellSx}>{t.active ? dayjs(t.next_date).format("DD-MM-YYYY") : <Chip size="small" label="Off" />}</TableCell>
                  <TableCell sx={cellSx}>{t.runs}</TableCell>
                  <TableCell sx={cellSx}><Switch size="small" disabled={!canEdit} checked={t.active} onChange={() => toggle(t)} inputProps={{ "aria-label": `${t.name} on` }} /></TableCell>
                  <TableCell sx={cellSx} align="right">
                    {canCreate && t.active && <Button size="small" onClick={() => run(t)} sx={{ textTransform: "none" }}>Post now</Button>}
                    {canDelete && <Button size="small" color="error" onClick={() => remove(t)} sx={{ textTransform: "none" }}>Delete</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <Dialog open={!!form} onClose={() => setForm(null)} fullWidth maxWidth="md">
        <DialogTitle>New recurring journal</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField size="small" label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} sx={{ flex: 1 }} />
                <TextField select size="small" label="Repeats" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} sx={{ minWidth: 140 }}>
                  {["weekly", "monthly", "quarterly", "yearly"].map((f) => <MenuItem key={f} value={f}>{f}</MenuItem>)}
                </TextField>
                <TextField size="small" type="date" label="First entry" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} InputLabelProps={{ shrink: true }} />
                <TextField size="small" type="date" label="Last entry (optional)" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} InputLabelProps={{ shrink: true }} />
              </Stack>
              {form.lines.map((l: any, i: number) => (
                <Stack key={i} direction="row" spacing={1}>
                  <TextField select size="small" label="Account" value={l.account_id} onChange={(e) => setLine(i, "account_id", e.target.value)} sx={{ flex: 1 }}>
                    {accounts.map((a) => <MenuItem key={a.account_id} value={a.account_id}>{a.account_name} · {a.group}</MenuItem>)}
                  </TextField>
                  <TextField select size="small" label="Side" value={l.side} onChange={(e) => setLine(i, "side", e.target.value)} sx={{ width: 110 }}>
                    <MenuItem value="Debit">Debit</MenuItem>
                    <MenuItem value="Credit">Credit</MenuItem>
                  </TextField>
                  <TextField size="small" label="Amount (₹)" value={l.amount} onChange={(e) => setLine(i, "amount", e.target.value)} inputProps={{ inputMode: "decimal" }} sx={{ width: 140 }} />
                  <IconButton size="small" aria-label="Remove line" disabled={form.lines.length <= 2} onClick={() => setForm({ ...form, lines: form.lines.filter((_x: any, n: number) => n !== i) })}><DeleteOutlineIcon fontSize="small" /></IconButton>
                </Stack>
              ))}
              <Stack direction="row" spacing={2} alignItems="center">
                <Button size="small" onClick={() => setForm({ ...form, lines: [...form.lines, { account_id: "", side: "Debit", amount: "" }] })} sx={{ textTransform: "none" }}>Add a line</Button>
                <Typography sx={{ fontSize: "13px", color: totals(form.lines).debit === totals(form.lines).credit ? "success.main" : "error.main" }}>Debits {formatINR(totals(form.lines).debit)} · Credits {formatINR(totals(form.lines).credit)}</Typography>
              </Stack>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={save} sx={{ textTransform: "none" }}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
