"use client";

// Financial goals, shared by the company and personal areas: a target by a
// date, progress from money put aside plus linked holdings, and the monthly
// saving still needed.
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import dayjs from "dayjs";
import apiService from "../../services/axiosService";
import { useSnackbar } from "../../components/SnackbarProvider";
import { usePermissions } from "../../services/PermissionProvider";
import { formatINR } from "../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const STATUS: Record<string, { label: string; color: "success" | "warning" | "error" | "info" }> = {
  achieved: { label: "Achieved", color: "success" },
  on_track: { label: "On track", color: "info" },
  behind: { label: "Behind", color: "warning" },
  overdue: { label: "Overdue", color: "error" },
};

export default function Goals({ scope }: { scope: "company" | "personal" }) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const page = scope === "company" ? "investments" : "personalWealth";
  const canCreate = perms?.can(page, "create");
  const canEdit = perms?.can(page, "edit");
  const canDelete = perms?.can(page, "delete");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [goals, setGoals] = useState<any[] | null>(null);
  const [holdings, setHoldings] = useState<any[]>([]);
  const [error, setError] = useState<string>("");
  const [form, setForm] = useState<any>(null);
  const [formError, setFormError] = useState<string>("");
  const [add, setAdd] = useState<any>(null);

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const base = `/api/v1/wealth/${scope}/goals`;
  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: base, params: { org_id: orgId } });
      setGoals(res.data?.data || []);
      setHoldings(res.data?.holdings || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load goals");
      setGoals([]);
    }
  }, [orgId, base]);
  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setFormError("");
    try {
      const body = { org_id: orgId, name: form.name, target_amount: Number(form.target_amount), target_date: form.target_date, linked_investments: form.linked };
      if (form._id) await apiService({ method: "PATCH", url: `${base}/${form._id}`, data: body });
      else await apiService({ method: "POST", url: base, data: body });
      setForm(null);
      await load();
    } catch (e: any) {
      setFormError(e?.message || "Couldn't save the goal");
    }
  };
  const contribute = async () => {
    setFormError("");
    try {
      await apiService({ method: "POST", url: `${base}/${add.goal._id}/contributions`, data: { org_id: orgId, amount: Number(add.amount), date: add.date, note: add.note } });
      setAdd(null);
      await load();
    } catch (e: any) {
      setFormError(e?.message || "Couldn't save");
    }
  };
  const undo = async (g: any, c: any) => {
    try {
      await apiService({ method: "DELETE", url: `${base}/${g._id}/contributions/${c._id}`, params: { org_id: orgId } });
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't remove", "error");
    }
  };
  const remove = async (g: any) => {
    try {
      await apiService({ method: "DELETE", url: `${base}/${g._id}`, params: { org_id: orgId } });
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't delete", "error");
    }
  };

  const toggleLink = (id: string) => setForm((f: any) => ({ ...f, linked: f.linked.includes(id) ? f.linked.filter((x: string) => x !== id) : [...f.linked, id] }));

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Wealth</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>{scope === "company" ? "Company goals" : "Personal goals"}</Typography>
        </Box>
        {canCreate && <Button variant="contained" onClick={() => { setFormError(""); setForm({ name: "", target_amount: "", target_date: dayjs().add(1, "year").format("YYYY-MM-DD"), linked: [] }); }} sx={{ textTransform: "none", fontWeight: 600 }}>New goal</Button>}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {!goals && <CircularProgress size={22} />}
        {goals && goals.length === 0 && <Typography sx={{ color: "#9a9db0", py: 4, textAlign: "center" }}>No goals yet. Set a target, such as an expansion fund or a tax reserve.</Typography>}
        <Stack spacing={2}>
          {goals?.map((g) => (
            <Paper key={g._id} variant="outlined" sx={{ p: 2 }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1, flexWrap: "wrap" }}>
                <Box>
                  <Typography sx={{ fontWeight: 600, fontSize: "15px" }}>{g.name} <Chip size="small" color={STATUS[g.status].color} label={STATUS[g.status].label} sx={{ ml: 0.5 }} /></Typography>
                  <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>Target {formatINR(g.target_amount)} by {dayjs(g.target_date).format("DD-MM-YYYY")}</Typography>
                </Box>
                <Box sx={{ textAlign: "right" }}>
                  {g.status !== "achieved" && <Typography sx={{ fontSize: "13px", fontWeight: 600 }}>{g.status === "overdue" ? `${formatINR(g.remaining)} still to go` : `Save ${formatINR(g.monthly_needed)} a month`}</Typography>}
                  {g.status !== "achieved" && g.status !== "overdue" && <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>for {g.months_left} more month{g.months_left === 1 ? "" : "s"}</Typography>}
                </Box>
              </Box>
              <LinearProgress variant="determinate" value={g.percent} color={STATUS[g.status].color === "info" ? "primary" : STATUS[g.status].color} sx={{ height: 10, borderRadius: 5, my: 1.5 }} aria-label={`${g.name} progress`} />
              <Box sx={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}>
                <Typography sx={{ fontSize: "13px" }}>{formatINR(g.saved)} saved ({g.percent}%)</Typography>
                <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>
                  {g.put_aside > 0 && `${formatINR(g.put_aside)} put aside`}{g.put_aside > 0 && g.from_holdings > 0 && " + "}{g.from_holdings > 0 && `${formatINR(g.from_holdings)} in ${g.linked_investments.filter((h: any) => h.status === "active").map((h: any) => h.name).join(", ")}`}
                </Typography>
              </Box>
              {g.contributions.length > 0 && (
                <Box sx={{ mt: 1 }}>
                  {g.contributions.slice(0, 3).map((c: any) => (
                    <Box key={c._id} sx={{ display: "flex", alignItems: "center", gap: 1, fontSize: "12px", color: "#6c718a" }}>
                      <span>{dayjs(c.date).format("DD-MM-YYYY")}</span><span>{formatINR(c.amount)}</span><span>{c.note}</span>
                      {canEdit && <IconButton size="small" aria-label="Remove entry" onClick={() => undo(g, c)}><DeleteOutlineIcon sx={{ fontSize: 14 }} /></IconButton>}
                    </Box>
                  ))}
                </Box>
              )}
              <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                {canEdit && g.status !== "achieved" && <Button size="small" variant="outlined" onClick={() => { setFormError(""); setAdd({ goal: g, amount: "", date: dayjs().format("YYYY-MM-DD"), note: "" }); }} sx={{ textTransform: "none" }}>Add savings</Button>}
                {canEdit && <Button size="small" onClick={() => { setFormError(""); setForm({ _id: g._id, name: g.name, target_amount: String(g.target_amount), target_date: g.target_date, linked: g.linked_investments.map((h: any) => h._id) }); }} sx={{ textTransform: "none" }}>Edit</Button>}
                {canDelete && <Button size="small" color="error" onClick={() => remove(g)} sx={{ textTransform: "none" }}>Delete</Button>}
              </Stack>
            </Paper>
          ))}
        </Stack>
      </Box>

      <Dialog open={Boolean(form)} onClose={() => setForm(null)} fullWidth maxWidth="xs">
        <DialogTitle>{form?._id ? "Edit goal" : "New goal"}</DialogTitle>
        <DialogContent>
          {form && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField size="small" label="Goal" value={form.name} onChange={(e) => setForm({ ...form, name: (e.target as any).value })} fullWidth />
              <TextField size="small" label="Target (₹)" value={form.target_amount} onChange={(e) => setForm({ ...form, target_amount: (e.target as any).value })} fullWidth />
              <TextField size="small" type="date" label="Reach it by" value={form.target_date} onChange={(e) => setForm({ ...form, target_date: (e.target as any).value })} InputLabelProps={{ shrink: true }} fullWidth />
              {holdings.length > 0 && (
                <Box>
                  <Typography sx={{ fontSize: "13px", fontWeight: 600 }}>Count these holdings towards it</Typography>
                  {holdings.map((h) => <FormControlLabel key={h._id} sx={{ display: "block" }} control={<Checkbox size="small" checked={form.linked.includes(h._id)} onChange={() => toggleLink(h._id)} />} label={h.name} />)}
                </Box>
              )}
              {formError && <Alert severity="error">{formError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setForm(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={!form?.name || !form?.target_amount} sx={{ textTransform: "none", fontWeight: 600 }}>Save</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(add)} onClose={() => setAdd(null)} fullWidth maxWidth="xs">
        <DialogTitle>Add savings to {add?.goal?.name}</DialogTitle>
        <DialogContent>
          {add && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField size="small" label="Amount (₹)" value={add.amount} onChange={(e) => setAdd({ ...add, amount: (e.target as any).value })} fullWidth />
              <TextField size="small" type="date" label="Date" value={add.date} onChange={(e) => setAdd({ ...add, date: (e.target as any).value })} InputLabelProps={{ shrink: true }} fullWidth />
              <TextField size="small" label="Note (optional)" value={add.note} onChange={(e) => setAdd({ ...add, note: (e.target as any).value })} fullWidth />
              {formError && <Alert severity="error">{formError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAdd(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={contribute} disabled={!add?.amount} sx={{ textTransform: "none", fontWeight: 600 }}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
