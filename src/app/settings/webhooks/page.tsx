"use client";

// Webhooks: tell another system the moment something changes here. Each
// message is signed and says what happened, not the document's details; the
// receiver can read those with an API key.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Autocomplete, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack, Switch, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);

export default function WebhooksPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("webhooks", "create");
  const canEdit = perms?.can("webhooks", "edit");
  const canDelete = perms?.can("webhooks", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [available, setAvailable] = useState<string[]>(["*"]);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<string[]>(["*"]);
  const [fieldErr, setFieldErr] = useState("");
  const [secret, setSecret] = useState("");
  const [log, setLog] = useState<{ hook: any; rows: any[] } | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/webhooks", params: { org_id: orgId } });
      setRows(res.data?.data || []);
      setAvailable(res.data?.available_events || ["*"]);
    } catch (e: any) {
      setError(e?.message || "Couldn't load webhooks");
      setRows([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const create = async () => {
    setFieldErr("");
    try {
      const res = await apiService({ method: "POST", url: "/api/v1/webhooks", data: { org_id: orgId, webhook_url: url, events } });
      setOpen(false);
      setUrl("");
      setEvents(["*"]);
      setSecret(res.data?.data?.secret || "");
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't add the webhook");
    }
  };
  const toggle = async (h: any) => {
    try {
      await apiService({ method: "PATCH", url: `/api/v1/webhooks/${h._id}`, data: { org_id: orgId, active: !h.active } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't update", "error");
    }
  };
  const test = async (h: any) => {
    try {
      const res = await apiService({ method: "POST", url: `/api/v1/webhooks/${h._id}/test`, data: { org_id: orgId } });
      showMessage?.(res.data?.message || "Sent", res.data?.data?.ok ? "success" : "error");
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't send the test", "error");
    }
  };
  const remove = async (h: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/webhooks/${h._id}`, params: { org_id: orgId } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't delete", "error");
    }
  };
  const showLog = async (h: any) => {
    try {
      const res = await apiService({ method: "GET", url: `/api/v1/webhooks/${h._id}/deliveries`, params: { org_id: orgId } });
      setLog({ hook: h, rows: res.data?.data || [] });
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't load", "error");
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Settings</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Webhooks</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => setOpen(true)} sx={{ textTransform: "none", fontWeight: 600 }}>Add webhook</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {secret && (
          <Alert severity="success" onClose={() => setSecret("")} sx={{ mb: 2, wordBreak: "break-all" }}>
            Copy the signing secret now. It won&apos;t be shown again.
            <Box sx={{ fontFamily: "monospace", fontSize: "12px", mt: 0.5 }}>{secret}</Box>
          </Alert>
        )}
        <Alert severity="info" sx={{ mb: 2 }}>
          Messages are sent to a secure (https) address with an <code>X-BizBooks-Signature</code> header: an HMAC-SHA256 of the body using your secret. A receiver that fails 10 times in a row is switched off.
        </Alert>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>{["ADDRESS", "EVENTS", "LAST RESULT", "ACTIVE", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={5} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={5} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No webhooks yet.</TableCell></TableRow>}
              {rows?.map((h) => (
                <TableRow key={h._id} hover>
                  <TableCell sx={{ ...cellSx, wordBreak: "break-all" }}>{h.url}</TableCell>
                  <TableCell sx={cellSx}>{h.events.slice(0, 3).join(", ")}{h.events.length > 3 ? ` +${h.events.length - 3}` : ""}</TableCell>
                  <TableCell sx={cellSx}>{h.last_sent_at ? <><Chip size="small" color={h.last_status === "ok" ? "success" : "error"} label={h.last_status === "ok" ? "OK" : "Failed"} /> <Typography component="span" sx={{ fontSize: "12px", color: "#6c718a" }}>{dayjs(h.last_sent_at).format("DD-MM HH:mm")}</Typography></> : "Never sent"}</TableCell>
                  <TableCell sx={cellSx}><Switch size="small" disabled={!canEdit} checked={h.active} onChange={() => toggle(h)} inputProps={{ "aria-label": "Active" }} /></TableCell>
                  <TableCell sx={cellSx} align="right">
                    {canCreate && <Button size="small" onClick={() => test(h)} sx={{ textTransform: "none" }}>Send test</Button>}
                    <Button size="small" onClick={() => showLog(h)} sx={{ textTransform: "none" }}>History</Button>
                    {canDelete && <Button size="small" color="error" onClick={() => remove(h)} sx={{ textTransform: "none" }}>Delete</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Add webhook</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
            <TextField size="small" label="Address" value={url} onChange={(e) => setUrl(e.target.value)} helperText="Must start with https://, e.g. https://example.com/hooks/bizbooks" />
            <Autocomplete multiple size="small" options={available} value={events} onChange={(_e, v) => setEvents(v)} renderInput={(p) => <TextField {...p} label="Events" helperText="* means everything. Others look like invoices.create" />} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={create} sx={{ textTransform: "none" }}>Add</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!log} onClose={() => setLog(null)} fullWidth maxWidth="sm">
        <DialogTitle>Recent attempts</DialogTitle>
        <DialogContent>
          {log && log.rows.length === 0 && <Typography sx={{ fontSize: "13px", color: "#6c718a" }}>Nothing sent yet.</Typography>}
          {log?.rows.map((r) => (
            <Box key={r._id} sx={{ display: "flex", gap: 1, alignItems: "center", py: 0.5, borderBottom: "1px solid #f0f0f4" }}>
              <Chip size="small" color={r.ok ? "success" : "error"} label={r.ok ? r.status_code : r.status_code || "Failed"} />
              <Typography sx={{ fontSize: "13px", flex: 1 }}>{r.event}{r.error ? ` · ${r.error}` : ""}</Typography>
              <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{dayjs(r.at).format("DD-MM HH:mm:ss")}</Typography>
            </Box>
          ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLog(null)} sx={{ textTransform: "none" }}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
