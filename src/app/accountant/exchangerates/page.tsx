"use client";

// Exchange rates: what one unit of a foreign currency is worth in your base
// currency on a date, plus a converter that uses the latest rate on or before
// the date you pick.
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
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
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const n2 = (n: number) => Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 6 });

export default function ExchangeRatesPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("exchangeRates", "create");
  const canDelete = perms?.can("exchangeRates", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [base, setBase] = useState<string>("INR");
  const [error, setError] = useState<string>("");
  const [form, setForm] = useState<any>({ currency_code: "", date: dayjs().format("YYYY-MM-DD"), rate: "" });
  const [formError, setFormError] = useState<string>("");
  const [conv, setConv] = useState<any>({ from: "", to: "", amount: "1", date: dayjs().format("YYYY-MM-DD") });
  const [result, setResult] = useState<any>(null);
  const [convError, setConvError] = useState<string>("");

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/currencies/rates", params: { org_id: orgId } });
      setRows(res.data?.data || []);
      setBase(res.data?.base_currency || "INR");
    } catch (e: any) {
      setError(e?.message || "Couldn't load exchange rates");
      setRows([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setFormError("");
    try {
      await apiService({ method: "POST", url: "/api/v1/currencies/rates", data: { org_id: orgId, currency_code: form.currency_code, date: form.date, rate: Number(form.rate) } });
      setForm({ ...form, rate: "" });
      await load();
    } catch (e: any) {
      setFormError(e?.message || "Couldn't save the rate");
    }
  };

  const remove = async (r: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/currencies/rates/${r._id}`, params: { org_id: orgId } });
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't remove", "error");
    }
  };

  const convert = async () => {
    setConvError("");
    setResult(null);
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/currencies/convert", params: { org_id: orgId, from: conv.from || base, to: conv.to || base, amount: conv.amount, date: conv.date } });
      setResult(res.data?.data);
    } catch (e: any) {
      setConvError(e?.message || "Couldn't convert");
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5 }}>
        <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Accountant</Typography>
        <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Exchange rates</Typography>
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Alert severity="info" sx={{ mb: 2 }}>
          Rates are the value of 1 unit of the foreign currency in {base}. Invoices and bills are still booked in {base}; use these rates to convert amounts and keep a dated record.
        </Alert>

        <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ mb: 3 }}>
          {canCreate && (
            <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
              <Typography sx={{ fontWeight: 600, fontSize: "14px", mb: 1.5 }}>Add or update a rate</Typography>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <TextField size="small" label="Currency (e.g. USD)" value={form.currency_code} onChange={(e) => setForm({ ...form, currency_code: (e.target as any).value.toUpperCase().slice(0, 3) })} sx={{ width: { sm: 150 } }} />
                <TextField size="small" type="date" label="Date" value={form.date} onChange={(e) => setForm({ ...form, date: (e.target as any).value })} InputLabelProps={{ shrink: true }} />
                <TextField size="small" label={`Rate in ${base}`} value={form.rate} onChange={(e) => setForm({ ...form, rate: (e.target as any).value })} />
                <Button variant="contained" onClick={save} disabled={form.currency_code.length !== 3 || !form.rate} sx={{ textTransform: "none", fontWeight: 600 }}>Save</Button>
              </Stack>
              {formError && <Alert severity="error" sx={{ mt: 1.5 }}>{formError}</Alert>}
            </Paper>
          )}
          <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
            <Typography sx={{ fontWeight: 600, fontSize: "14px", mb: 1.5 }}>Convert</Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <TextField size="small" label="Amount" value={conv.amount} onChange={(e) => setConv({ ...conv, amount: (e.target as any).value })} sx={{ width: { sm: 110 } }} />
              <TextField size="small" label="From" placeholder={base} value={conv.from} onChange={(e) => setConv({ ...conv, from: (e.target as any).value.toUpperCase().slice(0, 3) })} sx={{ width: { sm: 90 } }} />
              <TextField size="small" label="To" placeholder={base} value={conv.to} onChange={(e) => setConv({ ...conv, to: (e.target as any).value.toUpperCase().slice(0, 3) })} sx={{ width: { sm: 90 } }} />
              <TextField size="small" type="date" label="On" value={conv.date} onChange={(e) => setConv({ ...conv, date: (e.target as any).value })} InputLabelProps={{ shrink: true }} />
              <Button variant="outlined" onClick={convert} sx={{ textTransform: "none" }}>Convert</Button>
            </Stack>
            {result && <Typography sx={{ mt: 1.5, fontSize: "15px", fontWeight: 600 }}>{n2(result.amount)} {result.from} = {n2(result.result)} {result.to} <Typography component="span" sx={{ fontSize: "12px", color: "#6c718a", fontWeight: 400 }}>(1 {result.from} = {n2(result.rate)} {result.to})</Typography></Typography>}
            {convError && <Alert severity="warning" sx={{ mt: 1.5 }}>{convError}</Alert>}
          </Paper>
        </Stack>

        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>DATE</TableCell>
                <TableCell sx={headCellSx}>CURRENCY</TableCell>
                <TableCell sx={headCellSx} align="right">RATE ({base})</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={4} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={4} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No rates yet.</TableCell></TableRow>}
              {rows?.map((r) => (
                <TableRow key={r._id} hover>
                  <TableCell sx={cellSx}>{dayjs(r.date).format("DD-MM-YYYY")}</TableCell>
                  <TableCell sx={cellSx}>{r.currency_code}</TableCell>
                  <TableCell sx={cellSx} align="right">{n2(r.rate)}</TableCell>
                  <TableCell sx={cellSx} align="right">
                    {canDelete && <IconButton size="small" aria-label={`Remove ${r.currency_code} rate`} onClick={() => remove(r)}><DeleteOutlineIcon fontSize="small" /></IconButton>}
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
