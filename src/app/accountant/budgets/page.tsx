"use client";

// Budgets: a monthly amount for each income and expense account over twelve
// months, and how the books are doing against it.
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
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const monthLabel = (m: string) => dayjs(`${m}-01`).format("MMM YY");
const twelve = () => Array(12).fill("");

export default function BudgetsPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("budgets", "create");
  const canEdit = perms?.can("budgets", "edit");
  const canDelete = perms?.can("budgets", "delete");

  const [orgId, setOrgId] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string>("");
  const [form, setForm] = useState<any>(null);
  const [formError, setFormError] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);
  const [selected, setSelected] = useState<any>(null);
  const [report, setReport] = useState<any>(null);
  const [fromMonth, setFromMonth] = useState<string>("");
  const [toMonth, setToMonth] = useState<string>("");
  const [reporting, setReporting] = useState<boolean>(false);

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/budgets", params: { org_id: orgId } });
      setData(res.data?.data || null);
    } catch (e: any) {
      setError(e?.message || "Couldn't load the budgets");
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const runReport = async (budget: any, from?: string, to?: string) => {
    setSelected(budget);
    setReporting(true);
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/reports/budget-vs-actual", params: { org_id: orgId, budget_id: budget._id, ...(from ? { from_month: from } : {}), ...(to ? { to_month: to } : {}) } });
      const d = res.data?.data;
      setReport(d);
      setFromMonth(d.from_month);
      setToMonth(d.to_month);
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't compare with the books", "error");
    } finally {
      setReporting(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setFormError("");
    try {
      const payload = { org_id: orgId, name: form.name, start_month: form.start_month, lines: form.lines.map((l) => ({ account_id: l.account_id, amounts: l.amounts.map((a) => (a === "" ? 0 : Number(a))) })) };
      if (form._id) await apiService({ method: "PATCH", url: `/api/v1/budgets/${form._id}`, data: payload });
      else await apiService({ method: "POST", url: "/api/v1/budgets", data: payload });
      showMessage?.("Budget saved", "success");
      setForm(null);
      await load();
      setReport(null);
    } catch (e: any) {
      setFormError(e?.message || "Couldn't save the budget");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (b: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/budgets/${b._id}`, params: { org_id: orgId } });
      showMessage?.("Deleted", "success");
      if (selected?._id === b._id) {
        setSelected(null);
        setReport(null);
      }
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't delete", "error");
    }
  };

  const edit = (b: any) => {
    setFormError("");
    setForm({ _id: b._id, name: b.name, start_month: b.start_month, lines: b.lines.map((l) => ({ account_id: l.account_id, amounts: l.amounts.map((a) => (a ? String(a) : "")) })) });
  };
  const blank = () => {
    setFormError("");
    setForm({ name: "", start_month: dayjs().startOf("year").format("YYYY-MM"), lines: [] });
  };

  const accounts = data?.accounts || [];
  const used = new Set((form?.lines || []).map((l) => l.account_id));
  const setLine = (i: number, patch: any) => setForm((f) => ({ ...f, lines: f.lines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)) }));
  const setAmount = (i: number, j: number, v: string) => setForm((f) => ({ ...f, lines: f.lines.map((l, idx) => (idx === i ? { ...l, amounts: l.amounts.map((a, k) => (k === j ? v : a)) } : l)) }));
  const months = form?.start_month && /^\d{4}-\d{2}$/.test(form.start_month) ? Array.from({ length: 12 }, (_, i) => dayjs(`${form.start_month}-01`).add(i, "month").format("YYYY-MM")) : [];

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Accountant</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Budgets</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={blank} sx={{ textTransform: "none", fontWeight: 600 }}>New budget</Button>}
      </Box>

      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {!data && !error && <CircularProgress size={24} />}
        {data && data.budgets.length === 0 && <Alert severity="info">No budgets yet. Create one to see how your income and spending compare with the plan.</Alert>}
        <Stack spacing={1.5}>
          {data?.budgets.map((b) => (
            <Paper key={b._id} variant="outlined" sx={{ p: 2, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap", borderColor: selected?._id === b._id ? "primary.main" : undefined }}>
              <Box>
                <Typography sx={{ fontWeight: 600 }}>{b.name}</Typography>
                <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{monthLabel(b.start_month)} to {monthLabel(b.end_month)} · {b.lines.length} account{b.lines.length === 1 ? "" : "s"}</Typography>
              </Box>
              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                <Button size="small" variant="outlined" onClick={() => runReport(b)} sx={{ textTransform: "none" }}>Budget vs actual</Button>
                {canEdit && <Button size="small" onClick={() => edit(b)} sx={{ textTransform: "none" }}>Edit</Button>}
                {canDelete && <Button size="small" color="error" onClick={() => remove(b)} sx={{ textTransform: "none" }}>Delete</Button>}
              </Stack>
            </Paper>
          ))}
        </Stack>

        {selected && (
          <Box sx={{ mt: 3 }}>
            <Typography sx={{ fontSize: "16px", fontWeight: 600, mb: 1.5 }}>{selected.name}: budget vs actual</Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 2 }}>
              <TextField select size="small" label="From" value={fromMonth} onChange={(e) => setFromMonth((e.target as any).value)} sx={{ minWidth: 140 }}>
                {(report?.budget.months || []).map((m) => <MenuItem key={m} value={m}>{monthLabel(m)}</MenuItem>)}
              </TextField>
              <TextField select size="small" label="To" value={toMonth} onChange={(e) => setToMonth((e.target as any).value)} sx={{ minWidth: 140 }}>
                {(report?.budget.months || []).map((m) => <MenuItem key={m} value={m}>{monthLabel(m)}</MenuItem>)}
              </TextField>
              <Button variant="contained" onClick={() => runReport(selected, fromMonth, toMonth)} disabled={reporting} sx={{ textTransform: "none", fontWeight: 600 }}>Run</Button>
            </Stack>
            {reporting && <CircularProgress size={22} />}
            {report && !reporting && (
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={headCellSx}>ACCOUNT</TableCell>
                      <TableCell sx={headCellSx} align="right">BUDGET</TableCell>
                      <TableCell sx={headCellSx} align="right">ACTUAL</TableCell>
                      <TableCell sx={headCellSx} align="right">VARIANCE</TableCell>
                      <TableCell sx={headCellSx} align="right">USED</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {["income", "expense"].map((kind) => (
                      <React.Fragment key={kind}>
                        <TableRow><TableCell colSpan={5} sx={{ ...cellSx, fontWeight: 700, bgcolor: "#f6f6fa" }}>{kind === "income" ? "Income" : "Expenses"}</TableCell></TableRow>
                        {report.rows.filter((r) => r.kind === kind).length === 0 && (
                          <TableRow><TableCell colSpan={5} sx={{ ...cellSx, pl: 3, color: "#9a9db0" }}>Nothing</TableCell></TableRow>
                        )}
                        {report.rows.filter((r) => r.kind === kind).map((r) => (
                          <TableRow key={r.account_id} hover>
                            <TableCell sx={{ ...cellSx, pl: 3 }}>
                              {r.account_name}
                              {!r.budgeted && <Chip size="small" label="not budgeted" variant="outlined" sx={{ ml: 1, height: 20 }} />}
                            </TableCell>
                            <TableCell sx={cellSx} align="right">{formatINR(r.budget)}</TableCell>
                            <TableCell sx={cellSx} align="right">{formatINR(r.actual)}</TableCell>
                            <TableCell sx={{ ...cellSx, color: r.variance < 0 ? "error.main" : r.variance > 0 ? "success.main" : "inherit" }} align="right">{formatINR(r.variance)}</TableCell>
                            <TableCell sx={cellSx} align="right">{r.percent_used === null ? "–" : `${r.percent_used}%`}</TableCell>
                          </TableRow>
                        ))}
                        <TableRow>
                          <TableCell sx={{ ...cellSx, fontWeight: 600 }}>Total {kind === "income" ? "income" : "expenses"}</TableCell>
                          <TableCell sx={{ ...cellSx, fontWeight: 600 }} align="right">{formatINR(report.totals[kind].budget)}</TableCell>
                          <TableCell sx={{ ...cellSx, fontWeight: 600 }} align="right">{formatINR(report.totals[kind].actual)}</TableCell>
                          <TableCell sx={cellSx} /><TableCell sx={cellSx} />
                        </TableRow>
                      </React.Fragment>
                    ))}
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }}>Net (income less expenses)</TableCell>
                      <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">{formatINR(report.totals.net.budget)}</TableCell>
                      <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">{formatINR(report.totals.net.actual)}</TableCell>
                      <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">{formatINR(report.totals.net.actual - report.totals.net.budget)}</TableCell>
                      <TableCell sx={{ borderTop: "2px solid #4C526C" }} />
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            )}
            <Typography sx={{ fontSize: "12px", color: "#6c718a", mt: 1 }}>Variance is favourable (green) when income is above plan or spending is below it.</Typography>
          </Box>
        )}
      </Box>

      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="lg">
        <DialogTitle>{form?._id ? "Edit budget" : "New budget"}</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField size="small" label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: (e.target as any).value })} fullWidth />
                <TextField size="small" type="month" label="Starts in" value={form.start_month} onChange={(e) => setForm({ ...form, start_month: (e.target as any).value })} InputLabelProps={{ shrink: true }} sx={{ minWidth: 180 }} />
              </Stack>
              <TextField
                select size="small" label="Add an account" value="" onChange={(e) => setForm({ ...form, lines: [...form.lines, { account_id: (e.target as any).value, amounts: twelve() }] })}
              >
                {accounts.filter((a) => !used.has(a.account_id)).map((a) => (
                  <MenuItem key={a.account_id} value={a.account_id}>{a.kind === "income" ? "Income" : "Expense"} · {a.account_name}</MenuItem>
                ))}
              </TextField>
              <TableContainer component={Paper} variant="outlined">
                <Table size="small" sx={{ minWidth: 1100 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={headCellSx}>ACCOUNT</TableCell>
                      <TableCell sx={headCellSx}>EVERY MONTH</TableCell>
                      {months.map((m) => <TableCell key={m} sx={headCellSx} align="right">{monthLabel(m).toUpperCase()}</TableCell>)}
                      <TableCell />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {form.lines.length === 0 && (
                      <TableRow><TableCell colSpan={15} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center" }}>Add the income and expense accounts you want to plan.</TableCell></TableRow>
                    )}
                    {form.lines.map((l, i) => {
                      const a = accounts.find((x) => x.account_id === l.account_id);
                      return (
                        <TableRow key={l.account_id}>
                          <TableCell sx={{ ...cellSx, minWidth: 160 }}>{a?.account_name || l.account_id}<Typography sx={{ fontSize: "11px", color: "#6c718a" }}>{a?.kind}</Typography></TableCell>
                          <TableCell sx={cellSx}>
                            <TextField size="small" placeholder="fill" sx={{ width: 90 }} onChange={(e) => setLine(i, { amounts: Array(12).fill((e.target as any).value) })} />
                          </TableCell>
                          {l.amounts.map((v, j) => (
                            <TableCell key={j} sx={cellSx}>
                              <TextField size="small" value={v} onChange={(e) => setAmount(i, j, (e.target as any).value)} sx={{ width: 90 }} inputProps={{ style: { textAlign: "right" } }} />
                            </TableCell>
                          ))}
                          <TableCell sx={cellSx}>
                            <IconButton size="small" aria-label="Remove account" onClick={() => setForm({ ...form, lines: form.lines.filter((_, k) => k !== i) })}><DeleteOutlineIcon fontSize="small" /></IconButton>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
              {formError && <Alert severity="error">{formError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={busy} sx={{ textTransform: "none", fontWeight: 600 }}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
