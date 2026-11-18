"use client";

// Deferred revenue: money received for work done later sits in Unearned
// Revenue, then is recognised as sales a month at a time. The money must
// already be in the unearned account (for example from a customer advance).
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, LinearProgress, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const COLORS: any = { active: "success", completed: "default", cancelled: "error" };

export default function DeferredRevenuePage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("deferredRevenue", "create");
  const canEdit = perms?.can("deferredRevenue", "edit");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState<any>(null);
  const [fieldErr, setFieldErr] = useState("");
  const [open, setOpen] = useState<any>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/deferred-revenue", params: { org_id: orgId } });
      setRows(res.data?.data || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load schedules");
      setRows([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setFieldErr("");
    try {
      await apiService({ method: "POST", url: "/api/v1/deferred-revenue", data: { org_id: orgId, name: form.name, total: Number(form.total), months: Number(form.months), start_date: form.start_date } });
      setForm(null);
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't save");
    }
  };
  const act = async (s: any, what: "run" | "cancel") => {
    try {
      const res = await apiService({ method: "POST", url: `/api/v1/deferred-revenue/${s._id}/${what}`, data: { org_id: orgId } });
      showMessage?.(res.data?.message || "Done", "success");
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't do that", "error");
    }
    load();
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Accountant</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Deferred revenue</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => { setForm({ name: "", total: "", months: "12", start_date: dayjs().format("YYYY-MM-DD") }); setFieldErr(""); }} sx={{ textTransform: "none", fontWeight: 600 }}>New schedule</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Alert severity="info" sx={{ mb: 2 }}>Each month the schedule moves a share from Unearned Revenue to Sales. Make sure the money is already in Unearned Revenue (a customer advance does that).</Alert>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>{["NAME", "TOTAL", "RECOGNISED", "LEFT", "PROGRESS", "STATUS", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={7} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No schedules yet.</TableCell></TableRow>}
              {rows?.map((s) => (
                <TableRow key={s._id} hover>
                  <TableCell sx={cellSx}>{s.name}{s.last_error && <Typography sx={{ fontSize: "12px", color: "error.main" }}>{s.last_error}</Typography>}</TableCell>
                  <TableCell sx={cellSx}>{formatINR(s.total)}</TableCell>
                  <TableCell sx={cellSx}>{formatINR(s.recognised)}</TableCell>
                  <TableCell sx={cellSx}>{formatINR(s.remaining)}</TableCell>
                  <TableCell sx={{ ...cellSx, minWidth: 120 }}><LinearProgress variant="determinate" value={s.total ? (s.recognised / s.total) * 100 : 0} /><Typography sx={{ fontSize: "11px", color: "#6c718a" }}>{s.entries_posted} of {s.entries.length} months</Typography></TableCell>
                  <TableCell sx={cellSx}><Chip size="small" color={COLORS[s.status]} label={s.status} /></TableCell>
                  <TableCell sx={cellSx} align="right">
                    <Button size="small" onClick={() => setOpen(s)} sx={{ textTransform: "none" }}>Months</Button>
                    {canEdit && s.status === "active" && <Button size="small" onClick={() => act(s, "run")} sx={{ textTransform: "none" }}>Post now</Button>}
                    {canEdit && s.status === "active" && <Button size="small" color="error" onClick={() => act(s, "cancel")} sx={{ textTransform: "none" }}>Cancel</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <Dialog open={!!form} onClose={() => setForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>New deferred revenue schedule</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
              <TextField size="small" label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} helperText="e.g. Annual maintenance, Acme Ltd" />
              <TextField size="small" label="Total to recognise (₹)" value={form.total} onChange={(e) => setForm({ ...form, total: e.target.value })} inputProps={{ inputMode: "decimal" }} />
              <TextField size="small" label="Over how many months" value={form.months} onChange={(e) => setForm({ ...form, months: e.target.value })} inputProps={{ inputMode: "numeric" }} helperText="2 to 60" />
              <TextField size="small" type="date" label="First month" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} InputLabelProps={{ shrink: true }} />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={save} sx={{ textTransform: "none" }}>Save</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!open} onClose={() => setOpen(null)} fullWidth maxWidth="xs">
        <DialogTitle>{open?.name}</DialogTitle>
        <DialogContent>
          {open?.entries.map((e: any) => (
            <Box key={e._id} sx={{ display: "flex", justifyContent: "space-between", py: 0.5, borderBottom: "1px solid #f0f0f4" }}>
              <Typography sx={{ fontSize: "13px" }}>{dayjs(e.date).format("DD-MM-YYYY")}</Typography>
              <Typography sx={{ fontSize: "13px" }}>{formatINR(e.amount)} {e.journal_id ? <Chip size="small" color="success" label="Posted" /> : null}</Typography>
            </Box>
          ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(null)} sx={{ textTransform: "none" }}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
