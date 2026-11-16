"use client";

// Cost centres: departments, branches or projects. Tag invoices, bills and
// expenses with one, then see sales, costs and profit for each.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack, Switch, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tabs, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);

export default function CostCentresPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("costCentres", "create");
  const canEdit = perms?.can("costCentres", "edit");
  const canDelete = perms?.can("costCentres", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [tab, setTab] = useState(0);
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", code: "" });
  const [fieldErr, setFieldErr] = useState("");
  const [from, setFrom] = useState(dayjs().startOf("month").format("YYYY-MM-DD"));
  const [to, setTo] = useState(dayjs().format("YYYY-MM-DD"));
  const [report, setReport] = useState<any>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/cost-centres", params: { org_id: orgId } });
      setRows(res.data?.data || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load cost centres");
      setRows([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);
  const loadReport = useCallback(async () => {
    if (!orgId || tab !== 1) return;
    setError("");
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/cost-centres/report", params: { org_id: orgId, from, to } });
      setReport(res.data?.data);
    } catch (e: any) {
      setError(e?.message || "Couldn't build the report");
    }
  }, [orgId, tab, from, to]);
  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const save = async () => {
    setFieldErr("");
    try {
      await apiService({ method: "POST", url: "/api/v1/cost-centres", data: { org_id: orgId, ...form } });
      setOpen(false);
      setForm({ name: "", code: "" });
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't add");
    }
  };
  const toggle = async (c: any) => {
    try {
      await apiService({ method: "PATCH", url: `/api/v1/cost-centres/${c._id}`, data: { org_id: orgId, active: !c.active } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't update", "error");
    }
  };
  const remove = async (c: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/cost-centres/${c._id}`, params: { org_id: orgId } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't delete", "error");
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Accountant</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Cost centres</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => setOpen(true)} sx={{ textTransform: "none", fontWeight: 600 }}>Add cost centre</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 2 }}>
          <Tab label="Cost centres" />
          <Tab label="Profit by centre" />
        </Tabs>
        {tab === 0 && (
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>{["NAME", "CODE", "TAGGED", "ACTIVE", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
              </TableHead>
              <TableBody>
                {!rows && <TableRow><TableCell colSpan={5} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
                {rows && rows.length === 0 && <TableRow><TableCell colSpan={5} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No cost centres yet.</TableCell></TableRow>}
                {rows?.map((c) => (
                  <TableRow key={c._id} hover>
                    <TableCell sx={cellSx}>{c.name}</TableCell>
                    <TableCell sx={cellSx}>{c.code && <Chip size="small" label={c.code} />}</TableCell>
                    <TableCell sx={cellSx}>{c.tagged} documents</TableCell>
                    <TableCell sx={cellSx}><Switch size="small" disabled={!canEdit} checked={c.active} onChange={() => toggle(c)} inputProps={{ "aria-label": `${c.name} active` }} /></TableCell>
                    <TableCell sx={cellSx} align="right">{canDelete && c.tagged === 0 && <Button size="small" color="error" onClick={() => remove(c)} sx={{ textTransform: "none" }}>Delete</Button>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        {tab === 1 && (
          <>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
              <TextField size="small" type="date" label="From" value={from} onChange={(e) => setFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
              <TextField size="small" type="date" label="To" value={to} onChange={(e) => setTo(e.target.value)} InputLabelProps={{ shrink: true }} />
            </Stack>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>{["COST CENTRE", "SALES", "COSTS", "PROFIT"].map((h) => <TableCell key={h} sx={headCellSx} align={h === "COST CENTRE" ? "left" : "right"}>{h}</TableCell>)}</TableRow>
                </TableHead>
                <TableBody>
                  {!report && <TableRow><TableCell colSpan={4} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
                  {report?.centres.map((c: any) => (
                    <TableRow key={c.centre_id || "none"} hover>
                      <TableCell sx={cellSx}>{c.name}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(c.income)}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(c.cost)}</TableCell>
                      <TableCell sx={{ ...cellSx, color: c.profit < 0 ? "error.main" : undefined }} align="right">{formatINR(c.profit)}</TableCell>
                    </TableRow>
                  ))}
                  {report && (
                    <TableRow>
                      <TableCell sx={{ ...cellSx, fontWeight: 600 }}>Total</TableCell>
                      <TableCell sx={{ ...cellSx, fontWeight: 600 }} align="right">{formatINR(report.totals.income)}</TableCell>
                      <TableCell sx={{ ...cellSx, fontWeight: 600 }} align="right">{formatINR(report.totals.cost)}</TableCell>
                      <TableCell sx={{ ...cellSx, fontWeight: 600 }} align="right">{formatINR(report.totals.profit)}</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <Typography sx={{ fontSize: "12px", color: "#6c718a", mt: 1 }}>Amounts are before tax. Drafts and voids are left out.</Typography>
          </>
        )}
      </Box>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Add cost centre</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
            <TextField size="small" label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} helperText="2 to 40 characters, e.g. Chennai Branch" />
            <TextField size="small" label="Code (optional)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} helperText="2 to 10 letters, numbers or dashes, e.g. CHN" />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={save} sx={{ textTransform: "none" }}>Add</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
