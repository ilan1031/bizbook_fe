"use client";

// API keys: let other software (a spreadsheet, a dashboard) read this
// organisation's data. Keys are read-only, tied to one organisation, and can
// be revoked at any time.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const COLORS: any = { active: "success", expired: "default", revoked: "error" };

export default function ApiKeysPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("apiKeys", "create");
  const canDelete = perms?.can("apiKeys", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", days: 90 });
  const [fieldErr, setFieldErr] = useState("");
  const [fresh, setFresh] = useState<string>("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/api-keys", params: { org_id: orgId } });
      setRows(res.data?.data || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load API keys");
      setRows([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const create = async () => {
    setFieldErr("");
    try {
      const res = await apiService({ method: "POST", url: "/api/v1/api-keys", data: { org_id: orgId, ...form } });
      setOpen(false);
      setForm({ name: "", days: 90 });
      setFresh(res.data?.data?.key || "");
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't create the key");
    }
  };
  const revoke = async (id: string) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/api-keys/${id}`, params: { org_id: orgId } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't revoke", "error");
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fresh);
      showMessage?.("Copied", "success");
    } catch {
      showMessage?.("Select the key and copy it", "info");
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Settings</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>API keys</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => setOpen(true)} sx={{ textTransform: "none", fontWeight: 600 }}>Create key</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {fresh && (
          <Alert severity="success" onClose={() => setFresh("")} sx={{ mb: 2, wordBreak: "break-all" }} action={<Button color="inherit" size="small" onClick={copy}>Copy</Button>}>
            Copy this key now. It won&apos;t be shown again.
            <Box sx={{ fontFamily: "monospace", fontSize: "12px", mt: 0.5 }}>{fresh}</Box>
          </Alert>
        )}
        <Alert severity="info" sx={{ mb: 2 }}>
          Send the key as <code>Authorization: Bearer &lt;key&gt;</code> and always add <code>organization_id={orgId || "…"}</code> to the request. Keys can only read, follow your account&apos;s page permissions, and stop working if you change your password.
        </Alert>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>{["NAME", "KEY ENDS", "CREATED", "EXPIRES", "LAST USED", "STATUS", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={7} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No API keys yet.</TableCell></TableRow>}
              {rows?.map((k) => (
                <TableRow key={k._id} hover>
                  <TableCell sx={cellSx}>{k.name}</TableCell>
                  <TableCell sx={{ ...cellSx, fontFamily: "monospace" }}>…{k.hint}</TableCell>
                  <TableCell sx={cellSx}>{dayjs(k.created_at).format("DD-MM-YYYY")}</TableCell>
                  <TableCell sx={cellSx}>{dayjs(k.expires_at).format("DD-MM-YYYY")}</TableCell>
                  <TableCell sx={cellSx}>{k.last_used_at ? dayjs(k.last_used_at).format("DD-MM-YYYY HH:mm") : "Never"}</TableCell>
                  <TableCell sx={cellSx}><Chip size="small" color={COLORS[k.status]} label={k.status} /></TableCell>
                  <TableCell sx={cellSx} align="right">{canDelete && k.status === "active" && <Button size="small" color="error" onClick={() => revoke(k._id)} sx={{ textTransform: "none" }}>Revoke</Button>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Create API key</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
            <TextField size="small" label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} helperText="What will use it, e.g. Google Sheets" />
            <TextField select size="small" label="Valid for" value={form.days} onChange={(e) => setForm({ ...form, days: Number(e.target.value) })}>
              <MenuItem value={30}>30 days</MenuItem>
              <MenuItem value={90}>90 days</MenuItem>
              <MenuItem value={365}>1 year</MenuItem>
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={create} sx={{ textTransform: "none" }}>Create</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
