"use client";

// Period locking: close the books up to a date so nothing dated on or before it
// can be added, changed or removed.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);

export default function PeriodLockPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canEdit = perms?.can("periodLock", "edit");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [state, setState] = useState<any>(null);
  const [date, setDate] = useState<string>(dayjs().subtract(1, "month").endOf("month").format("YYYY-MM-DD"));
  const [note, setNote] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/period-lock", params: { org_id: orgId } });
      setState(res.data?.data || null);
    } catch (e: any) {
      setError(e?.message || "Couldn't load the period lock");
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const save = async (until: string | null) => {
    setBusy(true);
    setError("");
    try {
      const res = await apiService({ method: "PUT", url: "/api/v1/period-lock", data: { org_id: orgId, locked_until: until, note } });
      showMessage?.(res.data?.message || "Saved", "success");
      setNote("");
      setState(res.data?.data || null);
    } catch (e: any) {
      setError(e?.message || "Couldn't change the lock");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5 }}>
        <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Accountant</Typography>
        <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Period locking</Typography>
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 }, maxWidth: 820 }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {!state && !error && <CircularProgress size={24} />}
        {state && (
          <>
            <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
                <LockOutlinedIcon color={state.locked_until ? "warning" : "disabled"} />
                <Typography sx={{ fontSize: "16px", fontWeight: 600 }}>
                  {state.locked_until ? `Books are locked up to ${dayjs(state.locked_until).format("DD-MM-YYYY")}` : "The books are open"}
                </Typography>
                {state.locked_until && <Chip size="small" color="warning" variant="outlined" label="Locked" />}
              </Stack>
              <Typography sx={{ fontSize: "13px", color: "#6c718a", mb: 2 }}>
                Entries dated on or before the lock date can&apos;t be added, changed, voided or removed: invoices, bills, expenses, payments, credit notes, vendor credits, journals and depreciation. Reports for that period stay as they were filed.
              </Typography>
              {canEdit ? (
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems={{ sm: "flex-start" }}>
                  <TextField size="small" type="date" label="Lock up to" value={date} onChange={(e) => setDate((e.target as any).value)} InputLabelProps={{ shrink: true }} inputProps={{ max: dayjs().format("YYYY-MM-DD") }} />
                  <TextField size="small" label="Note (optional)" value={note} onChange={(e) => setNote((e.target as any).value)} placeholder="e.g. GST return filed" sx={{ flex: 1 }} />
                  <Button variant="contained" color="warning" disabled={busy || !date} onClick={() => save(date)} sx={{ textTransform: "none", fontWeight: 600 }}>Lock</Button>
                  {state.locked_until && <Button variant="outlined" disabled={busy} onClick={() => save(null)} sx={{ textTransform: "none" }}>Unlock</Button>}
                </Stack>
              ) : (
                <Alert severity="info">You can see the lock but not change it.</Alert>
              )}
            </Paper>

            <Typography sx={{ fontWeight: 600, mb: 1 }}>History</Typography>
            <Paper variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={headCellSx}>WHEN</TableCell>
                    <TableCell sx={headCellSx}>LOCKED UP TO</TableCell>
                    <TableCell sx={headCellSx}>BY</TableCell>
                    <TableCell sx={headCellSx}>NOTE</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {state.history.length === 0 && (
                    <TableRow><TableCell colSpan={4} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center" }}>No changes yet</TableCell></TableRow>
                  )}
                  {state.history.map((h, i) => (
                    <TableRow key={i}>
                      <TableCell sx={cellSx}>{dayjs(h.set_at).format("DD-MM-YYYY HH:mm")}</TableCell>
                      <TableCell sx={cellSx}>{h.locked_until ? dayjs(h.locked_until).format("DD-MM-YYYY") : "Unlocked"}</TableCell>
                      <TableCell sx={cellSx}>{h.set_by}</TableCell>
                      <TableCell sx={cellSx}>{h.note}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Paper>
          </>
        )}
      </Box>
    </Box>
  );
}
