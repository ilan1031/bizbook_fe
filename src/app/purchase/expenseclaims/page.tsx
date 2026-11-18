"use client";

// Expense claims: an employee's out-of-pocket spending. Submitted, then approved
// (it becomes money owed to the employee), then paid from a bank or cash account.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Paper, Stack, Tab, Tabs, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const COLORS: any = { submitted: "warning", approved: "info", paid: "success", rejected: "error", cancelled: "default" };
const TABS = ["all", "submitted", "approved", "paid", "rejected", "cancelled"];
const blankLine = () => ({ date: dayjs().format("YYYY-MM-DD"), description: "", account_id: "", amount: "" });

export default function ExpenseClaimsPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("expenseClaims", "create");
  const canApprove = perms?.can("expenseClaims", "approve");
  const canEdit = perms?.can("expenseClaims", "edit");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [tab, setTab] = useState("all");
  const [error, setError] = useState("");
  const [form, setForm] = useState<any>(null);
  const [fieldErr, setFieldErr] = useState("");
  const [open, setOpen] = useState<any>(null);
  const [pay, setPay] = useState<any>(null);
  const [reject, setReject] = useState<any>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const [c, a] = await Promise.all([
        apiService({ method: "GET", url: "/api/v1/expense-claims", params: { org_id: orgId } }),
        apiService({ method: "GET", url: "/api/v1/COA/get-coa-list", params: { org_id: orgId } }),
      ]);
      setRows(c.data?.data || []);
      setAccounts((a.data?.data || []).flatMap((g: any) => (g.accounts || []).map((x: any) => ({ account_id: x.account_id, account_name: x.account_name, group: String(g._id || "") }))));
    } catch (e: any) {
      setError(e?.message || "Couldn't load claims");
      setRows([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const expenseAccounts = accounts.filter((a) => /expense|cost of goods/i.test(a.group));
  const moneyAccounts = accounts.filter((a) => /^(bank|cash)/i.test(a.group));
  const shown = (rows || []).filter((r) => tab === "all" || r.status === tab);

  const save = async () => {
    setFieldErr("");
    try {
      await apiService({
        method: "POST",
        url: "/api/v1/expense-claims",
        data: { org_id: orgId, employee_name: form.employee_name, title: form.title, lines: form.lines.map((l: any) => ({ ...l, amount: Number(l.amount) })) },
      });
      setForm(null);
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't submit");
    }
  };
  const act = async (c: any, what: string, data: any = {}) => {
    try {
      const res = await apiService({ method: "POST", url: `/api/v1/expense-claims/${c.claim_number}/${what}`, data: { org_id: orgId, ...data } });
      showMessage?.(res.data?.message || "Done", "success");
      return true;
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't do that", "error");
      return false;
    } finally {
      load();
    }
  };
  const setLine = (i: number, patch: any) => setForm({ ...form, lines: form.lines.map((l: any, j: number) => (j === i ? { ...l, ...patch } : l)) });

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Purchases</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Expense claims</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => { setForm({ employee_name: "", title: "", lines: [blankLine()] }); setFieldErr(""); }} sx={{ textTransform: "none", fontWeight: 600 }}>New claim</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" sx={{ mb: 1 }}>
          {TABS.map((t) => <Tab key={t} value={t} label={t} sx={{ textTransform: "capitalize", minHeight: 40 }} />)}
        </Tabs>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>{["CLAIM", "EMPLOYEE", "TITLE", "AMOUNT", "STATUS", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={6} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && shown.length === 0 && <TableRow><TableCell colSpan={6} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No claims here.</TableCell></TableRow>}
              {shown.map((c) => (
                <TableRow key={c._id} hover>
                  <TableCell sx={cellSx}>{c.claim_number}</TableCell>
                  <TableCell sx={cellSx}>{c.employee_name}</TableCell>
                  <TableCell sx={cellSx}>{c.title}{c.reject_reason && <Typography sx={{ fontSize: "12px", color: "error.main" }}>{c.reject_reason}</Typography>}</TableCell>
                  <TableCell sx={cellSx}>{formatINR(c.total)}</TableCell>
                  <TableCell sx={cellSx}><Chip size="small" color={COLORS[c.status]} label={c.status} /></TableCell>
                  <TableCell sx={cellSx} align="right">
                    <Button size="small" onClick={() => setOpen(c)} sx={{ textTransform: "none" }}>View</Button>
                    {canApprove && c.status === "submitted" && <Button size="small" onClick={() => act(c, "approve")} sx={{ textTransform: "none" }}>Approve</Button>}
                    {canApprove && c.status === "submitted" && <Button size="small" color="error" onClick={() => setReject({ claim: c, reason: "" })} sx={{ textTransform: "none" }}>Reject</Button>}
                    {canEdit && c.status === "approved" && <Button size="small" onClick={() => setPay({ claim: c, account_id: "", date: dayjs().format("YYYY-MM-DD") })} sx={{ textTransform: "none" }}>Pay</Button>}
                    {canEdit && c.status === "submitted" && <Button size="small" color="inherit" onClick={() => act(c, "cancel")} sx={{ textTransform: "none" }}>Withdraw</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Dialog open={!!form} onClose={() => setForm(null)} fullWidth maxWidth="md">
        <DialogTitle>New expense claim</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField size="small" fullWidth label="Employee" value={form.employee_name} onChange={(e) => setForm({ ...form, employee_name: e.target.value })} />
                <TextField size="small" fullWidth label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} helperText="e.g. Client visit, Chennai" />
              </Stack>
              {form.lines.map((l: any, i: number) => (
                <Stack key={i} direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ sm: "center" }}>
                  <TextField size="small" type="date" label="Date" value={l.date} onChange={(e) => setLine(i, { date: e.target.value })} InputLabelProps={{ shrink: true }} sx={{ minWidth: 150 }} />
                  <TextField size="small" fullWidth label="What for" value={l.description} onChange={(e) => setLine(i, { description: e.target.value })} />
                  <TextField size="small" select label="Expense account" value={l.account_id} onChange={(e) => setLine(i, { account_id: e.target.value })} sx={{ minWidth: 200 }}>
                    {expenseAccounts.map((a) => <MenuItem key={a.account_id} value={a.account_id}>{a.account_name}</MenuItem>)}
                  </TextField>
                  <TextField size="small" label="Amount (₹)" value={l.amount} onChange={(e) => setLine(i, { amount: e.target.value })} inputProps={{ inputMode: "decimal" }} sx={{ maxWidth: 130 }} />
                  <IconButton aria-label="Remove line" disabled={form.lines.length < 2} onClick={() => setForm({ ...form, lines: form.lines.filter((_: any, j: number) => j !== i) })}>×</IconButton>
                </Stack>
              ))}
              <Box><Button size="small" onClick={() => setForm({ ...form, lines: [...form.lines, blankLine()] })} sx={{ textTransform: "none" }}>Add a line</Button></Box>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={save} sx={{ textTransform: "none" }}>Submit</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!open} onClose={() => setOpen(null)} fullWidth maxWidth="sm">
        <DialogTitle>{open?.claim_number} · {open?.title}</DialogTitle>
        <DialogContent>
          {open?.lines.map((l: any, i: number) => (
            <Box key={i} sx={{ display: "flex", justifyContent: "space-between", gap: 2, py: 0.5, borderBottom: "1px solid #f0f0f4" }}>
              <Typography sx={{ fontSize: "13px" }}>{dayjs(l.date).format("DD-MM-YYYY")} · {l.description} <span style={{ color: "#6c718a" }}>({l.account_name})</span></Typography>
              <Typography sx={{ fontSize: "13px" }}>{formatINR(l.amount)}</Typography>
            </Box>
          ))}
          <Typography sx={{ mt: 1.5, fontWeight: 600, textAlign: "right" }}>Total {open ? formatINR(open.total) : ""}</Typography>
          {open?.decided_by_name && <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>Decided by {open.decided_by_name}</Typography>}
        </DialogContent>
        <DialogActions><Button onClick={() => setOpen(null)} sx={{ textTransform: "none" }}>Close</Button></DialogActions>
      </Dialog>

      <Dialog open={!!pay} onClose={() => setPay(null)} fullWidth maxWidth="xs">
        <DialogTitle>Pay {pay?.claim.employee_name}</DialogTitle>
        <DialogContent>
          {pay && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Typography>{formatINR(pay.claim.total)} for {pay.claim.title}</Typography>
              <TextField size="small" select label="Paid from" value={pay.account_id} onChange={(e) => setPay({ ...pay, account_id: e.target.value })}>
                {moneyAccounts.map((a) => <MenuItem key={a.account_id} value={a.account_id}>{a.account_name}</MenuItem>)}
              </TextField>
              <TextField size="small" type="date" label="Date" value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} InputLabelProps={{ shrink: true }} />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPay(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={async () => { if (await act(pay.claim, "pay", { account_id: pay.account_id, date: pay.date })) setPay(null); }} sx={{ textTransform: "none" }}>Mark as paid</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!reject} onClose={() => setReject(null)} fullWidth maxWidth="xs">
        <DialogTitle>Reject {reject?.claim.claim_number}</DialogTitle>
        <DialogContent>
          <TextField sx={{ mt: 1 }} size="small" fullWidth multiline minRows={2} label="Why" value={reject?.reason || ""} onChange={(e) => setReject({ ...reject, reason: e.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReject(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button color="error" variant="contained" onClick={async () => { if (await act(reject.claim, "reject", { reason: reject.reason })) setReject(null); }} sx={{ textTransform: "none" }}>Reject</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
