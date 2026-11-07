"use client";

// Net worth and allocation, shared by the company view (books + investment
// register) and the personal view (holdings + hand-entered assets and loans).
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
import apiService from "../../services/axiosService";
import { useSnackbar } from "../../components/SnackbarProvider";
import { usePermissions } from "../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const PALETTE = ["#2f6fdb", "#1b7a2f", "#d98a1c", "#8a4fd6", "#c43d5b", "#16a3a3", "#7a8199", "#a5611f"];

export default function NetWorth({ scope }: { scope: "company" | "personal" }) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const page = scope === "company" ? "investments" : "personalWealth";
  const canCreate = perms?.can(page, "create");
  const canEdit = perms?.can(page, "edit");
  const canDelete = perms?.can(page, "delete");
  const personal = scope === "personal";
  const [orgId, setOrgId] = useState<string | null>(null);
  const [asOf, setAsOf] = useState<string>(dayjs().format("YYYY-MM-DD"));
  const [data, setData] = useState<any>(null);
  const [entries, setEntries] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>({ categories: { asset: [], liability: [] }, labels: {} });
  const [error, setError] = useState<string>("");
  const [form, setForm] = useState<any>(null);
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
      const nw = await apiService({ method: "GET", url: `/api/v1/wealth/${scope}/net-worth`, params: { org_id: orgId, as_of: asOf } });
      setData(nw.data?.data || null);
      if (personal) {
        const en = await apiService({ method: "GET", url: "/api/v1/wealth/personal/entries", params: { org_id: orgId } });
        setEntries(en.data?.data || []);
        setMeta({ categories: en.data?.categories || { asset: [], liability: [] }, labels: en.data?.labels || {} });
      }
    } catch (e: any) {
      setError(e?.message || "Couldn't work out net worth");
    }
  }, [orgId, asOf, scope, personal]);
  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setFormError("");
    try {
      const body = { org_id: orgId, type: form.type, category: form.category, name: form.name, amount: Number(form.amount), as_on: form.as_on };
      if (form._id) await apiService({ method: "PATCH", url: `/api/v1/wealth/personal/entries/${form._id}`, data: body });
      else await apiService({ method: "POST", url: "/api/v1/wealth/personal/entries", data: body });
      setForm(null);
      await load();
    } catch (e: any) {
      setFormError(e?.message || "Couldn't save");
    }
  };
  const remove = async (e: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/wealth/personal/entries/${e._id}`, params: { org_id: orgId } });
      await load();
    } catch (err: any) {
      showMessage?.(err?.message || "Couldn't delete", "error");
    }
  };

  const allocation: any[] = data?.allocation || [];

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Wealth</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>{personal ? "Personal net worth" : "Company net worth"}</Typography>
        </Box>
        <TextField size="small" type="date" label="As on" value={asOf} onChange={(e) => setAsOf((e.target as any).value)} InputLabelProps={{ shrink: true }} />
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {!data && !error && <CircularProgress size={22} />}
        {data && (
          <>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
              <Paper variant="outlined" sx={{ p: 2, flex: 1 }}><Typography sx={{ fontSize: "12px", color: "#6c718a" }}>ASSETS</Typography><Typography sx={{ fontSize: "22px", fontWeight: 600 }}>{formatINR(data.total_assets)}</Typography></Paper>
              <Paper variant="outlined" sx={{ p: 2, flex: 1 }}><Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{personal ? "LOANS" : "LIABILITIES"}</Typography><Typography sx={{ fontSize: "22px", fontWeight: 600 }}>{formatINR(data.total_liabilities)}</Typography></Paper>
              <Paper variant="outlined" sx={{ p: 2, flex: 1, borderColor: "primary.main" }}><Typography sx={{ fontSize: "12px", color: "#6c718a" }}>NET WORTH</Typography><Typography sx={{ fontSize: "22px", fontWeight: 700, color: data.net_worth < 0 ? "error.main" : "inherit" }}>{formatINR(data.net_worth)}</Typography></Paper>
            </Stack>
            {!personal && data.unrealised_gain !== 0 && (
              <Alert severity="info" sx={{ mb: 2 }}>
                Your books show {formatINR(data.net_worth_in_books)} because investments are kept at cost. Counting them at today&apos;s value adds {formatINR(data.unrealised_gain)}.
              </Alert>
            )}
            {!personal && data.register_matches_books === false && (
              <Alert severity="warning" sx={{ mb: 2 }}>The investments register and the Investments Held account in your books don&apos;t agree. Check the register or any manual journals.</Alert>
            )}

            <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
              <Typography sx={{ fontWeight: 600, fontSize: "14px", mb: 1.5 }}>Where your assets are</Typography>
              {allocation.length === 0 && <Typography sx={{ color: "#9a9db0", fontSize: "13px" }}>Nothing to show yet.</Typography>}
              {allocation.length > 0 && (
                <Box sx={{ display: "flex", height: 14, borderRadius: 7, overflow: "hidden", mb: 2 }} role="img" aria-label="Allocation of assets">
                  {allocation.map((s, i) => <Box key={s.key} title={`${s.label} ${s.percent}%`} sx={{ width: `${Math.max(s.percent, 0.5)}%`, bgcolor: PALETTE[i % PALETTE.length] }} />)}
                </Box>
              )}
              <Stack spacing={0.75}>
                {allocation.map((s, i) => (
                  <Box key={s.key} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Box sx={{ width: 10, height: 10, borderRadius: "2px", bgcolor: PALETTE[i % PALETTE.length], flexShrink: 0 }} />
                    <Typography sx={{ flex: 1, fontSize: "13px" }}>{s.label}</Typography>
                    <Typography sx={{ fontSize: "13px", color: "#6c718a", width: 52, textAlign: "right" }}>{s.percent}%</Typography>
                    <Typography sx={{ fontSize: "13px", fontWeight: 600, width: 120, textAlign: "right" }}>{formatINR(s.value)}</Typography>
                  </Box>
                ))}
              </Stack>
            </Paper>
          </>
        )}

        {personal && (
          <>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
              <Typography sx={{ fontWeight: 600, fontSize: "14px" }}>Other assets and loans</Typography>
              {canCreate && <Button size="small" variant="outlined" onClick={() => { setFormError(""); setForm({ type: "asset", category: "home", name: "", amount: "", as_on: dayjs().format("YYYY-MM-DD") }); }} sx={{ textTransform: "none" }}>Add</Button>}
            </Box>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={headCellSx}>NAME</TableCell>
                    <TableCell sx={headCellSx}>TYPE</TableCell>
                    <TableCell sx={headCellSx} align="right">AMOUNT</TableCell>
                    <TableCell sx={headCellSx}>AS ON</TableCell>
                    <TableCell />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {entries.length === 0 && <TableRow><TableCell colSpan={5} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 3 }}>Add your home, savings, loans and cards to complete the picture.</TableCell></TableRow>}
                  {entries.map((e) => (
                    <TableRow key={e._id} hover>
                      <TableCell sx={cellSx}>{e.name}</TableCell>
                      <TableCell sx={cellSx}>{e.type === "asset" ? "Asset" : "Loan"} · {meta.labels[e.category] || e.category}</TableCell>
                      <TableCell sx={{ ...cellSx, color: e.type === "liability" ? "error.main" : "inherit" }} align="right">{formatINR(e.amount)}</TableCell>
                      <TableCell sx={cellSx}>{dayjs(e.as_on).format("DD-MM-YYYY")}</TableCell>
                      <TableCell sx={cellSx} align="right">
                        {canEdit && <Button size="small" onClick={() => { setFormError(""); setForm({ _id: e._id, type: e.type, category: e.category, name: e.name, amount: String(e.amount), as_on: dayjs().format("YYYY-MM-DD") }); }} sx={{ textTransform: "none" }}>Update</Button>}
                        {canDelete && <IconButton size="small" aria-label={`Delete ${e.name}`} onClick={() => remove(e)}><DeleteOutlineIcon fontSize="small" /></IconButton>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
      </Box>

      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>{form?._id ? "Update" : "Add"} asset or loan</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField select size="small" label="Type" value={form.type} disabled={Boolean(form._id)} onChange={(e) => setForm({ ...form, type: (e.target as any).value, category: (e.target as any).value === "asset" ? "home" : "home_loan" })} fullWidth>
                <MenuItem value="asset">Asset (something I own)</MenuItem>
                <MenuItem value="liability">Loan (something I owe)</MenuItem>
              </TextField>
              <TextField select size="small" label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: (e.target as any).value })} fullWidth>
                {(meta.categories[form.type] || []).map((c: string) => <MenuItem key={c} value={c}>{meta.labels[c] || c}</MenuItem>)}
              </TextField>
              <TextField size="small" label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: (e.target as any).value })} fullWidth />
              <TextField size="small" label="Amount (₹)" value={form.amount} onChange={(e) => setForm({ ...form, amount: (e.target as any).value })} fullWidth />
              <TextField size="small" type="date" label="As on" value={form.as_on} onChange={(e) => setForm({ ...form, as_on: (e.target as any).value })} InputLabelProps={{ shrink: true }} fullWidth />
              {formError && <Alert severity="error">{formError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={!form?.name || form?.amount === ""} sx={{ textTransform: "none", fontWeight: 600 }}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
