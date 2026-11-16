"use client";

// Two optional panels for a document's page: its custom fields, and its
// approval status. Each shows nothing unless the organisation uses it and the
// signed-in user is allowed to see it.
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Checkbox, Chip, FormControlLabel, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import apiService from "../services/axiosService";
import { useSnackbar } from "./SnackbarProvider";
import { usePermissions } from "../services/PermissionProvider";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const APPROVAL_MODULES = ["invoice", "bill", "expense", "purchaseorder", "creditnote", "payment"];

export default function DocExtras({ module, recordId, amount, label }: { module: string; recordId?: string; amount?: number; label?: string }) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const [orgId, setOrgId] = useState<string | null>(null);
  const [fields, setFields] = useState<any | null>(null);
  const [values, setValues] = useState<any>({});
  const [err, setErr] = useState("");
  const [approval, setApproval] = useState<any | null>(null);
  const [centres, setCentres] = useState<any[]>([]);
  const [centreId, setCentreId] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const loadFields = useCallback(async () => {
    if (!orgId || !recordId || !perms?.can("customFields", "view")) return;
    try {
      const res = await apiService({ method: "GET", url: `/api/v1/custom-fields/values/${module}/${encodeURIComponent(recordId)}`, params: { org_id: orgId } });
      setFields(res.data?.data || null);
      setValues(res.data?.data?.values || {});
    } catch {
      setFields(null);
    }
  }, [orgId, recordId, module, perms]);
  const loadApproval = useCallback(async () => {
    if (!orgId || !recordId || !APPROVAL_MODULES.includes(module) || !perms?.can("approvals", "view")) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/approvals/check", params: { org_id: orgId, module, record_id: recordId, amount: amount || 0 } });
      setApproval(res.data?.data || null);
    } catch {
      setApproval(null);
    }
  }, [orgId, recordId, module, amount, perms]);
  const loadCentres = useCallback(async () => {
    if (!orgId || !recordId || !["invoice", "bill", "expense"].includes(module) || !perms?.can("costCentres", "view")) return;
    try {
      const [list, mine] = await Promise.all([
        apiService({ method: "GET", url: "/api/v1/cost-centres", params: { org_id: orgId } }),
        apiService({ method: "GET", url: "/api/v1/cost-centres/assignment", params: { org_id: orgId, module, record_id: recordId } }),
      ]);
      setCentres((list.data?.data || []).filter((c: any) => c.active || c._id === mine.data?.data?.centre_id));
      setCentreId(mine.data?.data?.centre_id || "");
    } catch {
      setCentres([]);
    }
  }, [orgId, recordId, module, perms]);
  const tag = async (id: string) => {
    try {
      await apiService({ method: "PUT", url: "/api/v1/cost-centres/assign", data: { org_id: orgId, module, record_id: recordId, centre_id: id || null } });
      setCentreId(id);
      showMessage?.(id ? "Cost centre set" : "Cost centre removed", "success");
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't set the cost centre", "error");
    }
  };
  useEffect(() => {
    loadCentres();
    loadFields();
    loadApproval();
  }, [loadFields, loadApproval]);

  const save = async () => {
    setErr("");
    try {
      await apiService({ method: "PUT", url: `/api/v1/custom-fields/values/${module}/${encodeURIComponent(recordId || "")}`, data: { org_id: orgId, values } });
      showMessage?.("Custom fields saved", "success");
    } catch (e: any) {
      setErr(e?.message || "Couldn't save");
    }
  };
  const ask = async () => {
    try {
      await apiService({ method: "POST", url: "/api/v1/approvals", data: { org_id: orgId, module, record_id: recordId, record_label: label || recordId, amount: amount || 0 } });
      showMessage?.("Sent for approval", "success");
      loadApproval();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't send for approval", "error");
    }
  };

  const defs: any[] = fields?.definitions || [];
  const canFill = perms?.can("customFields", "fill");
  const set = (k: string, v: any) => setValues({ ...values, [k]: v });

  return (
    <Stack spacing={1.5} sx={{ my: 1.5, width: "100%", maxWidth: "8.27in", mx: "auto" }}>
      {approval?.required && (
        <Paper variant="outlined" sx={{ p: 1.5, display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
          <Typography sx={{ fontSize: "13px", fontWeight: 600 }}>Approval</Typography>
          <Chip size="small" color={approval.status === "approved" ? "success" : approval.status === "pending" ? "warning" : approval.status === "rejected" ? "error" : "default"} label={approval.status === "none" ? "Not requested" : approval.status} />
          {["none", "rejected", "cancelled"].includes(approval.status) && perms?.can("approvals", "create") && (
            <Button size="small" variant="outlined" onClick={ask} sx={{ textTransform: "none" }}>Send for approval</Button>
          )}
        </Paper>
      )}
      {centres.length > 0 && (
        <Paper variant="outlined" sx={{ p: 1.5, display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
          <Typography sx={{ fontSize: "13px", fontWeight: 600 }}>Cost centre</Typography>
          <TextField select size="small" disabled={!perms?.can("costCentres", "edit")} value={centreId} onChange={(e) => tag(e.target.value)} sx={{ minWidth: 200 }}>
            <MenuItem value="">None</MenuItem>
            {centres.map((c) => <MenuItem key={c._id} value={c._id}>{c.name}</MenuItem>)}
          </TextField>
        </Paper>
      )}
      {defs.length > 0 && (
        <Paper variant="outlined" sx={{ p: 1.5 }}>
          <Typography sx={{ fontSize: "13px", fontWeight: 600, mb: 1 }}>Custom fields</Typography>
          {err && <Alert severity="error" sx={{ mb: 1 }}>{err}</Alert>}
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5 }}>
            {defs.map((d) =>
              d.type === "checkbox" ? (
                <FormControlLabel key={d.key} control={<Checkbox size="small" disabled={!canFill} checked={values[d.key] === true} onChange={(e) => set(d.key, e.target.checked)} />} label={d.label} />
              ) : d.type === "dropdown" ? (
                <TextField key={d.key} select size="small" disabled={!canFill} label={d.label + (d.required ? " *" : "")} value={values[d.key] ?? ""} onChange={(e) => set(d.key, e.target.value)}>
                  <MenuItem value="">None</MenuItem>
                  {d.options.map((o: string) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
                </TextField>
              ) : (
                <TextField key={d.key} size="small" disabled={!canFill} label={d.label + (d.required ? " *" : "")} type={d.type === "date" ? "date" : "text"} InputLabelProps={d.type === "date" ? { shrink: true } : undefined}
                  inputProps={d.type === "number" ? { inputMode: "decimal" } : undefined} value={values[d.key] ?? ""} onChange={(e) => set(d.key, e.target.value)}
                  helperText={d.type === "number" ? "A number" : undefined} />
              )
            )}
          </Box>
          {canFill && <Button size="small" variant="contained" onClick={save} sx={{ textTransform: "none", mt: 1.5 }}>Save custom fields</Button>}
        </Paper>
      )}
    </Stack>
  );
}
