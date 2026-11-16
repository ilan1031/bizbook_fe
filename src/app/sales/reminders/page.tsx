"use client";

// Payment reminders: pick overdue (or soon due) invoices and email each
// customer a polite reminder. Recent reminders are skipped for 24 hours.
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);

export default function RemindersPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canSend = perms?.can("paymentReminders", "create");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("overdue");
  const [rows, setRows] = useState<any[] | null>(null);
  const [totals, setTotals] = useState<any>({ invoices: 0, balance: 0 });
  const [emailReady, setEmailReady] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState<boolean>(false);
  const [outcome, setOutcome] = useState<any[]>([]);
  const canAuto = perms?.can("paymentReminders", "edit");
  const [auto, setAuto] = useState<any>({ enabled: false, days: [1, 7, 14] });
  const [autoDays, setAutoDays] = useState("1, 7, 14");
  const [autoErr, setAutoErr] = useState("");

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    setRows(null);
    setError("");
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/reminders", params: { org_id: orgId, filter } });
      setRows(res.data?.data || []);
      setTotals(res.data?.totals || { invoices: 0, balance: 0 });
      setEmailReady(res.data?.email_ready !== false);
      setPicked([]);
    } catch (e: any) {
      setError(e?.message || "Couldn't load invoices");
      setRows([]);
    }
  }, [orgId, filter]);
  useEffect(() => {
    load();
  }, [load]);

  const loadAuto = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/reminders/auto", params: { org_id: orgId } });
      setAuto(res.data?.data);
      setAutoDays((res.data?.data?.days || []).join(", "));
    } catch {
      /* the panel just stays off */
    }
  }, [orgId]);
  useEffect(() => {
    loadAuto();
  }, [loadAuto]);
  const saveAuto = async (enabled: boolean) => {
    setAutoErr("");
    try {
      const days = autoDays.split(",").map((x) => x.trim()).filter(Boolean).map(Number);
      const res = await apiService({ method: "PUT", url: "/api/v1/reminders/auto", data: { org_id: orgId, enabled, days } });
      showMessage?.(res.data?.message || "Saved", "success");
      loadAuto();
    } catch (e: any) {
      setAutoErr(e?.message || "Couldn't save");
    }
  };

  const sendable = (rows || []).filter((r) => r.can_send);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const send = async () => {
    setBusy(true);
    try {
      const res = await apiService({ method: "POST", url: "/api/v1/reminders/send", data: { org_id: orgId, invoice_ids: picked } });
      showMessage?.(res.data?.message || "Sent", "success");
      setOutcome((res.data?.data || []).filter((r: any) => r.status !== "sent"));
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't send reminders", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Sales</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Payment reminders</Typography>
        </Box>
        {canSend && (
          <Button variant="contained" disabled={busy || !picked.length || !emailReady} onClick={send} sx={{ textTransform: "none", fontWeight: 600 }}>
            {busy ? "Sending…" : `Send ${picked.length || ""} reminder${picked.length === 1 ? "" : "s"}`}
          </Button>
        )}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Paper variant="outlined" sx={{ p: 1.5, mb: 2 }}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ md: "center" }}>
            <FormControlLabel control={<Switch checked={!!auto.enabled} disabled={!canAuto} onChange={(e) => saveAuto(e.target.checked)} />} label="Send reminders automatically every morning" />
            <TextField size="small" label="On these days from the due date" value={autoDays} disabled={!canAuto} onChange={(e) => setAutoDays(e.target.value)} helperText="Negative is before the due date, e.g. -3, 1, 7, 14" sx={{ minWidth: 260 }} />
            {canAuto && <Button size="small" variant="outlined" onClick={() => saveAuto(!!auto.enabled)} sx={{ textTransform: "none" }}>Save days</Button>}
          </Stack>
          {autoErr && <Alert severity="error" sx={{ mt: 1 }}>{autoErr}</Alert>}
          {auto.last_run_at && <Typography sx={{ fontSize: "12px", color: "#6c718a", mt: 1 }}>Last run {dayjs(auto.last_run_at).format("DD-MM-YYYY HH:mm")}: {auto.last_run_sent} sent</Typography>}
        </Paper>
        {!emailReady && <Alert severity="warning" sx={{ mb: 2 }}>Email isn&apos;t set up yet, so reminders can&apos;t be sent.</Alert>}
        {outcome.length > 0 && (
          <Alert severity="info" onClose={() => setOutcome([])} sx={{ mb: 2 }}>
            {outcome.map((o) => `${o.invoice_number || "Invoice"}: ${o.reason || o.status}`).join(" · ")}
          </Alert>
        )}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }} sx={{ mb: 2 }}>
          <TextField select size="small" label="Show" value={filter} onChange={(e) => setFilter((e.target as any).value)} sx={{ minWidth: 200 }}>
            <MenuItem value="overdue">Overdue</MenuItem>
            <MenuItem value="due_soon">Due in the next 7 days</MenuItem>
            <MenuItem value="all">All unpaid</MenuItem>
          </TextField>
          <Typography sx={{ fontSize: "13px", color: "#6c718a" }}>{totals.invoices} invoices · {formatINR(totals.balance)} outstanding</Typography>
        </Stack>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  <Checkbox size="small" disabled={!canSend || !sendable.length} checked={sendable.length > 0 && picked.length === sendable.length} indeterminate={picked.length > 0 && picked.length < sendable.length}
                    onChange={(e) => setPicked(e.target.checked ? sendable.map((r) => r._id) : [])} inputProps={{ "aria-label": "Select all" }} />
                </TableCell>
                <TableCell sx={headCellSx}>INVOICE</TableCell>
                <TableCell sx={headCellSx}>CUSTOMER</TableCell>
                <TableCell sx={headCellSx}>DUE</TableCell>
                <TableCell sx={headCellSx} align="right">BALANCE</TableCell>
                <TableCell sx={headCellSx}>LAST REMINDER</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={6} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={6} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>Nothing to remind.</TableCell></TableRow>}
              {rows?.map((r) => (
                <TableRow key={r._id} hover>
                  <TableCell padding="checkbox">
                    <Checkbox size="small" disabled={!canSend || !r.can_send} checked={picked.includes(r._id)} onChange={() => toggle(r._id)} inputProps={{ "aria-label": `Select ${r.invoice_number}` }} />
                  </TableCell>
                  <TableCell sx={cellSx}>{r.invoice_number}</TableCell>
                  <TableCell sx={cellSx}>{r.customer_name}{!r.email && <Typography sx={{ fontSize: "12px", color: "error.main" }}>No email address</Typography>}</TableCell>
                  <TableCell sx={cellSx}>
                    {r.due_date ? dayjs(r.due_date).format("DD-MM-YYYY") : "–"}
                    {r.days_past_due > 0 ? <Chip size="small" color="error" label={`${r.days_past_due}d late`} sx={{ ml: 0.5 }} /> : <Chip size="small" label={r.days_past_due === 0 ? "Today" : `in ${-r.days_past_due}d`} sx={{ ml: 0.5 }} />}
                  </TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(r.balance)}</TableCell>
                  <TableCell sx={cellSx}>{r.last_reminded ? `${dayjs(r.last_reminded).format("DD-MM-YYYY")} (${r.reminders_sent}×)` : "Never"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </Box>
  );
}
