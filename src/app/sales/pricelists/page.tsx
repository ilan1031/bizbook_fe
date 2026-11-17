"use client";

// Price lists: a customer-specific way of pricing items. A list moves every
// item's rate by a percent and can give some items a fixed rate. A customer
// is on one list; new invoice lines for them use it automatically.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Autocomplete, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Paper, Stack, Switch, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const findCustomers = (v: any, depth = 0): any[] => {
  if (!v || depth > 4) return [];
  if (Array.isArray(v)) return v.length && v[0] && (v[0].contact_id || v[0].customer_id) ? v : [];
  if (typeof v === "object") for (const k of Object.keys(v)) { const r = findCustomers(v[k], depth + 1); if (r.length) return r; }
  return [];
};

export default function PriceListsPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("priceLists", "create");
  const canEdit = perms?.can("priceLists", "edit");
  const canDelete = perms?.can("priceLists", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [customers, setCustomers] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState<any>(null);
  const [fieldErr, setFieldErr] = useState("");
  const [who, setWho] = useState<any>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/price-lists", params: { org_id: orgId } });
      setRows(res.data?.data || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load price lists");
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
    apiService({ method: "GET", url: "/api/v1/price-lists/items", params: { org_id: orgId } })
      .then((res) => setItems(res.data?.data || []))
      .catch(() => setItems([]));
  }, [orgId]);

  const save = async () => {
    setFieldErr("");
    try {
      await apiService({
        method: "POST",
        url: "/api/v1/price-lists",
        data: { org_id: orgId, name: form.name, percent: form.percent === "" ? 0 : form.percent, items: form.items.filter((i: any) => i.item_id).map((i: any) => ({ item_id: i.item_id, rate: i.rate })) },
      });
      setForm(null);
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't save");
    }
  };
  const toggle = async (l: any) => {
    try {
      await apiService({ method: "PATCH", url: `/api/v1/price-lists/${l._id}`, data: { org_id: orgId, active: !l.active } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't update", "error");
    }
  };
  const remove = async (l: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/price-lists/${l._id}`, params: { org_id: orgId } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't delete", "error");
    }
  };
  const saveWho = async () => {
    setFieldErr("");
    try {
      const res = await apiService({ method: "PUT", url: `/api/v1/price-lists/${who.list._id}/customers`, data: { org_id: orgId, customer_ids: who.picked.map((c: any) => c.id) } });
      showMessage?.(res.data?.message || "Saved", "success");
      setWho(null);
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't save");
    }
  };
  const setItem = (i: number, k: string, v: any) => setForm({ ...form, items: form.items.map((x: any, n: number) => (n === i ? { ...x, [k]: v } : x)) });

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Sales</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Price lists</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => { setForm({ name: "", percent: "", items: [] }); setFieldErr(""); }} sx={{ textTransform: "none", fontWeight: 600 }}>New price list</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Alert severity="info" sx={{ mb: 2 }}>When you pick an item on a sales document, its rate is set from the customer&apos;s price list. You can still change it by hand.</Alert>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>{["NAME", "ALL ITEMS", "FIXED RATES", "CUSTOMERS", "ON", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={6} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={6} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No price lists yet.</TableCell></TableRow>}
              {rows?.map((l) => (
                <TableRow key={l._id} hover>
                  <TableCell sx={cellSx}>{l.name}</TableCell>
                  <TableCell sx={cellSx}>{l.percent === 0 ? "Normal rate" : <Chip size="small" color={l.percent < 0 ? "success" : "warning"} label={`${l.percent > 0 ? "+" : ""}${l.percent}%`} />}</TableCell>
                  <TableCell sx={cellSx}>{l.items.length ? l.items.map((i: any) => `${i.item_name} ₹${i.rate}`).join(", ") : "–"}</TableCell>
                  <TableCell sx={cellSx}>{l.customer_ids.length}</TableCell>
                  <TableCell sx={cellSx}><Switch size="small" disabled={!canEdit} checked={l.active} onChange={() => toggle(l)} inputProps={{ "aria-label": `${l.name} on` }} /></TableCell>
                  <TableCell sx={cellSx} align="right">
                    {canEdit && <Button size="small" onClick={() => { setFieldErr(""); setWho({ list: l, picked: customers.filter((c) => l.customer_ids.includes(c.id)) }); }} sx={{ textTransform: "none" }}>Customers</Button>}
                    {canDelete && <Button size="small" color="error" onClick={() => remove(l)} sx={{ textTransform: "none" }}>Delete</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <Dialog open={!!form} onClose={() => setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>New price list</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
              <TextField size="small" label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <TextField size="small" label="Change every rate by (%)" value={form.percent} onChange={(e) => setForm({ ...form, percent: e.target.value })} inputProps={{ inputMode: "decimal" }} helperText="-10 is 10% off, 5 is 5% on top. Between -90 and 500" />
              <Typography sx={{ fontSize: "13px", fontWeight: 600 }}>Fixed rates (these items ignore the percent)</Typography>
              {form.items.map((it: any, i: number) => (
                <Stack key={i} direction="row" spacing={1}>
                  <TextField select size="small" label="Item" value={it.item_id} onChange={(e) => setItem(i, "item_id", e.target.value)} sx={{ flex: 1 }}>
                    {items.map((x) => <MenuItem key={x.item_id} value={x.item_id}>{x.name}</MenuItem>)}
                  </TextField>
                  <TextField size="small" label="Rate (₹)" value={it.rate} onChange={(e) => setItem(i, "rate", e.target.value)} inputProps={{ inputMode: "decimal" }} sx={{ width: 120 }} />
                  <IconButton size="small" aria-label="Remove item" onClick={() => setForm({ ...form, items: form.items.filter((_x: any, n: number) => n !== i) })}><DeleteOutlineIcon fontSize="small" /></IconButton>
                </Stack>
              ))}
              <Button size="small" onClick={() => setForm({ ...form, items: [...form.items, { item_id: "", rate: "" }] })} sx={{ textTransform: "none", alignSelf: "flex-start" }}>Add a fixed rate</Button>
              <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>Fixed rates list only the stock-tracked items here. Pick customers after saving.</Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={save} sx={{ textTransform: "none" }}>Save</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!who} onClose={() => setWho(null)} fullWidth maxWidth="sm">
        <DialogTitle>Customers on {who?.list?.name}</DialogTitle>
        <DialogContent>
          {who && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
              <Autocomplete multiple size="small" options={customers} getOptionLabel={(o) => o.name || ""} value={who.picked} onChange={(_e, v) => setWho({ ...who, picked: v })} isOptionEqualToValue={(a, b) => a.id === b.id} renderInput={(p) => <TextField {...p} label="Customers" helperText="A customer on another list moves to this one" />} />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setWho(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={saveWho} sx={{ textTransform: "none" }}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
