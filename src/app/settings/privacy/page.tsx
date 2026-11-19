"use client";

// Your data: download everything held under your account, or ask us to correct or erase it.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";

const TYPES: Record<string, string> = { access: "See my data", correction: "Correct my data", erasure: "Erase my data", "withdraw-consent": "Withdraw my consent" };
const COLORS: any = { open: "warning", "in-progress": "info", done: "success", refused: "error" };

export default function PrivacyPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const [rows, setRows] = useState<any[]>([]);
  const [type, setType] = useState("access");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/privacy/requests" });
      setRows(res.data?.data || []);
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't load your requests", "error");
    }
  }, [showMessage]);
  useEffect(() => {
    load();
  }, [load]);

  const download = async () => {
    setBusy(true);
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/privacy/export" });
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bizbooks-my-data-${dayjs().format("YYYY-MM-DD")}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't prepare your data", "error");
    } finally {
      setBusy(false);
    }
  };
  const send = async () => {
    setBusy(true);
    try {
      const res = await apiService({ method: "POST", url: "/api/v1/privacy/requests", data: { type, note } });
      showMessage?.(res.data?.message || "Request sent", "success");
      setNote("");
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't send the request", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5 }}>
        <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Settings</Typography>
        <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Your data and privacy</Typography>
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 }, maxWidth: 800 }}>
        <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
          <Typography sx={{ fontWeight: 600, mb: 0.5 }}>Download your data</Typography>
          <Typography sx={{ fontSize: "14px", color: "#4C526C", mb: 1.5 }}>Everything held under your account (organisations, customers, vendors, invoices, bills and more) as one file. Passwords and sign-in details are never included.</Typography>
          <Button variant="contained" disabled={busy} onClick={download} sx={{ textTransform: "none", fontWeight: 600 }}>Download my data</Button>
        </Paper>
        <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
          <Typography sx={{ fontWeight: 600, mb: 0.5 }}>Make a request</Typography>
          <Alert severity="info" sx={{ mb: 1.5 }}>We reply within 7 days and resolve within 30. Records the law requires us to keep are kept for that period.</Alert>
          <Stack spacing={1.5}>
            <TextField size="small" select label="I want to" value={type} onChange={(e) => setType(e.target.value)}>
              {Object.entries(TYPES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
            </TextField>
            <TextField size="small" multiline minRows={2} label="Details" value={note} onChange={(e) => setNote(e.target.value)} helperText="Say what to correct or erase" />
            <Box><Button variant="outlined" disabled={busy} onClick={send} sx={{ textTransform: "none", fontWeight: 600 }}>Send request</Button></Box>
          </Stack>
        </Paper>
        <Typography sx={{ fontWeight: 600, mb: 1 }}>Your requests</Typography>
        {rows.length === 0 && <Typography sx={{ color: "#9a9db0", fontSize: "14px" }}>None yet.</Typography>}
        {rows.map((r) => (
          <Paper key={r._id} variant="outlined" sx={{ p: 1.5, mb: 1 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
              <Typography sx={{ fontWeight: 600, fontSize: "14px" }}>{TYPES[r.type] || r.type}</Typography>
              <Chip size="small" color={COLORS[r.status]} label={r.status} />
              <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{dayjs(r.createdAt).format("DD-MM-YYYY")}</Typography>
            </Stack>
            {r.note && <Typography sx={{ fontSize: "13px" }}>{r.note}</Typography>}
            {r.response && <Typography sx={{ fontSize: "13px", color: "#22b378", mt: 0.5 }}>Reply: {r.response}</Typography>}
          </Paper>
        ))}
      </Box>
    </Box>
  );
}
