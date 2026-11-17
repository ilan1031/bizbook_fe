"use client";

// Bank rules: sort bank statement lines automatically. "When the description
// contains X, it is Y." Preview first, then apply: applying posts an entry for
// each line and marks it matched.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack, Switch, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const blank = { name: "", contains: "", direction: "any", category_account_id: "", account_id: "" };

export default function BankRulesPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("bankRules", "create");
  const canEdit = perms?.can("bankRules", "edit");
  const canDelete = perms?.can("bankRules", "delete");
  const canApply = perms?.can("bankRules", "approve");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [banks, setBanks] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState<any>(null);
  const [fieldErr, setFieldErr] = useState("");
  const [plan, setPlan] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const [r, a] = await Promise.all([
        apiService({ method: "GET", url: "/api/v1/bank-rules", params: { org_id: orgId } }),
        apiService({ method: "GET", url: "/api/v1/COA/get-coa-list", params: { org_id: orgId } }),
      ]);
      setRows(r.data?.data || []);
      const groups = a.data?.data || [];
      const isBankGroup = (g: any) => /cash|bank/i.test(String(g._id));
      setBanks(groups.filter(isBankGroup).flatMap((g: any) => g.accounts || []));
      setCategories(groups.filter((g: any) => !isBankGroup(g)).flatMap((g: any) => (g.accounts || []).map((x: any) => ({ ...x, group: g._id }))));
    } catch (e: any) {
      setError(e?.message || "Couldn't load bank rules");
      setRows([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setFieldErr("");
    try {
      await apiService({ method: "POST", url: "/api/v1/bank-rules", data: { org_id: orgId, ...form } });
      setForm(null);
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't save");
    }
  };
  const toggle = async (r: any) => {
    try {
      await apiService({ method: "PATCH", url: `/api/v1/bank-rules/${r._id}`, data: { org_id: orgId, active: !r.active } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't update", "error");
    }
  };
  const remove = async (r: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/bank-rules/${r._id}`, params: { org_id: orgId } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't delete", "error");
    }
  };
  const run = async (dry_run: boolean) => {
    setBusy(true);
    setError("");
    try {
      const res = await apiService({ method: "POST", url: "/api/v1/bank-rules/apply", data: { org_id: orgId, dry_run } });
      setPlan(res.data?.data);
      showMessage?.(res.data?.message || "Done", dry_run ? "info" : "success");
    } catch (e: any) {
      setError(e?.message || "Couldn't apply the rules");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Banking</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Bank rules</Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          {canApply && <Button variant="outlined" disabled={busy || !rows?.length} onClick={() => run(true)} sx={{ textTransform: "none" }}>Preview</Button>}
          {canCreate && <Button variant="contained" onClick={() => { setForm({ ...blank }); setFieldErr(""); }} sx={{ textTransform: "none", fontWeight: 600 }}>Add rule</Button>}
        </Stack>
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2 }}>{error}</Alert>}
        {plan && (
          <Paper variant="outlined" sx={{ p: 1.5, mb: 2 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }} flexWrap="wrap">
              <Typography sx={{ fontWeight: 600 }}>{plan.dry_run ? "Preview" : "Applied"}</Typography>
              <Chip size="small" label={`${plan.dry_run ? plan.summary.planned : plan.summary.applied} lines`} color="success" />
              {plan.summary.skipped > 0 && <Chip size="small" label={`${plan.summary.skipped} skipped`} color="warning" />}
              {plan.summary.failed > 0 && <Chip size="small" label={`${plan.summary.failed} failed`} color="error" />}
              <Box sx={{ flex: 1 }} />
              {plan.dry_run && canApply && plan.summary.planned > 0 && <Button variant="contained" disabled={busy} onClick={() => run(false)} sx={{ textTransform: "none", fontWeight: 600 }}>Apply to {plan.summary.planned} lines</Button>}
              <Button onClick={() => setPlan(null)} sx={{ textTransform: "none" }}>Close</Button>
            </Stack>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>{["DATE", "DESCRIPTION", "AMOUNT", "RULE", "GOES TO", "RESULT"].map((h) => <TableCell key={h} sx={headCellSx} align={h === "AMOUNT" ? "right" : "left"}>{h}</TableCell>)}</TableRow>
                </TableHead>
                <TableBody>
                  {plan.lines.length === 0 && <TableRow><TableCell colSpan={6} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center" }}>No unmatched line fits a rule.</TableCell></TableRow>}
                  {plan.lines.map((l: any) => (
                    <TableRow key={l.transaction_id}>
                      <TableCell sx={cellSx}>{dayjs(l.date).format("DD-MM-YYYY")}</TableCell>
                      <TableCell sx={cellSx}>{l.description}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(l.amount)}</TableCell>
                      <TableCell sx={cellSx}>{l.rule}</TableCell>
                      <TableCell sx={cellSx}>{l.category}</TableCell>
                      <TableCell sx={cellSx}>{l.status}{l.reason ? ` · ${l.reason}` : ""}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        )}
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>{["RULE", "WHEN THE DESCRIPTION HAS", "MONEY", "GOES TO", "ON", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={6} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={6} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No rules yet.</TableCell></TableRow>}
              {rows?.map((r) => (
                <TableRow key={r._id} hover>
                  <TableCell sx={cellSx}>{r.name}</TableCell>
                  <TableCell sx={cellSx}>&ldquo;{r.contains}&rdquo;</TableCell>
                  <TableCell sx={cellSx}>{r.direction === "any" ? "In or out" : r.direction === "in" ? "Coming in" : "Going out"}</TableCell>
                  <TableCell sx={cellSx}>{r.category_account_name}</TableCell>
                  <TableCell sx={cellSx}><Switch size="small" disabled={!canEdit} checked={r.active} onChange={() => toggle(r)} inputProps={{ "aria-label": `${r.name} on` }} /></TableCell>
                  <TableCell sx={cellSx} align="right">{canDelete && <Button size="small" color="error" onClick={() => remove(r)} sx={{ textTransform: "none" }}>Delete</Button>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <Dialog open={!!form} onClose={() => setForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>Add bank rule</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
              <TextField size="small" label="Rule name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <TextField size="small" label="Description contains" value={form.contains} onChange={(e) => setForm({ ...form, contains: e.target.value })} helperText="Capital letters don't matter. At least 2 characters" />
              <TextField select size="small" label="Money" value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value })}>
                <MenuItem value="any">In or out</MenuItem>
                <MenuItem value="out">Going out (a payment)</MenuItem>
                <MenuItem value="in">Coming in (a receipt)</MenuItem>
              </TextField>
              <TextField select size="small" label="Goes to account" value={form.category_account_id} onChange={(e) => setForm({ ...form, category_account_id: e.target.value })}>
                {categories.map((a) => <MenuItem key={a.account_id} value={a.account_id}>{a.account_name} · {a.group}</MenuItem>)}
              </TextField>
              <TextField select size="small" label="Only for bank account" value={form.account_id} onChange={(e) => setForm({ ...form, account_id: e.target.value })}>
                <MenuItem value="">All bank accounts</MenuItem>
                {banks.map((a) => <MenuItem key={a.account_id} value={a.account_id}>{a.account_name}</MenuItem>)}
              </TextField>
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
