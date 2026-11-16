"use client";

// E-way bills: invoices over ₹50,000 need an e-way bill before goods move.
// Save transport details here, then download the file for the GST portal's
// bulk upload.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Checkbox, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);

export default function EwayBillsPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canEdit = perms?.can("ewayBills", "edit");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<any>({});
  const [fieldErr, setFieldErr] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    setRows(null);
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/eway-bills", params: { org_id: orgId } });
      setRows(res.data?.data || []);
      setPicked([]);
    } catch (e: any) {
      setError(e?.message || "Couldn't load invoices");
      setRows([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const edit = (r: any) => {
    setEditing(r);
    setFieldErr("");
    const d = r.detail || {};
    setForm({ trans_mode: d.trans_mode || "road", vehicle_number: d.vehicle_number || "", distance_km: d.distance_km || "", transporter_name: d.transporter_name || "", transporter_id: d.transporter_id || "" });
  };
  const save = async () => {
    try {
      await apiService({ method: "PUT", url: `/api/v1/eway-bills/${editing.invoice_id}`, data: { ...form, org_id: orgId, distance_km: Number(form.distance_km) } });
      setEditing(null);
      showMessage?.("Transport details saved", "success");
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't save");
    }
  };
  const download = async () => {
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/eway-bills/export", params: { org_id: orgId, invoice_ids: picked.join(",") }, responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `eway-bills-${dayjs().format("YYYYMMDD")}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      setError(e?.message || "Couldn't build the file");
    }
  };
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const set = (k: string) => (e: any) => setForm({ ...form, [k]: e.target.value });
  const ready = (rows || []).filter((r) => r.ready);

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Sales</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>E-way bills</Typography>
        </Box>
        <Button variant="contained" disabled={!picked.length} onClick={download} sx={{ textTransform: "none", fontWeight: 600 }}>Download file for GST portal</Button>
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2 }}>{error}</Alert>}
        <Alert severity="info" sx={{ mb: 2 }}>Upload the downloaded file at the e-way bill portal (Generate, then Bulk). This page prepares the file; it doesn&apos;t generate the bill itself.</Alert>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox"><Checkbox size="small" disabled={!ready.length} checked={ready.length > 0 && picked.length === ready.length} onChange={(e) => setPicked(e.target.checked ? ready.map((r) => r.invoice_id) : [])} inputProps={{ "aria-label": "Select all" }} /></TableCell>
                {["INVOICE", "CUSTOMER", "DATE", "VALUE", "STATUS", ""].map((h) => <TableCell key={h} sx={headCellSx} align={h === "VALUE" ? "right" : "left"}>{h}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={7} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No invoices over ₹50,000 in the last 60 days.</TableCell></TableRow>}
              {rows?.map((r) => (
                <TableRow key={r.invoice_id} hover>
                  <TableCell padding="checkbox"><Checkbox size="small" disabled={!r.ready} checked={picked.includes(r.invoice_id)} onChange={() => toggle(r.invoice_id)} inputProps={{ "aria-label": `Select ${r.invoice_number}` }} /></TableCell>
                  <TableCell sx={cellSx}>{r.invoice_number}</TableCell>
                  <TableCell sx={cellSx}>{r.customer_name}</TableCell>
                  <TableCell sx={cellSx}>{dayjs(r.date).format("DD-MM-YYYY")}</TableCell>
                  <TableCell sx={cellSx} align="right">{formatINR(r.total)}</TableCell>
                  <TableCell sx={cellSx}>{r.ready ? <Chip size="small" color="success" label="Ready" /> : <Typography sx={{ fontSize: "12px", color: "error.main" }}>Needs {r.missing.join(", ")}</Typography>}</TableCell>
                  <TableCell sx={cellSx} align="right">{canEdit && <Button size="small" onClick={() => edit(r)} sx={{ textTransform: "none" }}>Transport</Button>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
      <Dialog open={!!editing} onClose={() => setEditing(null)} fullWidth maxWidth="xs">
        <DialogTitle>Transport details · {editing?.invoice_number}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
            <TextField size="small" label="Vehicle number" value={form.vehicle_number || ""} onChange={set("vehicle_number")} helperText="e.g. TN09AB1234" />
            <TextField size="small" label="Distance (km)" value={form.distance_km ?? ""} onChange={set("distance_km")} inputProps={{ inputMode: "numeric" }} helperText="1 to 4000" />
            <TextField size="small" label="Transporter name (optional)" value={form.transporter_name || ""} onChange={set("transporter_name")} />
            <TextField size="small" label="Transporter GSTIN (optional)" value={form.transporter_id || ""} onChange={set("transporter_id")} helperText="15 characters, e.g. 27AAPFU0939F1ZV" />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={save} sx={{ textTransform: "none" }}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
