"use client";

// Warehouses: places stock is kept. The default warehouse holds everything not
// moved elsewhere; stock transfers move quantity between warehouses.
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Stack,
  Switch,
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
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const qty = (n: number) => Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 4 });

export default function WarehousesPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("warehouses", "create");
  const canEdit = perms?.can("warehouses", "edit");
  const canDelete = perms?.can("warehouses", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [list, setList] = useState<any[] | null>(null);
  const [error, setError] = useState<string>("");
  const [form, setForm] = useState<any>(null);
  const [formError, setFormError] = useState<string>("");
  const [view, setView] = useState<any>(null); // { warehouse, rows }

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/inventory/warehouses", params: { org_id: orgId } });
      setList(res.data?.data || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load warehouses");
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setFormError("");
    try {
      const body = { org_id: orgId, name: form.name, code: form.code, address: form.address };
      if (form._id) await apiService({ method: "PATCH", url: `/api/v1/inventory/warehouses/${form._id}`, data: body });
      else await apiService({ method: "POST", url: "/api/v1/inventory/warehouses", data: body });
      setForm(null);
      await load();
    } catch (e: any) {
      setFormError(e?.message || "Couldn't save the warehouse");
    }
  };

  const toggle = async (w: any) => {
    try {
      await apiService({ method: "PATCH", url: `/api/v1/inventory/warehouses/${w._id}`, data: { org_id: orgId, active: !w.active } });
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't change the warehouse", "error");
    }
  };

  const remove = async (w: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/inventory/warehouses/${w._id}`, params: { org_id: orgId } });
      showMessage?.("Removed", "success");
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't remove", "error");
    }
  };

  const open = async (w: any) => {
    try {
      const res = await apiService({ method: "GET", url: `/api/v1/inventory/warehouses/${w._id}/stock`, params: { org_id: orgId } });
      setView({ warehouse: w, rows: res.data?.data || [] });
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't load the stock", "error");
    }
  };

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Inventory</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Warehouses</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => { setFormError(""); setForm({ name: "", code: "", address: "" }); }} sx={{ textTransform: "none", fontWeight: 600 }}>Add warehouse</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Alert severity="info" sx={{ mb: 2 }}>
          Bills, sales and adjustments don&apos;t name a warehouse, so stock arrives in the default warehouse. Use a stock transfer to move it to another one.
        </Alert>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>WAREHOUSE</TableCell>
                <TableCell sx={headCellSx} align="right">ITEMS</TableCell>
                <TableCell sx={headCellSx} align="right">UNITS</TableCell>
                <TableCell sx={headCellSx} align="right">VALUE</TableCell>
                <TableCell sx={headCellSx}>ACTIVE</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {!list && <TableRow><TableCell colSpan={6} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {list?.map((w) => (
                <TableRow key={w._id} hover>
                  <TableCell sx={cellSx}>
                    <Typography sx={{ fontSize: "13px", fontWeight: 600, cursor: "pointer" }} onClick={() => open(w)}>
                      {w.name} {w.is_default && <Chip size="small" label="Default" sx={{ ml: 0.5 }} />}
                    </Typography>
                    <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{[w.code, w.address].filter(Boolean).join(" · ")}</Typography>
                  </TableCell>
                  <TableCell sx={cellSx} align="right">{w.items}</TableCell>
                  <TableCell sx={cellSx} align="right">{qty(w.units)}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(w.value)}</TableCell>
                  <TableCell sx={cellSx}>
                    <Switch size="small" checked={Boolean(w.active)} disabled={!canEdit || w.is_default} onChange={() => toggle(w)} inputProps={{ "aria-label": `${w.name} active` }} />
                  </TableCell>
                  <TableCell sx={cellSx} align="right">
                    {canEdit && <Button size="small" onClick={() => { setFormError(""); setForm({ _id: w._id, name: w.name, code: w.code || "", address: w.address || "" }); }} sx={{ textTransform: "none" }}>Edit</Button>}
                    {canDelete && !w.is_default && <IconButton size="small" aria-label={`Remove ${w.name}`} onClick={() => remove(w)}><DeleteOutlineIcon fontSize="small" /></IconButton>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>{form?._id ? "Edit warehouse" : "Add warehouse"}</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField size="small" label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: (e.target as any).value })} fullWidth />
              <TextField size="small" label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: (e.target as any).value })} fullWidth />
              <TextField size="small" label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: (e.target as any).value })} fullWidth multiline minRows={2} />
              {formError && <Alert severity="error">{formError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={save} sx={{ textTransform: "none", fontWeight: 600 }}>Save</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(view)} onClose={() => setView(null)} fullWidth maxWidth="sm">
        <DialogTitle>Stock in {view?.warehouse?.name}</DialogTitle>
        <DialogContent>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>ITEM</TableCell>
                <TableCell sx={headCellSx} align="right">QTY</TableCell>
                <TableCell sx={headCellSx} align="right">VALUE</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {view?.rows.length === 0 && <TableRow><TableCell colSpan={3} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 3 }}>Nothing stored here.</TableCell></TableRow>}
              {view?.rows.map((r: any) => (
                <TableRow key={r._id}>
                  <TableCell sx={cellSx}>{r.name}</TableCell>
                  <TableCell sx={cellSx} align="right">{qty(r.qty)} {r.unit}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(r.value)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
        <DialogActions><Button onClick={() => setView(null)} sx={{ textTransform: "none" }}>Close</Button></DialogActions>
      </Dialog>
    </Box>
  );
}
