"use client";

// Custom fields: extra fields a business adds to its own documents. They show
// on the document's page (invoices first) and are checked as they are saved.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Checkbox, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Paper, Stack, Switch, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const blank = { module: "invoice", label: "", type: "text", options: "", required: false };

export default function CustomFieldsPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("customFields", "create");
  const canEdit = perms?.can("customFields", "edit");
  const canDelete = perms?.can("customFields", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [meta, setMeta] = useState<{ modules: string[]; types: string[] }>({ modules: ["invoice"], types: ["text"] });
  const [module, setModule] = useState("");
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>(blank);
  const [fieldErr, setFieldErr] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/custom-fields/definitions", params: { org_id: orgId, module: module || undefined } });
      setRows(res.data?.data || []);
      setMeta({ modules: res.data?.modules || [], types: res.data?.types || [] });
    } catch (e: any) {
      setError(e?.message || "Couldn't load custom fields");
      setRows([]);
    }
  }, [orgId, module]);
  useEffect(() => {
    load();
  }, [load]);

  const optionsOf = (s: string) => String(s).split(",").map((x) => x.trim()).filter(Boolean);
  const save = async () => {
    setFieldErr("");
    try {
      await apiService({ method: "POST", url: "/api/v1/custom-fields/definitions", data: { org_id: orgId, module: form.module, label: form.label, type: form.type, required: form.required, options: form.type === "dropdown" ? optionsOf(form.options) : undefined } });
      setOpen(false);
      setForm(blank);
      showMessage?.("Field added", "success");
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't add the field");
    }
  };
  const patch = async (id: string, data: any) => {
    try {
      await apiService({ method: "PATCH", url: `/api/v1/custom-fields/definitions/${id}`, data: { org_id: orgId, ...data } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't update", "error");
    }
  };
  const remove = async (id: string) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/custom-fields/definitions/${id}`, params: { org_id: orgId } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't remove", "error");
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Settings</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Custom fields</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => setOpen(true)} sx={{ textTransform: "none", fontWeight: 600 }}>Add field</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Alert severity="info" sx={{ mb: 2 }}>Fields show on the document&apos;s own page. Invoices show them today; other documents can be added to the same way.</Alert>
        <TextField select size="small" label="Document" value={module} onChange={(e) => setModule((e.target as any).value)} sx={{ minWidth: 200, mb: 2 }}>
          <MenuItem value="">All</MenuItem>
          {meta.modules.map((m) => <MenuItem key={m} value={m}>{m}</MenuItem>)}
        </TextField>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>{["DOCUMENT", "FIELD", "TYPE", "OPTIONS", "REQUIRED", "ACTIVE", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={7} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No custom fields yet.</TableCell></TableRow>}
              {rows?.map((d) => (
                <TableRow key={d._id} hover>
                  <TableCell sx={cellSx}>{d.module}</TableCell>
                  <TableCell sx={cellSx}>{d.label}</TableCell>
                  <TableCell sx={cellSx}><Chip size="small" label={d.type} /></TableCell>
                  <TableCell sx={cellSx}>{d.options?.join(", ")}</TableCell>
                  <TableCell sx={cellSx}><Checkbox size="small" disabled={!canEdit} checked={d.required} onChange={(e) => patch(d._id, { required: e.target.checked })} inputProps={{ "aria-label": `${d.label} required` }} /></TableCell>
                  <TableCell sx={cellSx}><Switch size="small" disabled={!canEdit} checked={d.active} onChange={(e) => patch(d._id, { active: e.target.checked })} inputProps={{ "aria-label": `${d.label} active` }} /></TableCell>
                  <TableCell sx={cellSx} align="right">{canDelete && <Button size="small" color="error" onClick={() => remove(d._id)} sx={{ textTransform: "none" }}>Remove</Button>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Add custom field</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
            <TextField select size="small" label="Shows on" value={form.module} onChange={(e) => setForm({ ...form, module: e.target.value })}>
              {meta.modules.map((m) => <MenuItem key={m} value={m}>{m}</MenuItem>)}
            </TextField>
            <TextField size="small" label="Field name" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} helperText="2 to 40 characters, e.g. PO Number" />
            <TextField select size="small" label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {meta.types.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
            </TextField>
            {form.type === "dropdown" && <TextField size="small" label="Options" value={form.options} onChange={(e) => setForm({ ...form, options: e.target.value })} helperText="Separate with commas: North, South, East" />}
            <FormControlLabel control={<Checkbox size="small" checked={form.required} onChange={(e) => setForm({ ...form, required: e.target.checked })} />} label="Required" />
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
