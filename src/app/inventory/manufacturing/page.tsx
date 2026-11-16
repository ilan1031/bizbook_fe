"use client";

// Manufacturing: a bill of materials says what one finished unit takes. A
// build uses up the parts and adds the finished goods to stock, costed from
// the parts.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Paper, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tabs, TextField, Typography } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);

export default function ManufacturingPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("manufacturing", "create");
  const canDelete = perms?.can("manufacturing", "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [tab, setTab] = useState(0);
  const [boms, setBoms] = useState<any[] | null>(null);
  const [builds, setBuilds] = useState<any[] | null>(null);
  const [items, setItems] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState<any>(null);
  const [building, setBuilding] = useState<any>(null);
  const [buildForm, setBuildForm] = useState({ quantity: "", date: dayjs().format("YYYY-MM-DD") });
  const [fieldErr, setFieldErr] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const [b, a, i] = await Promise.all([
        apiService({ method: "GET", url: "/api/v1/manufacturing/boms", params: { org_id: orgId } }),
        apiService({ method: "GET", url: "/api/v1/manufacturing/assemblies", params: { org_id: orgId } }),
        apiService({ method: "GET", url: "/api/v1/manufacturing/items", params: { org_id: orgId } }),
      ]);
      setBoms(b.data?.data || []);
      setBuilds(a.data?.data || []);
      setItems(i.data?.data || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load manufacturing");
      setBoms([]);
      setBuilds([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setFieldErr("");
    try {
      await apiService({
        method: "POST",
        url: "/api/v1/manufacturing/boms",
        data: { org_id: orgId, name: form.name, item_id: form.item_id, notes: form.notes, components: form.components.filter((c: any) => c.item_id).map((c: any) => ({ item_id: c.item_id, quantity: Number(c.quantity) })) },
      });
      setForm(null);
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't save");
    }
  };
  const build = async () => {
    setFieldErr("");
    try {
      const res = await apiService({ method: "POST", url: `/api/v1/manufacturing/boms/${building._id}/build`, data: { org_id: orgId, quantity: Number(buildForm.quantity), date: buildForm.date } });
      showMessage?.(res.data?.message || "Built", "success");
      setBuilding(null);
      setBuildForm({ ...buildForm, quantity: "" });
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't record the build");
    }
  };
  const undo = async (a: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/manufacturing/assemblies/${a._id}`, params: { org_id: orgId } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't undo", "error");
    }
  };
  const removeBom = async (b: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/manufacturing/boms/${b._id}`, params: { org_id: orgId } });
      load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't delete", "error");
    }
  };
  const setComp = (i: number, k: string, v: any) => setForm({ ...form, components: form.components.map((c: any, n: number) => (n === i ? { ...c, [k]: v } : c)) });

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Inventory</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Manufacturing</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => { setForm({ name: "", item_id: "", notes: "", components: [{ item_id: "", quantity: "" }] }); setFieldErr(""); }} sx={{ textTransform: "none", fontWeight: 600 }}>New bill of materials</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 2 }}>
          <Tab label="Bills of materials" />
          <Tab label="Builds" />
        </Tabs>
        {tab === 0 && (
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>{["NAME", "MAKES", "PARTS", "BUILT", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
              </TableHead>
              <TableBody>
                {!boms && <TableRow><TableCell colSpan={5} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
                {boms && boms.length === 0 && <TableRow><TableCell colSpan={5} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No bills of materials yet. Items must have inventory tracking switched on.</TableCell></TableRow>}
                {boms?.map((b) => (
                  <TableRow key={b._id} hover>
                    <TableCell sx={cellSx}>{b.name}{!b.active && <Chip size="small" label="Off" sx={{ ml: 1 }} />}</TableCell>
                    <TableCell sx={cellSx}>{b.item_name}</TableCell>
                    <TableCell sx={cellSx}>{b.components.map((c: any) => `${c.quantity} × ${c.item_name}`).join(", ")}</TableCell>
                    <TableCell sx={cellSx}>{b.units_built} units in {b.builds} builds</TableCell>
                    <TableCell sx={cellSx} align="right">
                      {canCreate && b.active && <Button size="small" onClick={() => { setBuilding(b); setFieldErr(""); }} sx={{ textTransform: "none" }}>Build</Button>}
                      {canDelete && b.builds === 0 && <Button size="small" color="error" onClick={() => removeBom(b)} sx={{ textTransform: "none" }}>Delete</Button>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        {tab === 1 && (
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>{["NUMBER", "DATE", "MADE", "QUANTITY", "UNIT COST", "TOTAL COST", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
              </TableHead>
              <TableBody>
                {!builds && <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
                {builds && builds.length === 0 && <TableRow><TableCell colSpan={7} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>Nothing built yet.</TableCell></TableRow>}
                {builds?.map((a) => (
                  <TableRow key={a._id} hover>
                    <TableCell sx={cellSx}>{a.assembly_number}</TableCell>
                    <TableCell sx={cellSx}>{dayjs(a.date).format("DD-MM-YYYY")}</TableCell>
                    <TableCell sx={cellSx}>{a.item_name}</TableCell>
                    <TableCell sx={cellSx}>{a.quantity}</TableCell>
                    <TableCell sx={cellSx}>{formatINR(a.unit_cost)}</TableCell>
                    <TableCell sx={cellSx}>{formatINR(a.total_cost)}</TableCell>
                    <TableCell sx={cellSx} align="right">{canDelete && <Button size="small" color="error" onClick={() => undo(a)} sx={{ textTransform: "none" }}>Undo</Button>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Box>
      <Dialog open={!!form} onClose={() => setForm(null)} fullWidth maxWidth="sm">
        <DialogTitle>New bill of materials</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
              <TextField size="small" label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <TextField select size="small" label="Makes" value={form.item_id} onChange={(e) => setForm({ ...form, item_id: e.target.value })}>
                {items.map((i) => <MenuItem key={i.item_id} value={i.item_id}>{i.name}</MenuItem>)}
              </TextField>
              <Typography sx={{ fontSize: "13px", fontWeight: 600 }}>Parts for one unit</Typography>
              {form.components.map((c: any, i: number) => (
                <Stack key={i} direction="row" spacing={1}>
                  <TextField select size="small" label="Part" value={c.item_id} onChange={(e) => setComp(i, "item_id", e.target.value)} sx={{ flex: 1 }}>
                    {items.filter((x) => x.item_id !== form.item_id).map((x) => <MenuItem key={x.item_id} value={x.item_id}>{x.name}</MenuItem>)}
                  </TextField>
                  <TextField size="small" label="Quantity" value={c.quantity} onChange={(e) => setComp(i, "quantity", e.target.value)} inputProps={{ inputMode: "decimal" }} sx={{ width: 110 }} />
                  <IconButton size="small" aria-label="Remove part" disabled={form.components.length === 1} onClick={() => setForm({ ...form, components: form.components.filter((_c: any, n: number) => n !== i) })}><DeleteOutlineIcon fontSize="small" /></IconButton>
                </Stack>
              ))}
              <Button size="small" onClick={() => setForm({ ...form, components: [...form.components, { item_id: "", quantity: "" }] })} sx={{ textTransform: "none", alignSelf: "flex-start" }}>Add a part</Button>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={save} sx={{ textTransform: "none" }}>Save</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!building} onClose={() => setBuilding(null)} fullWidth maxWidth="xs">
        <DialogTitle>Build · {building?.name}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
            <TextField size="small" label={`How many ${building?.item_name || ""}`} value={buildForm.quantity} onChange={(e) => setBuildForm({ ...buildForm, quantity: e.target.value })} inputProps={{ inputMode: "decimal" }} />
            <TextField size="small" type="date" label="Date" value={buildForm.date} onChange={(e) => setBuildForm({ ...buildForm, date: e.target.value })} InputLabelProps={{ shrink: true }} />
            <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>The parts are used up now and the finished goods are added, costed from the parts.</Typography>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBuilding(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" disabled={!buildForm.quantity} onClick={build} sx={{ textTransform: "none" }}>Build</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
