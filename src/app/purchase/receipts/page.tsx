"use client";

// Receipt capture: upload a photo or PDF of a receipt (on a phone this opens
// the camera), check the details, and turn it into an expense.
import React, { useCallback, useEffect, useRef, useState } from "react";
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
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import { formatINR } from "../../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);

// Shows the receipt through the authenticated API (an <img> can't send the token).
function Preview({ orgId, receipt }: { orgId: string; receipt: any }) {
  const [url, setUrl] = useState<string>("");
  useEffect(() => {
    let revoke = "";
    let alive = true;
    apiService({ method: "GET", url: `/api/v1/receipts/${receipt._id}/file`, params: { org_id: orgId }, responseType: "blob" })
      .then((res: any) => {
        if (!alive) return;
        revoke = URL.createObjectURL(res.data);
        setUrl(revoke);
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [orgId, receipt._id]);
  if (!url) return <Box sx={{ height: 220, display: "flex", alignItems: "center", justifyContent: "center" }}><CircularProgress size={22} /></Box>;
  if (receipt.mime === "application/pdf") return <Button href={url} target="_blank" rel="noopener" sx={{ textTransform: "none" }}>Open the PDF</Button>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="Receipt" style={{ width: "100%", maxHeight: 320, objectFit: "contain", background: "#f6f6fa", borderRadius: 6 }} />;
}

export default function ReceiptsPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("receipts", "create");
  const canEdit = perms?.can("receipts", "edit");
  const canDelete = perms?.can("receipts", "delete");
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [tab, setTab] = useState<string>("new");
  const [rows, setRows] = useState<any[] | null>(null);
  const [lookups, setLookups] = useState<any>({ expense_accounts: [], paid_through: [] });
  const [error, setError] = useState<string>("");
  const [uploading, setUploading] = useState<boolean>(false);
  const [open, setOpen] = useState<any>(null);
  const [formError, setFormError] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const [l, lk] = await Promise.all([
        apiService({ method: "GET", url: "/api/v1/receipts", params: { org_id: orgId, status: tab } }),
        apiService({ method: "GET", url: "/api/v1/receipts/lookups", params: { org_id: orgId } }),
      ]);
      setRows(l.data?.data || []);
      setLookups(lk.data?.data || { expense_accounts: [], paid_through: [] });
    } catch (e: any) {
      setError(e?.message || "Couldn't load receipts");
      setRows([]);
    }
  }, [orgId, tab]);
  useEffect(() => {
    load();
  }, [load]);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await apiService({ method: "POST", url: "/api/v1/receipts", params: { org_id: orgId }, data: body, file: true });
      showMessage?.(res.data?.data?.read_by_ai ? "Receipt added and read" : "Receipt added. Fill in its details.", "success");
      await load();
      setFormError("");
      setOpen({ ...res.data.data, expense_account_id: "", paid_through_account_id: "", tax_percent: "" });
    } catch (err: any) {
      showMessage?.(err?.message || "Couldn't add the receipt", "error");
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    await apiService({ method: "PATCH", url: `/api/v1/receipts/${open._id}`, data: { org_id: orgId, vendor: open.vendor, date: open.date, amount: open.amount, note: open.note } });
  };

  const saveOnly = async () => {
    setFormError("");
    try {
      await save();
      setOpen(null);
      await load();
    } catch (e: any) {
      setFormError(e?.message || "Couldn't save");
    }
  };

  const makeExpense = async () => {
    setBusy(true);
    setFormError("");
    try {
      await save();
      const exp = lookups.expense_accounts.find((a: any) => a.account_id === open.expense_account_id);
      const paid = lookups.paid_through.find((a: any) => a.account_id === open.paid_through_account_id);
      const res = await apiService({
        method: "POST",
        url: `/api/v1/receipts/${open._id}/expense`,
        data: { org_id: orgId, expense_account_id: exp?.account_id, expense_account_name: exp?.account_name, paid_through_account_id: paid?.account_id, paid_through_account_name: paid?.account_name, tax_percent: open.tax_percent || 0 },
      });
      showMessage?.(res.data?.message || "Expense created", "success");
      setOpen(null);
      await load();
    } catch (e: any) {
      setFormError(e?.message || "Couldn't create the expense");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (r: any) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/receipts/${r._id}`, params: { org_id: orgId } });
      await load();
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't delete", "error");
    }
  };

  const editable = open && open.status === "new" && canEdit;

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Purchases</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Receipt capture</Typography>
        </Box>
        {canCreate && (
          <>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" capture="environment" hidden onChange={onFile} />
            <Button variant="contained" disabled={uploading} onClick={() => fileRef.current?.click()} sx={{ textTransform: "none", fontWeight: 600 }}>{uploading ? "Uploading…" : "Add receipt"}</Button>
          </>
        )}
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
          <Chip label="To review" color={tab === "new" ? "primary" : "default"} onClick={() => setTab("new")} />
          <Chip label="Made into expenses" color={tab === "converted" ? "primary" : "default"} onClick={() => setTab("converted")} />
        </Stack>
        {!rows && <CircularProgress size={22} />}
        {rows && rows.length === 0 && <Typography sx={{ color: "#9a9db0", py: 4, textAlign: "center" }}>{tab === "new" ? "No receipts waiting. Add one with the button above." : "None yet."}</Typography>}
        <Stack spacing={1}>
          {rows?.map((r) => (
            <Paper key={r._id} variant="outlined" sx={{ p: 1.5, display: "flex", alignItems: "center", gap: 1.5, cursor: "pointer" }} onClick={() => { setFormError(""); setOpen({ ...r, expense_account_id: "", paid_through_account_id: "", tax_percent: "" }); }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 600, fontSize: "14px" }} noWrap>{r.vendor || r.file_name || "Receipt"}</Typography>
                <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{r.date ? dayjs(r.date).format("DD-MM-YYYY") : "No date"}{r.expense_number ? ` · ${r.expense_number}` : ""}</Typography>
              </Box>
              <Typography sx={{ fontWeight: 600 }}>{r.amount ? formatINR(r.amount) : "–"}</Typography>
              {canDelete && r.status === "new" && <IconButton size="small" aria-label="Delete receipt" onClick={(e) => { e.stopPropagation(); remove(r); }}><DeleteOutlineIcon fontSize="small" /></IconButton>}
            </Paper>
          ))}
        </Stack>
      </Box>

      <Dialog open={Boolean(open)} onClose={() => setOpen(null)} fullWidth maxWidth="sm">
        <DialogTitle>{open?.status === "converted" ? `Expense ${open.expense_number}` : "Check the receipt"}</DialogTitle>
        <DialogContent>
          {open && orgId && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Preview orgId={orgId} receipt={open} />
              {open.read_by_ai && <Alert severity="info">These details were read from the picture. Please check them.</Alert>}
              <TextField size="small" label="Vendor" value={open.vendor || ""} disabled={!editable} onChange={(e) => setOpen({ ...open, vendor: (e.target as any).value })} fullWidth />
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField size="small" type="date" label="Date" value={open.date || ""} disabled={!editable} onChange={(e) => setOpen({ ...open, date: (e.target as any).value })} InputLabelProps={{ shrink: true }} fullWidth />
                <TextField size="small" label="Total paid (₹)" value={open.amount || ""} disabled={!editable} onChange={(e) => setOpen({ ...open, amount: (e.target as any).value })} fullWidth />
              </Stack>
              <TextField size="small" label="What was it for?" value={open.note || ""} disabled={!editable} onChange={(e) => setOpen({ ...open, note: (e.target as any).value })} fullWidth />
              {editable && (
                <>
                  <TextField select size="small" label="Expense account" value={open.expense_account_id} onChange={(e) => setOpen({ ...open, expense_account_id: (e.target as any).value })} fullWidth>
                    {lookups.expense_accounts.map((a: any) => <MenuItem key={a.account_id} value={a.account_id}>{a.account_name}</MenuItem>)}
                  </TextField>
                  <TextField select size="small" label="Paid from" value={open.paid_through_account_id} onChange={(e) => setOpen({ ...open, paid_through_account_id: (e.target as any).value })} fullWidth>
                    {lookups.paid_through.map((a: any) => <MenuItem key={a.account_id} value={a.account_id}>{a.account_name}</MenuItem>)}
                  </TextField>
                  <TextField select size="small" label="GST included in the total" value={open.tax_percent} onChange={(e) => setOpen({ ...open, tax_percent: (e.target as any).value })} fullWidth>
                    <MenuItem value="">None</MenuItem>
                    {[5, 12, 18, 28].map((p) => <MenuItem key={p} value={p}>{p}%</MenuItem>)}
                  </TextField>
                </>
              )}
              {formError && <Alert severity="error">{formError}</Alert>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(null)} sx={{ textTransform: "none" }}>Close</Button>
          {editable && <Button onClick={saveOnly} sx={{ textTransform: "none" }}>Save for later</Button>}
          {editable && <Button variant="contained" onClick={makeExpense} disabled={busy || !open?.expense_account_id || !open?.paid_through_account_id} sx={{ textTransform: "none", fontWeight: 600 }}>Make expense</Button>}
        </DialogActions>
      </Dialog>
    </Box>
  );
}
