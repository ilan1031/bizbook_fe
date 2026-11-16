"use client";

// Credit limits: the most a customer may owe at one time. An invoice that
// would take them over is held back when it is marked as sent.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Autocomplete, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);

// The first list in a response whose items look like customers.
const findCustomers = (v: any, depth = 0): any[] => {
  if (!v || depth > 4) return [];
  if (Array.isArray(v)) return v.length && v[0] && (v[0].contact_id || v[0].customer_id) ? v : [];
  if (typeof v === "object") for (const k of Object.keys(v)) { const r = findCustomers(v[k], depth + 1); if (r.length) return r; }
  return [];
};

export default function CreditLimitsPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canEdit = perms?.can("creditLimits", "edit");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [customers, setCustomers] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [customer, setCustomer] = useState<any>(null);
  const [limit, setLimit] = useState("");
  const [fieldErr, setFieldErr] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/credit-limits", params: { org_id: orgId } });
      setRows(res.data?.data || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load credit limits");
      setRows([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!orgId) return;
    apiService({ method: "GET", url: "/api/v1/customers", params: { organization_id: orgId, limit: 500 } })
      .then((res) => setCustomers(findCustomers(res.data).map((c: any) => ({ id: c.contact_id || c.customer_id, name: c.contact_name }))))
      .catch(() => setCustomers([]));
  }, [orgId]);

  const edit = (r?: any) => {
    setFieldErr("");
    setCustomer(r ? { id: r.customer_id, name: r.customer_name } : null);
    setLimit(r ? String(r.limit) : "");
    setOpen(true);
  };
  const save = async () => {
    setFieldErr("");
    if (!customer) return setFieldErr("Choose a customer");
    try {
      await apiService({ method: "PUT", url: `/api/v1/credit-limits/${encodeURIComponent(customer.id)}`, data: { org_id: orgId, limit: limit === "" ? "x" : limit } });
      setOpen(false);
      showMessage?.("Credit limit saved", "success");
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't save");
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Sales</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Credit limits</Typography>
        </Box>
        {canEdit && <Button variant="contained" onClick={() => edit()} sx={{ textTransform: "none", fontWeight: 600 }}>Set a limit</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Alert severity="info" sx={{ mb: 2 }}>What a customer owes is the unpaid balance of their sent invoices. Advances and credit notes count once you apply them to invoices.</Alert>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>{["CUSTOMER", "LIMIT", "OWES NOW", "AVAILABLE", ""].map((h) => <TableCell key={h} sx={headCellSx} align={["LIMIT", "OWES NOW", "AVAILABLE"].includes(h) ? "right" : "left"}>{h}</TableCell>)}</TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={5} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={5} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No credit limits set.</TableCell></TableRow>}
              {rows?.map((r) => (
                <TableRow key={r.customer_id} hover>
                  <TableCell sx={cellSx}>{r.customer_name}{r.over && <Chip size="small" color="error" label="Over limit" sx={{ ml: 1 }} />}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(r.limit)}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(r.outstanding)}</TableCell>
                  <TableCell sx={{ ...cellSx, color: r.available < 0 ? "error.main" : undefined }} align="right">{formatINR(r.available)}</TableCell>
                  <TableCell sx={cellSx} align="right">{canEdit && <Button size="small" onClick={() => edit(r)} sx={{ textTransform: "none" }}>Change</Button>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Credit limit</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
            <Autocomplete size="small" options={customers} getOptionLabel={(o) => o.name || ""} value={customer} onChange={(_e, v) => setCustomer(v)} isOptionEqualToValue={(a, b) => a.id === b.id} renderInput={(p) => <TextField {...p} label="Customer" />} />
            <TextField size="small" label="Limit (₹)" value={limit} onChange={(e) => setLimit(e.target.value)} inputProps={{ inputMode: "decimal" }} helperText="Up to 2 decimals. Enter 0 to remove the limit" />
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
