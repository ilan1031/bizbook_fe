"use client";

// Reorder planning: set each item's reorder level and quantity, and see what
// to buy now (items at or below their level) with an estimated cost.
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  MenuItem,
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
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const qty = (n: number) => Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 4 });

export default function ReorderPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canEdit = perms?.can("reorderPlanning", "edit");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("needs");
  const [search, setSearch] = useState<string>("");
  const [rows, setRows] = useState<any[]>([]);
  const [totals, setTotals] = useState<any>({ needs_reorder: 0, estimated_cost: 0 });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  // Edits not yet saved, by item id.
  const [draft, setDraft] = useState<Record<string, { reorder_level?: string; reorder_quantity?: string }>>({});
  const [saving, setSaving] = useState<string>("");

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/inventory/reorder", params: { org_id: orgId, filter, search, limit: 200 } });
      setRows(res.data?.data || []);
      setTotals(res.data?.totals || { needs_reorder: 0, estimated_cost: 0 });
    } catch (e: any) {
      setError(e?.message || "Couldn't load the reorder list");
    } finally {
      setLoading(false);
    }
  }, [orgId, filter, search]);
  useEffect(() => {
    load();
  }, [load]);

  const value = (r: any, key: "reorder_level" | "reorder_quantity") => draft[r._id]?.[key] ?? String(r[key] || "");
  const dirty = (r: any) => draft[r._id] !== undefined;

  const save = async (r: any) => {
    setSaving(r._id);
    try {
      await apiService({ method: "PATCH", url: `/api/v1/inventory/reorder/${r._id}`, data: { org_id: orgId, ...draft[r._id] } });
      showMessage?.(`${r.name} saved`, "success");
      setDraft((d) => {
        const next = { ...d };
        delete next[r._id];
        return next;
      });
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't save", "error");
    } finally {
      setSaving("");
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5 }}>
        <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Inventory</Typography>
        <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Reorder planning</Typography>
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
          <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
            <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>ITEMS TO REORDER</Typography>
            <Typography sx={{ fontSize: "22px", fontWeight: 600, color: totals.needs_reorder ? "warning.main" : "success.main" }}>{totals.needs_reorder}</Typography>
          </Paper>
          <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
            <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>ESTIMATED COST TO RESTOCK</Typography>
            <Typography sx={{ fontSize: "22px", fontWeight: 600 }}>{formatINR(totals.estimated_cost)}</Typography>
          </Paper>
        </Stack>
        <Alert severity="info" sx={{ mb: 2 }}>
          An item needs reordering when its stock is at or below its reorder level. The suggested quantity is the reorder quantity you set, or enough to reach twice the level when none is set.
        </Alert>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 2 }}>
          <TextField select size="small" label="Show" value={filter} onChange={(e) => setFilter((e.target as any).value)} sx={{ minWidth: 180 }}>
            <MenuItem value="needs">Needs reordering</MenuItem>
            <MenuItem value="all">All stock items</MenuItem>
          </TextField>
          <TextField size="small" label="Search" value={search} onChange={(e) => setSearch((e.target as any).value)} />
        </Stack>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>ITEM</TableCell>
                <TableCell sx={headCellSx} align="right">ON HAND</TableCell>
                <TableCell sx={headCellSx} align="right">REORDER LEVEL</TableCell>
                <TableCell sx={headCellSx} align="right">REORDER QTY</TableCell>
                <TableCell sx={headCellSx} align="right">SUGGESTED</TableCell>
                <TableCell sx={headCellSx} align="right">EST. COST</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {!loading && rows.length === 0 && (
                <TableRow><TableCell colSpan={7} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>{filter === "needs" ? "Nothing needs reordering." : "No stock items."}</TableCell></TableRow>
              )}
              {!loading &&
                rows.map((r) => (
                  <TableRow key={r._id} hover>
                    <TableCell sx={cellSx}>
                      <Typography sx={{ fontSize: "13px", fontWeight: 600 }}>{r.name}</Typography>
                      <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{r.sku}</Typography>
                    </TableCell>
                    <TableCell sx={cellSx} align="right">{qty(r.stock_qty)} {r.unit}</TableCell>
                    <TableCell sx={cellSx} align="right">
                      {canEdit ? <TextField size="small" value={value(r, "reorder_level")} onChange={(e) => setDraft((d) => ({ ...d, [r._id]: { ...d[r._id], reorder_level: (e.target as any).value } }))} sx={{ width: 90 }} inputProps={{ style: { textAlign: "right" }, "aria-label": `Reorder level for ${r.name}` }} /> : qty(r.reorder_level)}
                    </TableCell>
                    <TableCell sx={cellSx} align="right">
                      {canEdit ? <TextField size="small" value={value(r, "reorder_quantity")} onChange={(e) => setDraft((d) => ({ ...d, [r._id]: { ...d[r._id], reorder_quantity: (e.target as any).value } }))} sx={{ width: 90 }} inputProps={{ style: { textAlign: "right" }, "aria-label": `Reorder quantity for ${r.name}` }} /> : qty(r.reorder_quantity)}
                    </TableCell>
                    <TableCell sx={cellSx} align="right">
                      {r.needs_reorder ? <Chip size="small" color="warning" label={`${qty(r.suggested_qty)} ${r.unit}`} /> : "–"}
                    </TableCell>
                    <TableCell sx={cellSx} align="right">{r.needs_reorder ? formatINR(r.estimated_cost) : "–"}</TableCell>
                    <TableCell sx={cellSx} align="right">
                      {canEdit && dirty(r) && (
                        <Button size="small" variant="contained" disabled={saving === r._id} onClick={() => save(r)} sx={{ textTransform: "none" }}>Save</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </Box>
  );
}
