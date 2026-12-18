"use client";

// AI apps connected to BizBooks: how to connect one, what is connected now,
// and disconnecting. An organisation owner also sees their team's apps.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { cellSx, headCellSx } from "../../reports/ReportShell";

const COLUMNS = ["APP", "ORGANISATION", "CONNECTED BY", "ACCESS", "CONNECTED", "LAST USED", ""];

export default function ConnectedAppsPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/connect/apps" });
      setData(res.data?.data);
      setError("");
    } catch (e: any) {
      setError(e?.message || "Couldn't load connected apps");
      setData({ server_url: "", apps: [] });
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const disconnect = async (app: any) => {
    if (!window.confirm(`Disconnect ${app.app_name}? It stops working with BizBooks straight away.`)) return;
    try {
      await apiService({ method: "DELETE", url: `/api/v1/connect/apps/${app.id}` });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't disconnect", "error");
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(data.server_url);
      showMessage?.("Copied", "success");
    } catch {
      showMessage?.("Select the address and copy it", "info");
    }
  };

  const url = data?.server_url;
  const rows = data?.apps;

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5 }}>
        <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Settings</Typography>
        <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Connected Apps</Typography>
      </Box>
      <Stack spacing={2} sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error">{error}</Alert>}
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography sx={{ fontSize: "15px", fontWeight: 600 }}>Create documents by asking your AI assistant</Typography>
          <Typography sx={{ fontSize: "13px", color: "#4C526C", mt: 0.5 }}>
            Add BizBooks to your assistant with the address below, sign in and allow it. Then ask, for example, &quot;make a draft invoice for Acme for 2 website designs&quot;. Invoices, quotes, sales orders, purchase orders and bills are saved as drafts for you to check.
          </Typography>
          {url && (
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1.5 }} flexWrap="wrap" useFlexGap>
              <Box sx={{ fontFamily: "monospace", fontSize: "13px", bgcolor: "#f6f6fa", border: "1px solid #e0e0e0", borderRadius: 1, px: 1.5, py: 0.75, wordBreak: "break-all" }}>{url}</Box>
              <Button size="small" variant="outlined" onClick={copy} sx={{ textTransform: "none" }}>Copy</Button>
            </Stack>
          )}
          <Box component="ul" sx={{ fontSize: "13px", color: "#4C526C", mt: 1.5, mb: 0, pl: 2.5, "& li": { mb: 0.75 } }}>
            <li><b>Claude</b> (web, desktop, mobile): Settings &gt; Connectors &gt; Add custom connector, then paste the address.</li>
            <li><b>ChatGPT</b>: custom apps like this one are currently offered on Business, Enterprise and Edu plans. An admin turns on developer mode and adds the address under Apps.</li>
            <li><b>Gemini app</b>: custom apps are currently limited to personal accounts of people 18 or older in the United States, in English.</li>
            <li><b>Claude Code</b>: <code>claude mcp add --transport http bizbooks {url || "<address>"}</code>, then <code>/mcp</code> to sign in.</li>
            <li><b>Gemini CLI</b>: <code>gemini mcp add --transport http bizbooks {url || "<address>"}</code>, then <code>/mcp auth bizbooks</code>.</li>
          </Box>
        </Paper>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>{COLUMNS.map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={7} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No apps connected yet.</TableCell></TableRow>}
              {rows?.map((a: any) => (
                <TableRow key={a.id} hover>
                  <TableCell sx={cellSx}>{a.app_name}</TableCell>
                  <TableCell sx={cellSx}>{a.organisation}</TableCell>
                  <TableCell sx={cellSx}>{a.mine ? "You" : a.connected_by}</TableCell>
                  <TableCell sx={cellSx}><Chip size="small" color={a.can_write ? "primary" : "default"} label={a.can_write ? "Read and drafts" : "Read only"} /></TableCell>
                  <TableCell sx={cellSx}>{dayjs(a.connected_at).format("DD-MM-YYYY")}</TableCell>
                  <TableCell sx={cellSx}>{a.last_used_at ? dayjs(a.last_used_at).format("DD-MM-YYYY HH:mm") : "Never"}</TableCell>
                  <TableCell sx={cellSx} align="right"><Button size="small" color="error" onClick={() => disconnect(a)} sx={{ textTransform: "none" }}>Disconnect</Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Stack>
    </Box>
  );
}
