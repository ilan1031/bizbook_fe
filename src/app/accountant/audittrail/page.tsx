"use client";

// Audit trail: every change made to the organisation's books, who made it and
// when. Entries are chained, so a missing or altered one is caught by "Check the log".
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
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
import { cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);

export default function AuditTrailPage(_props?: any) {
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [pagination, setPagination] = useState<any>({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState<any>({ actor: "", from: "", to: "" });
  const [page, setPage] = useState<number>(1);
  const [check, setCheck] = useState<any>(null);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    setError("");
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/audit-trail", params: { org_id: orgId, page, actor: filters.actor || undefined, from: filters.from || undefined, to: filters.to || undefined } });
      setRows(res.data?.data || []);
      setPagination(res.data?.pagination || { page: 1, pages: 1, total: 0 });
    } catch (e: any) {
      setError(e?.message || "Couldn't load the audit trail");
      setRows([]);
    }
  }, [orgId, page, filters]);
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const verify = async () => {
    setCheck(null);
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/audit-trail/verify", params: { org_id: orgId } });
      setCheck(res.data?.data);
    } catch (e: any) {
      setError(e?.message || "Couldn't check the log");
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Accountant</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Audit trail</Typography>
        </Box>
        <Button variant="outlined" onClick={verify} sx={{ textTransform: "none" }}>Check the log</Button>
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {check && (check.ok
          ? <Alert severity="success" sx={{ mb: 2 }}>All {check.checked} entries are present and untouched.</Alert>
          : <Alert severity="error" sx={{ mb: 2 }}>{check.reason} (entry {check.broken_at}). The log has been tampered with or damaged.</Alert>)}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 2 }}>
          <TextField size="small" label="Who" value={filters.actor} onChange={(e) => { setPage(1); setFilters({ ...filters, actor: (e.target as any).value }); }} />
          <TextField size="small" type="date" label="From" value={filters.from} onChange={(e) => { setPage(1); setFilters({ ...filters, from: (e.target as any).value }); }} InputLabelProps={{ shrink: true }} />
          <TextField size="small" type="date" label="To" value={filters.to} onChange={(e) => { setPage(1); setFilters({ ...filters, to: (e.target as any).value }); }} InputLabelProps={{ shrink: true }} />
        </Stack>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>#</TableCell>
                <TableCell sx={headCellSx}>WHEN</TableCell>
                <TableCell sx={headCellSx}>WHO</TableCell>
                <TableCell sx={headCellSx}>WHAT</TableCell>
                <TableCell sx={headCellSx}>DETAILS</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={5} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={5} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No changes recorded.</TableCell></TableRow>}
              {rows?.map((r) => (
                <TableRow key={r._id} hover>
                  <TableCell sx={cellSx}>{r.seq}</TableCell>
                  <TableCell sx={cellSx}>{dayjs(r.at).format("DD-MM-YYYY HH:mm:ss")}</TableCell>
                  <TableCell sx={cellSx}>{r.actor_name || "—"}</TableCell>
                  <TableCell sx={cellSx}>{r.action} · {r.entity}<Typography sx={{ fontSize: "11px", color: "#6c718a" }}>{r.method} {r.path.replace("/api/v1", "")}</Typography></TableCell>
                  <TableCell sx={{ ...cellSx, maxWidth: 360 }}><Typography sx={{ fontSize: "12px", color: "#4C526C", wordBreak: "break-word" }}>{Object.entries(r.summary || {}).slice(0, 6).map(([k, v]) => `${k}: ${v}`).join(" · ")}</Typography></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <Stack direction="row" spacing={1} sx={{ mt: 1.5 }} alignItems="center">
          <Button size="small" disabled={page <= 1} onClick={() => setPage(page - 1)} sx={{ textTransform: "none" }}>Newer</Button>
          <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>Page {pagination.page} of {pagination.pages || 1} · {pagination.total} entries</Typography>
          <Button size="small" disabled={page >= (pagination.pages || 1)} onClick={() => setPage(page + 1)} sx={{ textTransform: "none" }}>Older</Button>
        </Stack>
      </Box>
    </Box>
  );
}
