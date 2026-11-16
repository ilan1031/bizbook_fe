"use client";

// Timesheets: log the hours you worked on a project, in quarter hours.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Checkbox, Chip, CircularProgress, FormControlLabel, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);

export default function TimesheetsPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("timesheets", "create");
  const canDelete = perms?.can("timesheets", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [projectId, setProjectId] = useState("");
  const [rows, setRows] = useState<any[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ date: dayjs().format("YYYY-MM-DD"), hours: "", note: "", billable: true });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  useEffect(() => {
    if (!orgId) return;
    apiService({ method: "GET", url: "/api/v1/time/projects", params: { org_id: orgId, status: "active" } })
      .then((res) => setProjects(res.data?.data || []))
      .catch(() => setProjects([]));
  }, [orgId]);
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/time/entries", params: { org_id: orgId, project_id: projectId || undefined } });
      setRows(res.data?.data || []);
      setTotal(res.data?.total_hours || 0);
    } catch (e: any) {
      setError(e?.message || "Couldn't load time");
      setRows([]);
    }
  }, [orgId, projectId]);
  useEffect(() => {
    load();
  }, [load]);

  const log = async () => {
    setError("");
    try {
      await apiService({ method: "POST", url: "/api/v1/time/entries", data: { org_id: orgId, project_id: projectId, date: form.date, hours: Number(form.hours), note: form.note, billable: form.billable } });
      setForm({ ...form, hours: "", note: "" });
      showMessage?.("Time logged", "success");
      load();
    } catch (e: any) {
      setError(e?.message || "Couldn't log the time");
    }
  };
  const remove = async (id: string) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/time/entries/${id}`, params: { org_id: orgId } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't delete", "error");
    }
  };
  const nameOf = (id: string) => projects.find((p) => p._id === id)?.name || "";

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5 }}>
        <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Time tracking</Typography>
        <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Timesheets</Typography>
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2 }}>{error}</Alert>}
        <Paper variant="outlined" sx={{ p: 1.5, mb: 2 }}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ md: "center" }}>
            <TextField select size="small" label="Project" value={projectId} onChange={(e) => setProjectId(e.target.value)} sx={{ minWidth: 220 }}>
              <MenuItem value="">All projects</MenuItem>
              {projects.map((p) => <MenuItem key={p._id} value={p._id}>{p.name}</MenuItem>)}
            </TextField>
            {canCreate && (
              <>
                <TextField size="small" type="date" label="Date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} InputLabelProps={{ shrink: true }} />
                <TextField size="small" label="Hours" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} inputProps={{ inputMode: "decimal" }} helperText="In quarter hours: 1.25" sx={{ width: 130 }} />
                <TextField size="small" label="Note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} sx={{ minWidth: 200 }} />
                <FormControlLabel control={<Checkbox size="small" checked={form.billable} onChange={(e) => setForm({ ...form, billable: e.target.checked })} />} label="Billable" />
                <Button variant="contained" disabled={!projectId || !form.hours} onClick={log} sx={{ textTransform: "none", fontWeight: 600 }}>Log time</Button>
              </>
            )}
          </Stack>
          {canCreate && !projectId && <Typography sx={{ fontSize: "12px", color: "#6c718a", mt: 1 }}>Choose a project to log time on it.</Typography>}
        </Paper>
        <Typography sx={{ fontSize: "13px", color: "#6c718a", mb: 1 }}>{total} hours shown</Typography>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>{["DATE", "PROJECT", "HOURS", "NOTE", "BY", "BILLING", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={7} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No time logged yet.</TableCell></TableRow>}
              {rows?.map((e) => (
                <TableRow key={e._id} hover>
                  <TableCell sx={cellSx}>{dayjs(e.date).format("DD-MM-YYYY")}</TableCell>
                  <TableCell sx={cellSx}>{nameOf(e.project_id) || "–"}</TableCell>
                  <TableCell sx={cellSx}>{e.hours}</TableCell>
                  <TableCell sx={cellSx}>{e.note}</TableCell>
                  <TableCell sx={cellSx}>{e.logged_by_name}</TableCell>
                  <TableCell sx={cellSx}>{e.billed_invoice ? <Chip size="small" color="success" label={`Billed ${e.billed_invoice}`} /> : e.billable ? <Chip size="small" label="Unbilled" /> : <Chip size="small" variant="outlined" label="Non-billable" />}</TableCell>
                  <TableCell sx={cellSx} align="right">{canDelete && !e.billed_invoice && <Button size="small" color="error" onClick={() => remove(e._id)} sx={{ textTransform: "none" }}>Delete</Button>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </Box>
  );
}
