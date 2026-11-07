"use client";

// The investment register, shared by Company Investments (posted to the books
// at cost) and Personal Wealth (the owner's own record, never in the books).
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
import apiService from "../../services/axiosService";
import { useSnackbar } from "../../components/SnackbarProvider";
import { usePermissions } from "../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
export const KIND_LABELS: Record<string, string> = {
  fixed_deposit: "Fixed deposit", mutual_fund: "Mutual fund", shares: "Shares", bonds: "Bonds", gold: "Gold", loan_given: "Loan given", property: "Property", other: "Other",
};
const blank = () => ({ name: "", kind: "fixed_deposit", institution: "", purchase_date: dayjs().format("YYYY-MM-DD"), cost: "", interest_rate: "", maturity_date: "", note: "", pay_account_id: "", already_held: false });

export default function InvestmentRegister({ scope }: { scope: "company" | "personal" }) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const page = scope === "company" ? "investments" : "personalWealth";
  const canCreate = perms?.can(page, "create");
  const canEdit = perms?.can(page, "edit");
  const canDelete = perms?.can(page, "delete");
  const company = scope === "company";
  const [orgId, setOrgId] = useState<string | null>(null);
  const [tab, setTab] = useState<string>("active");
  const [rows, setRows] = useState<any[] | null>(null);
  const [totals, setTotals] = useState<any>({ cost: 0, current_value: 0, gain: 0, by_kind: {} });
  const [payAccounts, setPayAccounts] = useState<any[]>([]);
  const [error, setError] = useState<string>("");
  const [form, setForm] = useState<any>(null);
  const [formError, setFormError] = useState<string>("");
  const [valueFor, setValueFor] = useState<any>(null);
  const [closeFor, setCloseFor] = useState<any>(null);
  const [busy, setBusy] = useState<boolean>(false);

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const base = `/api/v1/wealth/${scope}`;
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const [l, lk] = await Promise.all([
        apiService({ method: "GET", url: `${base}/investments`, params: { org_id: orgId, status: tab } }),
        apiService({ method: "GET", url: `${base}/lookups`, params: { org_id: orgId } }),
      ]);
      setRows(l.data?.data || []);
      setTotals(l.data?.totals || { cost: 0, current_value: 0, gain: 0, by_kind: {} });
      setPayAccounts(lk.data?.data?.pay_accounts || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load investments");
      setRows([]);
    }
  }, [orgId, tab, base]);
  useEffect(() => {
    load();
  }, [load]);

  const run = async (fn: () => Promise<any>, setErr: (m: string) => void, done: () => void) => {
    setBusy(true);
    setErr("");
    try {
      await fn();
      done();
      await load();
    } catch (e: any) {
      setErr(e?.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const create = () =>
    run(
      () => apiService({ method: "POST", url: `${base}/investments`, data: { org_id: orgId, ...form, cost: Number(form.cost), interest_rate: form.interest_rate || undefined, maturity_date: form.maturity_date || undefined, pay_account_id: form.pay_account_id || undefined } }),
      setFormError,
      () => setForm(null)
    );
  const saveValue = () =>
    run(() => apiService({ method: "POST", url: `${base}/investments/${valueFor._id}/valuations`, data: { org_id: orgId, date: valueFor.date, value: Number(valueFor.value), note: valueFor.note } }), setFormError, () => setValueFor(null));
  const saveClose = () =>
    run(() => apiService({ method: "POST", url: `${base}/investments/${closeFor._id}/close`, data: { org_id: orgId, date: closeFor.date, proceeds: Number(closeFor.proceeds), deposit_account_id: closeFor.deposit_account_id || undefined } }), setFormError, () => setCloseFor(null));
  const remove = async (r: any) => {
    try {
      await apiService({ method: "DELETE", url: `${base}/investments/${r._id}`, params: { org_id: orgId } });
      showMessage?.("Deleted", "success");
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't delete", "error");
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Wealth</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>{company ? "Company investments" : "Personal wealth"}</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => { setFormError(""); setForm(blank()); }} sx={{ textTransform: "none", fontWeight: 600 }}>Add holding</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Alert severity="info" sx={{ mb: 2 }}>
          {company
            ? "Purchases and sales are posted to your books at cost. Updating a value here changes this register only, so your balance sheet stays at what you paid until you sell or mature the holding."
            : "This is your own record. Nothing here is posted to the company books."}
        </Alert>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
          <Paper variant="outlined" sx={{ p: 2, flex: 1 }}><Typography sx={{ fontSize: "12px", color: "#6c718a" }}>INVESTED</Typography><Typography sx={{ fontSize: "22px", fontWeight: 600 }}>{formatINR(totals.cost)}</Typography></Paper>
          <Paper variant="outlined" sx={{ p: 2, flex: 1 }}><Typography sx={{ fontSize: "12px", color: "#6c718a" }}>CURRENT VALUE</Typography><Typography sx={{ fontSize: "22px", fontWeight: 600 }}>{formatINR(totals.current_value)}</Typography></Paper>
          <Paper variant="outlined" sx={{ p: 2, flex: 1 }}><Typography sx={{ fontSize: "12px", color: "#6c718a" }}>GAIN / LOSS</Typography><Typography sx={{ fontSize: "22px", fontWeight: 600, color: totals.gain < 0 ? "error.main" : "success.main" }}>{formatINR(totals.gain)}</Typography></Paper>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
          <Chip label="Holding" color={tab === "active" ? "primary" : "default"} onClick={() => setTab("active")} />
          <Chip label="Sold or matured" color={tab === "closed" ? "primary" : "default"} onClick={() => setTab("closed")} />
        </Stack>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>HOLDING</TableCell>
                <TableCell sx={headCellSx} align="right">INVESTED</TableCell>
                <TableCell sx={headCellSx} align="right">{tab === "closed" ? "RECEIVED" : "VALUE"}</TableCell>
                <TableCell sx={headCellSx} align="right">GAIN</TableCell>
                <TableCell sx={headCellSx}>MATURITY</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={6} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={6} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>Nothing here yet.</TableCell></TableRow>}
              {rows?.map((r) => (
                <TableRow key={r._id} hover>
                  <TableCell sx={cellSx}>
                    <Typography sx={{ fontSize: "13px", fontWeight: 600 }}>{r.name}</Typography>
                    <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{[KIND_LABELS[r.kind], r.institution, r.interest_rate ? `${r.interest_rate}%` : ""].filter(Boolean).join(" · ")}</Typography>
                  </TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(r.cost)}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(r.current_value)}{r.valued_on && r.status === "active" && <Typography sx={{ fontSize: "11px", color: "#6c718a" }}>as on {dayjs(r.valued_on).format("DD-MM-YYYY")}</Typography>}</TableCell>
                  <TableCell sx={{ ...cellSx, color: r.gain < 0 ? "error.main" : "success.main" }} align="right">{formatINR(r.gain)} <Typography component="span" sx={{ fontSize: "11px" }}>({r.gain_percent}%)</Typography></TableCell>
                  <TableCell sx={cellSx}>
                    {r.maturity_date ? dayjs(r.maturity_date).format("DD-MM-YYYY") : "–"}
                    {r.matured && <Chip size="small" color="warning" label="Matured" sx={{ ml: 0.5 }} />}
                    {r.maturing_soon && <Chip size="small" color="info" label={`${r.days_to_maturity}d`} sx={{ ml: 0.5 }} />}
                  </TableCell>
                  <TableCell sx={cellSx} align="right">
                    {r.status === "active" && canEdit && <Button size="small" onClick={() => { setFormError(""); setValueFor({ ...r, date: dayjs().format("YYYY-MM-DD"), value: String(r.current_value), note: "" }); }} sx={{ textTransform: "none" }}>Update value</Button>}
                    {r.status === "active" && canEdit && <Button size="small" onClick={() => { setFormError(""); setCloseFor({ ...r, date: dayjs().format("YYYY-MM-DD"), proceeds: String(r.current_value), deposit_account_id: "" }); }} sx={{ textTransform: "none" }}>{r.kind === "fixed_deposit" ? "Mature" : "Sell"}</Button>}
                    {r.status === "active" && canDelete && <IconButton size="small" aria-label={`Delete ${r.name}`} onClick={() => remove(r)}><DeleteOutlineIcon fontSize="small" /></IconButton>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>Add holding</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField size="small" label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: (e.target as any).value })} fullWidth />
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField select size="small" label="Type" value={form.kind} onChange={(e) => setForm({ ...form, kind: (e.target as any).value })} fullWidth>
                  {Object.entries(KIND_LABELS).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
                </TextField>
                <TextField size="small" label="Bank / fund house / broker" value={form.institution} onChange={(e) => setForm({ ...form, institution: (e.target as any).value })} fullWidth />
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField size="small" type="date" label="Bought on" value={form.purchase_date} onChange={(e) => setForm({ ...form, purchase_date: (e.target as any).value })} InputLabelProps={{ shrink: true }} fullWidth />
                <TextField size="small" label="Amount invested (₹)" value={form.cost} onChange={(e) => setForm({ ...form, cost: (e.target as any).value })} fullWidth />
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField size="small" label="Interest rate % (optional)" value={form.interest_rate} onChange={(e) => setForm({ ...form, interest_rate: (e.target as any).value })} fullWidth />
                <TextField size="small" type="date" label="Matures on (optional)" value={form.maturity_date} onChange={(e) => setForm({ ...form, maturity_date: (e.target as any).value })} InputLabelProps={{ shrink: true }} fullWidth />
              </Stack>
              {company && (
                <>
                  <FormControlLabel control={<Checkbox checked={form.already_held} onChange={(e) => setForm({ ...form, already_held: e.target.checked })} />} label="Already held before I started using BizBooks (no payment to record)" />
                  {!form.already_held && (
                    <TextField select size="small" label="Paid from" value={form.pay_account_id} onChange={(e) => setForm({ ...form, pay_account_id: (e.target as any).value })} fullWidth>
                      {payAccounts.map((a) => <MenuItem key={a.account_id} value={a.account_id}>{a.account_name}</MenuItem>)}
                    </TextField>
                  )}
                </>
              )}
              {formError && <Alert severity="error">{formError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={create} disabled={busy || !form?.name || !form?.cost} sx={{ textTransform: "none", fontWeight: 600 }}>Save</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(valueFor)} onClose={() => setValueFor(null)} fullWidth maxWidth="xs">
        <DialogTitle>Update value of {valueFor?.name}</DialogTitle>
        <DialogContent>
          {valueFor && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField size="small" type="date" label="As on" value={valueFor.date} onChange={(e) => setValueFor({ ...valueFor, date: (e.target as any).value })} InputLabelProps={{ shrink: true }} fullWidth />
              <TextField size="small" label="Value (₹)" value={valueFor.value} onChange={(e) => setValueFor({ ...valueFor, value: (e.target as any).value })} fullWidth />
              <TextField size="small" label="Note (e.g. NAV 52.31)" value={valueFor.note} onChange={(e) => setValueFor({ ...valueFor, note: (e.target as any).value })} fullWidth />
              {valueFor.valuations?.length > 0 && <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>Earlier: {valueFor.valuations.slice(0, 4).map((v: any) => `${dayjs(v.date).format("DD-MM-YY")} ${formatINR(v.value)}`).join(" · ")}</Typography>}
              {formError && <Alert severity="error">{formError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setValueFor(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={saveValue} disabled={busy} sx={{ textTransform: "none", fontWeight: 600 }}>Save value</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(closeFor)} onClose={() => setCloseFor(null)} fullWidth maxWidth="xs">
        <DialogTitle>{closeFor?.kind === "fixed_deposit" ? "Mature" : "Sell"} {closeFor?.name}</DialogTitle>
        <DialogContent>
          {closeFor && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField size="small" type="date" label="Date" value={closeFor.date} onChange={(e) => setCloseFor({ ...closeFor, date: (e.target as any).value })} InputLabelProps={{ shrink: true }} fullWidth />
              <TextField size="small" label="Amount received (₹)" value={closeFor.proceeds} onChange={(e) => setCloseFor({ ...closeFor, proceeds: (e.target as any).value })} fullWidth helperText={`Invested ${formatINR(closeFor.cost)}`} />
              {company && (
                <TextField select size="small" label="Received into" value={closeFor.deposit_account_id} onChange={(e) => setCloseFor({ ...closeFor, deposit_account_id: (e.target as any).value })} fullWidth>
                  {payAccounts.map((a) => <MenuItem key={a.account_id} value={a.account_id}>{a.account_name}</MenuItem>)}
                </TextField>
              )}
              {formError && <Alert severity="error">{formError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCloseFor(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={saveClose} disabled={busy} sx={{ textTransform: "none", fontWeight: 600 }}>Confirm</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
