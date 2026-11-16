"use client";

// Cheque register: cheques received from customers and issued to suppliers,
// including post-dated ones, with their status from pending to cleared.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const COLORS: any = { pending: "warning", deposited: "info", cleared: "success", bounced: "error", cancelled: "default" };
const blank = { direction: "received", party: "", cheque_number: "", bank: "", amount: "", cheque_date: dayjs().format("YYYY-MM-DD"), reference: "" };

export default function ChequesPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("cheques", "create");
  const canEdit = perms?.can("cheques", "edit");
  const canDelete = perms?.can("cheques", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [direction, setDirection] = useState("");
  const [due, setDue] = useState("");
  const [rows, setRows] = useState<any[] | null>(null);
  const [totals, setTotals] = useState<any>({ to_receive: 0, to_pay: 0 });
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
    setRows(null);
    setError("");
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/cheques", params: { org_id: orgId, direction: direction || undefined, due: due || undefined } });
      setRows(res.data?.data || []);
      setTotals(res.data?.totals || { to_receive: 0, to_pay: 0 });
    } catch (e: any) {
      setError(e?.message || "Couldn't load cheques");
      setRows([]);
    }
  }, [orgId, direction, due]);
  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setFieldErr("");
    try {
      await apiService({ method: "POST", url: "/api/v1/cheques", data: { ...form, org_id: orgId, amount: Number(form.amount) } });
      setOpen(false);
      setForm(blank);
      showMessage?.("Cheque added", "success");
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't save the cheque");
    }
  };
  const move = async (id: string, status: string) => {
    try {
      await apiService({ method: "PATCH", url: `/api/v1/cheques/${id}`, data: { org_id: orgId, status } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't update", "error");
    }
  };
  const remove = async (id: string) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/cheques/${id}`, params: { org_id: orgId } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't delete", "error");
    }
  };
  const set = (k: string) => (e: any) => setForm({ ...form, [k]: e.target.value });

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Banking</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Cheques (incl. post-dated)</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => setOpen(true)} sx={{ textTransform: "none", fontWeight: 600 }}>Add cheque</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }} sx={{ mb: 2 }}>
          <TextField select size="small" label="Type" value={direction} onChange={(e) => setDirection((e.target as any).value)} sx={{ minWidth: 160 }}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="received">Received</MenuItem>
            <MenuItem value="issued">Issued</MenuItem>
          </TextField>
          <TextField select size="small" label="Due" value={due} onChange={(e) => setDue((e.target as any).value)} sx={{ minWidth: 180 }}>
            <MenuItem value="">Any time</MenuItem>
            <MenuItem value="overdue">Date reached</MenuItem>
            <MenuItem value="week">Next 7 days</MenuItem>
            <MenuItem value="month">Next 30 days</MenuItem>
          </TextField>
          <Typography sx={{ fontSize: "13px", color: "#6c718a" }}>To receive {formatINR(totals.to_receive)} · To pay {formatINR(totals.to_pay)}</Typography>
        </Stack>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                {["CHEQUE NO.", "PARTY", "BANK", "DATE", "AMOUNT", "STATUS", ""].map((h) => <TableCell key={h} sx={headCellSx} align={h === "AMOUNT" ? "right" : "left"}>{h}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={7} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No cheques yet.</TableCell></TableRow>}
              {rows?.map((c) => (
                <TableRow key={c._id} hover>
                  <TableCell sx={cellSx}>{c.cheque_number}<Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{c.direction === "received" ? "Received" : "Issued"}</Typography></TableCell>
                  <TableCell sx={cellSx}>{c.party}</TableCell>
                  <TableCell sx={cellSx}>{c.bank}</TableCell>
                  <TableCell sx={cellSx}>
                    {dayjs(c.cheque_date).format("DD-MM-YYYY")}
                    {c.post_dated && <Chip size="small" label={`in ${c.days_to_date}d`} sx={{ ml: 0.5 }} />}
                    {c.due_now && <Chip size="small" color="warning" label="Due now" sx={{ ml: 0.5 }} />}
                  </TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(c.amount)}</TableCell>
                  <TableCell sx={cellSx}><Chip size="small" color={COLORS[c.status] || "default"} label={c.status} /></TableCell>
                  <TableCell sx={cellSx} align="right">
                    {canEdit && (c.can_move_to || []).map((s: string) => <Button key={s} size="small" onClick={() => move(c._id, s)} sx={{ textTransform: "none" }}>{s}</Button>)}
                    {canDelete && c.status === "pending" && <Button size="small" color="error" onClick={() => remove(c._id)} sx={{ textTransform: "none" }}>Delete</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Add cheque</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
            <TextField select size="small" label="Type" value={form.direction} onChange={set("direction")}>
              <MenuItem value="received">Received from a customer</MenuItem>
              <MenuItem value="issued">Issued to a supplier</MenuItem>
            </TextField>
            <TextField size="small" label="Party name" value={form.party} onChange={set("party")} />
            <TextField size="small" label="Cheque number" value={form.cheque_number} onChange={set("cheque_number")} helperText="4 to 10 digits" />
            <TextField size="small" label="Bank" value={form.bank} onChange={set("bank")} />
            <TextField size="small" label="Amount (₹)" value={form.amount} onChange={set("amount")} inputProps={{ inputMode: "decimal" }} helperText="Up to 2 decimals, e.g. 25000.50" />
            <TextField size="small" type="date" label="Cheque date" value={form.cheque_date} onChange={set("cheque_date")} InputLabelProps={{ shrink: true }} helperText="A future date makes it post-dated" />
            <TextField size="small" label="Reference (optional)" value={form.reference} onChange={set("reference")} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={save} sx={{ textTransform: "none" }}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
