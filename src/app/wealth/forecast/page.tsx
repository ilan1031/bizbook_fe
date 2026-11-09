"use client";

// Cash forecast: month by month, the cash expected in and out, starting from
// the cash and bank balance in the books today. Owners can add planned items
// and test "what if customers pay late".
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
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
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);

export default function CashForecastPage(_props?: any) {
  const perms = usePermissions();
  const canCreate = perms?.can("cashForecast", "create");
  const canDelete = perms?.can("cashForecast", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [months, setMonths] = useState<number>(6);
  const [delay, setDelay] = useState<string>("0");
  const [data, setData] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [error, setError] = useState<string>("");
  const [form, setForm] = useState<any>({ label: "", direction: "out", amount: "", date: dayjs().format("YYYY-MM-DD") });
  const [formError, setFormError] = useState<string>("");

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    setError("");
    try {
      const [f, it] = await Promise.all([
        apiService({ method: "GET", url: "/api/v1/wealth/company/forecast", params: { org_id: orgId, months, delay } }),
        apiService({ method: "GET", url: "/api/v1/wealth/company/forecast-items", params: { org_id: orgId } }),
      ]);
      setData(f.data?.data || null);
      setItems(it.data?.data || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't build the forecast");
    }
  }, [orgId, months, delay]);
  useEffect(() => {
    load();
  }, [load]);

  const add = async () => {
    setFormError("");
    try {
      await apiService({ method: "POST", url: "/api/v1/wealth/company/forecast-items", data: { org_id: orgId, ...form, amount: Number(form.amount) } });
      setForm({ ...form, label: "", amount: "" });
      await load();
    } catch (e: any) {
      setFormError(e?.message || "Couldn't add it");
    }
  };
  const remove = async (i: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/wealth/company/forecast-items/${i._id}`, params: { org_id: orgId } });
      await load();
    } catch (e: any) {
      setError(e?.message || "Couldn't remove");
    }
  };

  const rows: any[] = data?.rows || [];
  const peak = Math.max(1, ...rows.map((r) => Math.abs(r.closing)), Math.abs(data?.opening_cash || 0));

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Wealth</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Cash forecast</Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          <TextField select size="small" label="Look ahead" value={months} onChange={(e) => setMonths(Number((e.target as any).value))} sx={{ minWidth: 130 }}>
            <MenuItem value={3}>3 months</MenuItem>
            <MenuItem value={6}>6 months</MenuItem>
            <MenuItem value={12}>12 months</MenuItem>
          </TextField>
          <TextField size="small" label="Customers pay late by (days)" value={delay} onChange={(e) => setDelay((e.target as any).value.replace(/[^0-9]/g, "").slice(0, 2))} sx={{ width: 210 }} />
        </Stack>
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {!data && !error && <CircularProgress size={22} />}
        {data && (
          <>
            {data.first_shortfall ? (
              <Alert severity="warning" sx={{ mb: 2 }}>Cash is expected to run short in {data.first_shortfall}. The lowest point is {formatINR(data.lowest.amount)} in {data.lowest.month}.</Alert>
            ) : (
              <Alert severity="success" sx={{ mb: 2 }}>Cash stays positive over the next {data.months} months{data.lowest.month ? `, with a low of ${formatINR(data.lowest.amount)} in ${data.lowest.month}` : ""}.</Alert>
            )}
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
              <Paper variant="outlined" sx={{ p: 2, flex: 1 }}><Typography sx={{ fontSize: "12px", color: "#6c718a" }}>CASH TODAY</Typography><Typography sx={{ fontSize: "22px", fontWeight: 600 }}>{formatINR(data.opening_cash)}</Typography></Paper>
              <Paper variant="outlined" sx={{ p: 2, flex: 1 }}><Typography sx={{ fontSize: "12px", color: "#6c718a" }}>OVERDUE TO COLLECT</Typography><Typography sx={{ fontSize: "22px", fontWeight: 600 }}>{formatINR(data.overdue.receivables)}</Typography></Paper>
              <Paper variant="outlined" sx={{ p: 2, flex: 1 }}><Typography sx={{ fontSize: "12px", color: "#6c718a" }}>OVERDUE TO PAY</Typography><Typography sx={{ fontSize: "22px", fontWeight: 600 }}>{formatINR(data.overdue.payables)}</Typography></Paper>
            </Stack>

            <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
              <Typography sx={{ fontWeight: 600, fontSize: "14px", mb: 1.5 }}>Cash at the end of each month</Typography>
              <Stack spacing={0.75}>
                {rows.map((r) => (
                  <Box key={r.month} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Typography sx={{ width: 76, fontSize: "12px", color: "#6c718a" }}>{r.label}</Typography>
                    <Box sx={{ flex: 1, bgcolor: "#eef0f6", borderRadius: 1, height: 14 }}>
                      <Box sx={{ width: `${Math.max((Math.abs(r.closing) / peak) * 100, 1)}%`, height: "100%", borderRadius: 1, bgcolor: r.closing < 0 ? "error.main" : "primary.main" }} />
                    </Box>
                    <Typography sx={{ width: 110, textAlign: "right", fontSize: "13px", fontWeight: 600, color: r.closing < 0 ? "error.main" : "inherit" }}>{formatINR(r.closing)}</Typography>
                  </Box>
                ))}
              </Stack>
            </Paper>

            <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={headCellSx}>MONTH</TableCell>
                    <TableCell sx={headCellSx} align="right">FROM CUSTOMERS</TableCell>
                    <TableCell sx={headCellSx} align="right">DEPOSITS MATURING</TableCell>
                    <TableCell sx={headCellSx} align="right">PLANNED IN</TableCell>
                    <TableCell sx={headCellSx} align="right">TO SUPPLIERS</TableCell>
                    <TableCell sx={headCellSx} align="right">PLANNED OUT</TableCell>
                    <TableCell sx={headCellSx} align="right">CLOSING</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.month} hover>
                      <TableCell sx={cellSx}>{r.label}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(r.inflow.receivables)}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(r.inflow.maturities)}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(r.inflow.planned)}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(r.outflow.payables)}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(r.outflow.planned)}</TableCell>
                      <TableCell sx={{ ...cellSx, fontWeight: 700, color: r.closing < 0 ? "error.main" : "inherit" }} align="right">{formatINR(r.closing)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            {(data.beyond_horizon.receivables > 0 || data.beyond_horizon.payables > 0) && (
              <Typography sx={{ fontSize: "12px", color: "#6c718a", mb: 2 }}>Beyond this period: {formatINR(data.beyond_horizon.receivables)} to collect and {formatINR(data.beyond_horizon.payables)} to pay.</Typography>
            )}
            <Box component="ul" sx={{ m: 0, mb: 3, pl: 2.5, color: "#6c718a", fontSize: "12px" }}>
              {data.assumptions.map((a: string) => <li key={a}>{a}</li>)}
            </Box>
          </>
        )}

        <Typography sx={{ fontWeight: 600, fontSize: "14px", mb: 1 }}>Planned items</Typography>
        {canCreate && (
          <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
            <Stack direction={{ xs: "column", md: "row" }} spacing={1.5}>
              <TextField size="small" label="What is it?" value={form.label} onChange={(e) => setForm({ ...form, label: (e.target as any).value })} fullWidth />
              <TextField select size="small" label="Direction" value={form.direction} onChange={(e) => setForm({ ...form, direction: (e.target as any).value })} sx={{ minWidth: 140 }}>
                <MenuItem value="in">Money in</MenuItem>
                <MenuItem value="out">Money out</MenuItem>
              </TextField>
              <TextField size="small" label="Amount (₹)" value={form.amount} onChange={(e) => setForm({ ...form, amount: (e.target as any).value })} sx={{ minWidth: 130 }} />
              <TextField size="small" type="date" label="On" value={form.date} onChange={(e) => setForm({ ...form, date: (e.target as any).value })} InputLabelProps={{ shrink: true }} />
              <Button variant="contained" onClick={add} disabled={!form.label || !form.amount} sx={{ textTransform: "none", fontWeight: 600 }}>Add</Button>
            </Stack>
            {formError && <Alert severity="error" sx={{ mt: 1.5 }}>{formError}</Alert>}
          </Paper>
        )}
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableBody>
              {items.length === 0 && <TableRow><TableCell sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 3 }}>Add a loan instalment, an expected grant or a tax payment to see its effect.</TableCell></TableRow>}
              {items.map((i) => (
                <TableRow key={i._id}>
                  <TableCell sx={cellSx}>{i.label}</TableCell>
                  <TableCell sx={cellSx}>{dayjs(i.date).format("DD-MM-YYYY")}</TableCell>
                  <TableCell sx={{ ...cellSx, color: i.direction === "out" ? "error.main" : "success.main" }} align="right">{i.direction === "out" ? "−" : "+"}{formatINR(i.amount)}</TableCell>
                  <TableCell sx={cellSx} align="right">{canDelete && <IconButton size="small" aria-label={`Remove ${i.label}`} onClick={() => remove(i)}><DeleteOutlineIcon fontSize="small" /></IconButton>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </Box>
  );
}
