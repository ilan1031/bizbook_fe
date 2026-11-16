"use client";

// Payroll: the people you pay, and a pay run for each month with a payslip line
// for everyone and the PF, ESI, professional tax and TDS totals to pay over.
// The pay run is a register; it does not post to the books.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Checkbox, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Paper, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tabs, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../services/axiosService";
import { useSnackbar } from "../../components/SnackbarProvider";
import { usePermissions } from "../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const blank = { name: "", designation: "", pan: "", uan: "", basic: "", hra: "", other_allowances: "", professional_tax: "", tds: "", pf_enabled: true, esi_enabled: false };

export default function PayrollPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("payroll", "create");
  const canEdit = perms?.can("payroll", "edit");
  const canDelete = perms?.can("payroll", "delete");
  const canFinalize = perms?.can("payroll", "approve");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [tab, setTab] = useState(0);
  const [staff, setStaff] = useState<any[] | null>(null);
  const [runs, setRuns] = useState<any[] | null>(null);
  const [run, setRun] = useState<any>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState<any>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState("");
  const [month, setMonth] = useState(dayjs().subtract(1, "month").format("YYYY-MM"));

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const [s, r] = await Promise.all([
        apiService({ method: "GET", url: "/api/v1/payroll/staff", params: { org_id: orgId } }),
        apiService({ method: "GET", url: "/api/v1/payroll/runs", params: { org_id: orgId } }),
      ]);
      setStaff(s.data?.data || []);
      setRuns(r.data?.data || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load payroll");
      setStaff([]);
      setRuns([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const openRun = async (m: string) => {
    try {
      const res = await apiService({ method: "GET", url: `/api/v1/payroll/runs/${m}`, params: { org_id: orgId } });
      setRun(res.data?.data);
    } catch (e: any) {
      setError(e?.message || "Couldn't open the pay run");
    }
  };
  const makeRun = async () => {
    setError("");
    try {
      const res = await apiService({ method: "POST", url: "/api/v1/payroll/runs", data: { org_id: orgId, month } });
      setRun(res.data?.data);
      showMessage?.(res.data?.message || "Ready", "success");
      load();
    } catch (e: any) {
      setError(e?.message || "Couldn't make the pay run");
    }
  };
  const finalize = async () => {
    try {
      const res = await apiService({ method: "POST", url: `/api/v1/payroll/runs/${run.month}/finalize`, data: { org_id: orgId } });
      setRun(res.data?.data);
      showMessage?.("Finalized", "success");
      load();
    } catch (e: any) {
      setError(e?.message || "Couldn't finalize");
    }
  };
  const dropRun = async () => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/payroll/runs/${run.month}`, params: { org_id: orgId } });
      setRun(null);
      load();
    } catch (e: any) {
      setError(e?.message || "Couldn't delete");
    }
  };
  const csv = async () => {
    const res = await apiService({ method: "GET", url: `/api/v1/payroll/runs/${run.month}`, params: { org_id: orgId, format: "csv" }, responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payroll-${run.month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveStaff = async () => {
    setFieldErr("");
    const num = (v: any) => (v === "" || v === undefined ? undefined : v);
    const data = { org_id: orgId, ...form, hra: num(form.hra), other_allowances: num(form.other_allowances), professional_tax: num(form.professional_tax), tds: num(form.tds) };
    try {
      if (editId) await apiService({ method: "PATCH", url: `/api/v1/payroll/staff/${editId}`, data });
      else await apiService({ method: "POST", url: "/api/v1/payroll/staff", data });
      setForm(null);
      setEditId(null);
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't save");
    }
  };
  const removeStaff = async (s: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/payroll/staff/${s._id}`, params: { org_id: orgId } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't delete", "error");
    }
  };
  const set = (k: string) => (e: any) => setForm({ ...form, [k]: e.target.value });

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Other</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Payroll</Typography>
        </Box>
        {tab === 0 && canCreate && <Button variant="contained" onClick={() => { setForm({ ...blank }); setEditId(null); setFieldErr(""); }} sx={{ textTransform: "none", fontWeight: 600 }}>Add person</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2 }}>{error}</Alert>}
        <Tabs value={tab} onChange={(_e, v) => { setTab(v); setRun(null); }} sx={{ mb: 2 }}>
          <Tab label="People" />
          <Tab label="Pay runs" />
        </Tabs>
        {tab === 0 && (
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>{["NAME", "BASIC", "HRA", "OTHER", "PF", "ESI", "PROF. TAX", "TDS", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
              </TableHead>
              <TableBody>
                {!staff && <TableRow><TableCell colSpan={9} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
                {staff && staff.length === 0 && <TableRow><TableCell colSpan={9} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No one added yet.</TableCell></TableRow>}
                {staff?.map((s) => (
                  <TableRow key={s._id} hover>
                    <TableCell sx={cellSx}>{s.name}{!s.active && <Chip size="small" label="Inactive" sx={{ ml: 1 }} />}<Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{s.designation}</Typography></TableCell>
                    <TableCell sx={cellSx}>{formatINR(s.basic)}</TableCell>
                    <TableCell sx={cellSx}>{formatINR(s.hra)}</TableCell>
                    <TableCell sx={cellSx}>{formatINR(s.other_allowances)}</TableCell>
                    <TableCell sx={cellSx}>{s.pf_enabled ? "Yes" : "No"}</TableCell>
                    <TableCell sx={cellSx}>{s.esi_enabled ? "Yes" : "No"}</TableCell>
                    <TableCell sx={cellSx}>{formatINR(s.professional_tax)}</TableCell>
                    <TableCell sx={cellSx}>{formatINR(s.tds)}</TableCell>
                    <TableCell sx={cellSx} align="right">
                      {canEdit && <Button size="small" onClick={() => { setEditId(s._id); setFieldErr(""); setForm({ ...blank, ...s }); }} sx={{ textTransform: "none" }}>Edit</Button>}
                      {canEdit && <Button size="small" onClick={async () => { await apiService({ method: "PATCH", url: `/api/v1/payroll/staff/${s._id}`, data: { org_id: orgId, active: !s.active } }).catch((e: any) => showMessage?.(e?.message, "error")); load(); }} sx={{ textTransform: "none" }}>{s.active ? "Make inactive" : "Make active"}</Button>}
                      {canDelete && <Button size="small" color="error" onClick={() => removeStaff(s)} sx={{ textTransform: "none" }}>Delete</Button>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        {tab === 1 && !run && (
          <>
            {canCreate && (
              <Stack direction="row" spacing={2} sx={{ mb: 2 }} alignItems="center">
                <TextField size="small" type="month" label="Month" value={month} onChange={(e) => setMonth(e.target.value)} InputLabelProps={{ shrink: true }} />
                <Button variant="contained" onClick={makeRun} sx={{ textTransform: "none", fontWeight: 600 }}>Make pay run</Button>
              </Stack>
            )}
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>{["MONTH", "PEOPLE", "GROSS", "NET PAY", "STATUS", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
                </TableHead>
                <TableBody>
                  {!runs && <TableRow><TableCell colSpan={6} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
                  {runs && runs.length === 0 && <TableRow><TableCell colSpan={6} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No pay runs yet.</TableCell></TableRow>}
                  {runs?.map((r) => (
                    <TableRow key={r.month} hover>
                      <TableCell sx={cellSx}>{dayjs(`${r.month}-01`).format("MMMM YYYY")}</TableCell>
                      <TableCell sx={cellSx}>{r.totals?.staff}</TableCell>
                      <TableCell sx={cellSx}>{formatINR(r.totals?.gross)}</TableCell>
                      <TableCell sx={cellSx}>{formatINR(r.totals?.net_pay)}</TableCell>
                      <TableCell sx={cellSx}><Chip size="small" color={r.status === "finalized" ? "success" : "warning"} label={r.status} /></TableCell>
                      <TableCell sx={cellSx} align="right"><Button size="small" onClick={() => openRun(r.month)} sx={{ textTransform: "none" }}>Open</Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
        {tab === 1 && run && (
          <>
            <Stack direction="row" spacing={1} sx={{ mb: 2 }} alignItems="center" flexWrap="wrap">
              <Button onClick={() => setRun(null)} sx={{ textTransform: "none" }}>Back</Button>
              <Typography sx={{ fontWeight: 600 }}>{dayjs(`${run.month}-01`).format("MMMM YYYY")}</Typography>
              <Chip size="small" color={run.status === "finalized" ? "success" : "warning"} label={run.status} />
              <Box sx={{ flex: 1 }} />
              <Button variant="outlined" onClick={csv} sx={{ textTransform: "none" }}>Download CSV</Button>
              {run.status === "draft" && canCreate && <Button variant="outlined" onClick={makeRun} sx={{ textTransform: "none" }}>Recalculate</Button>}
              {run.status === "draft" && canDelete && <Button color="error" onClick={dropRun} sx={{ textTransform: "none" }}>Delete draft</Button>}
              {run.status === "draft" && canFinalize && <Button variant="contained" onClick={finalize} sx={{ textTransform: "none", fontWeight: 600 }}>Finalize</Button>}
            </Stack>
            <TableContainer component={Paper} variant="outlined" sx={{ mb: 2 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>{["NAME", "DAYS", "GROSS", "PF", "ESI", "PROF. TAX", "TDS", "NET PAY"].map((h) => <TableCell key={h} sx={headCellSx} align={h === "NAME" ? "left" : "right"}>{h}</TableCell>)}</TableRow>
                </TableHead>
                <TableBody>
                  {run.lines.map((l: any) => (
                    <TableRow key={l.staff_id} hover>
                      <TableCell sx={cellSx}>{l.name}</TableCell>
                      <TableCell sx={cellSx} align="right">{l.paid_days}/{l.days_in_month}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(l.gross)}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(l.pf_employee)}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(l.esi_employee)}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(l.professional_tax)}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(l.tds)}</TableCell>
                      <TableCell sx={cellSx} align="right"><b>{formatINR(l.net_pay)}</b></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <Paper variant="outlined" sx={{ p: 1.5 }}>
              <Typography sx={{ fontWeight: 600, mb: 0.5 }}>To pay over</Typography>
              <Typography sx={{ fontSize: "13px" }}>Provident fund {formatINR(run.totals.pf_payable)} (employee {formatINR(run.totals.pf_employee)} + employer {formatINR(run.totals.pf_employer)})</Typography>
              <Typography sx={{ fontSize: "13px" }}>ESI {formatINR(run.totals.esi_payable)} · Professional tax {formatINR(run.totals.professional_tax)} · TDS {formatINR(run.totals.tds)}</Typography>
              <Typography sx={{ fontSize: "13px" }}>Total cost to the company {formatINR(run.totals.cost_to_company)}</Typography>
              <Typography sx={{ fontSize: "12px", color: "#6c718a", mt: 1 }}>This is a register: it doesn&apos;t post to your books. Rates are the standard PF (12% up to ₹15,000 of basic) and ESI (0.75% / 3.25% up to ₹21,000 gross); confirm them with your accountant.</Typography>
            </Paper>
          </>
        )}
      </Box>
      <Dialog open={!!form} onClose={() => setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>{editId ? "Edit person" : "Add person"}</DialogTitle>
        <DialogContent>
          {form && (
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2, mt: 1 }}>
              {fieldErr && <Alert severity="error" sx={{ gridColumn: "1 / -1" }}>{fieldErr}</Alert>}
              <TextField size="small" label="Name" value={form.name} onChange={set("name")} />
              <TextField size="small" label="Designation" value={form.designation || ""} onChange={set("designation")} />
              <TextField size="small" label="PAN" value={form.pan || ""} onChange={set("pan")} helperText="e.g. ABCPE1234F" />
              <TextField size="small" label="UAN" value={form.uan || ""} onChange={set("uan")} helperText="12 digits" />
              <TextField size="small" label="Basic (₹ a month)" value={form.basic} onChange={set("basic")} inputProps={{ inputMode: "decimal" }} />
              <TextField size="small" label="HRA (₹)" value={form.hra} onChange={set("hra")} inputProps={{ inputMode: "decimal" }} />
              <TextField size="small" label="Other allowances (₹)" value={form.other_allowances} onChange={set("other_allowances")} inputProps={{ inputMode: "decimal" }} />
              <TextField size="small" label="Professional tax (₹ a month)" value={form.professional_tax} onChange={set("professional_tax")} inputProps={{ inputMode: "decimal" }} helperText="Up to ₹300" />
              <TextField size="small" label="TDS (₹ a month)" value={form.tds} onChange={set("tds")} inputProps={{ inputMode: "decimal" }} />
              <Box>
                <FormControlLabel control={<Checkbox size="small" checked={!!form.pf_enabled} onChange={(e) => setForm({ ...form, pf_enabled: e.target.checked })} />} label="Provident fund" />
                <FormControlLabel control={<Checkbox size="small" checked={!!form.esi_enabled} onChange={(e) => setForm({ ...form, esi_enabled: e.target.checked })} />} label="ESI" />
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={saveStaff} sx={{ textTransform: "none" }}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
