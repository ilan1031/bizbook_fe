"use client";

// Approvals: requests waiting for a decision, and the rule for each document
// type (from what amount it needs sign-off, and who can give it).
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Paper, Stack, Switch, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tabs, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../services/axiosService";
import { useSnackbar } from "../../components/SnackbarProvider";
import { usePermissions } from "../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../reports/ReportShell";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const COLORS: any = { pending: "warning", approved: "success", rejected: "error", cancelled: "default" };

export default function ApprovalsPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canApprove = perms?.can("approvals", "approve");
  const canRules = perms?.can("approvals", "edit");
  const [orgId, setOrgId] = useState<string | null>(null);
  const [tab, setTab] = useState(0);
  const [rows, setRows] = useState<any[] | null>(null);
  const [rules, setRules] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [deciding, setDeciding] = useState<any>(null);
  const [comment, setComment] = useState("");
  const [editing, setEditing] = useState<any>(null);
  const [fieldErr, setFieldErr] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);
  const load = useCallback(async () => {
    if (!orgId) return;
    setError("");
    try {
      const [a, r] = await Promise.all([
        apiService({ method: "GET", url: "/api/v1/approvals", params: { org_id: orgId } }),
        apiService({ method: "GET", url: "/api/v1/approvals/rules", params: { org_id: orgId } }),
      ]);
      setRows(a.data?.data || []);
      setRules(r.data?.data || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load approvals");
      setRows([]);
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const decide = async (decision: "approved" | "rejected") => {
    setFieldErr("");
    try {
      await apiService({ method: "POST", url: `/api/v1/approvals/${deciding._id}/decide`, data: { org_id: orgId, decision, comment } });
      setDeciding(null);
      setComment("");
      showMessage?.(decision === "approved" ? "Approved" : "Rejected", "success");
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't record the decision");
    }
  };
  const saveRule = async () => {
    setFieldErr("");
    try {
      await apiService({
        method: "PUT",
        url: `/api/v1/approvals/rules/${editing.module}`,
        data: { org_id: orgId, enabled: editing.enabled, min_amount: editing.min_amount === "" ? 0 : editing.min_amount, allow_self_approval: editing.allow_self_approval, approver_ids: String(editing.approvers || "").split(",").map((x) => x.trim()).filter(Boolean) },
      });
      setEditing(null);
      showMessage?.("Rule saved", "success");
      load();
    } catch (e: any) {
      setFieldErr(e?.message || "Couldn't save the rule");
    }
  };

  const waiting = (rows || []).filter((r) => r.can_decide);
  const shown = tab === 0 ? waiting : rows || [];

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5 }}>
        <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>General</Typography>
        <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Approvals</Typography>
      </Box>
      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Tabs value={tab} onChange={(_e, v) => setTab(v)} sx={{ mb: 2 }}>
          <Tab label={`Waiting for me (${waiting.length})`} />
          <Tab label="All requests" />
          <Tab label="Rules" />
        </Tabs>
        {tab < 2 && (
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>{["DOCUMENT", "TYPE", "AMOUNT", "ASKED BY", "ASKED ON", "STATUS", ""].map((h) => <TableCell key={h} sx={headCellSx} align={h === "AMOUNT" ? "right" : "left"}>{h}</TableCell>)}</TableRow>
              </TableHead>
              <TableBody>
                {!rows && <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
                {rows && shown.length === 0 && <TableRow><TableCell colSpan={7} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>Nothing here.</TableCell></TableRow>}
                {shown.map((r) => (
                  <TableRow key={r._id} hover>
                    <TableCell sx={cellSx}>{r.record_label || r.record_id}</TableCell>
                    <TableCell sx={cellSx}>{r.module}</TableCell>
                    <TableCell sx={cellSx} align="right">{formatINR(r.amount)}</TableCell>
                    <TableCell sx={cellSx}>{r.requested_by_name || "–"}</TableCell>
                    <TableCell sx={cellSx}>{dayjs(r.createdAt).format("DD-MM-YYYY")}</TableCell>
                    <TableCell sx={cellSx}><Chip size="small" color={COLORS[r.status]} label={r.status} />{r.comment && <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{r.comment}</Typography>}</TableCell>
                    <TableCell sx={cellSx} align="right">{canApprove && r.can_decide && <Button size="small" onClick={() => { setDeciding(r); setFieldErr(""); }} sx={{ textTransform: "none" }}>Review</Button>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        {tab === 2 && (
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>{["DOCUMENT TYPE", "NEEDS APPROVAL", "FROM AMOUNT", "APPROVERS", ""].map((h) => <TableCell key={h} sx={headCellSx}>{h}</TableCell>)}</TableRow>
              </TableHead>
              <TableBody>
                {rules.map((r) => (
                  <TableRow key={r.module} hover>
                    <TableCell sx={cellSx}>{r.module}</TableCell>
                    <TableCell sx={cellSx}>{r.enabled ? "Yes" : "No"}</TableCell>
                    <TableCell sx={cellSx}>{formatINR(r.min_amount)}</TableCell>
                    <TableCell sx={cellSx}>{r.approver_ids?.length ? `${r.approver_ids.length} chosen` : "Owner only"}</TableCell>
                    <TableCell sx={cellSx} align="right">{canRules && <Button size="small" onClick={() => { setEditing({ ...r, approvers: (r.approver_ids || []).join(", ") }); setFieldErr(""); }} sx={{ textTransform: "none" }}>Edit</Button>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Box>
      <Dialog open={!!deciding} onClose={() => setDeciding(null)} fullWidth maxWidth="xs">
        <DialogTitle>{deciding?.record_label || deciding?.record_id} · {formatINR(deciding?.amount)}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
            {deciding?.note && <Typography sx={{ fontSize: "13px" }}>{deciding.note}</Typography>}
            <TextField size="small" multiline minRows={2} label="Comment" value={comment} onChange={(e) => setComment(e.target.value)} helperText="Needed when you reject" />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeciding(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button color="error" onClick={() => decide("rejected")} sx={{ textTransform: "none" }}>Reject</Button>
          <Button variant="contained" onClick={() => decide("approved")} sx={{ textTransform: "none" }}>Approve</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!editing} onClose={() => setEditing(null)} fullWidth maxWidth="xs">
        <DialogTitle>Approval rule · {editing?.module}</DialogTitle>
        <DialogContent>
          {editing && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {fieldErr && <Alert severity="error">{fieldErr}</Alert>}
              <FormControlLabel control={<Switch checked={editing.enabled} onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })} />} label="Needs approval" />
              <TextField size="small" label="From amount (₹)" value={editing.min_amount} onChange={(e) => setEditing({ ...editing, min_amount: e.target.value })} inputProps={{ inputMode: "decimal" }} helperText="Documents below this need no approval" />
              <TextField size="small" label="Approver user ids" value={editing.approvers} onChange={(e) => setEditing({ ...editing, approvers: e.target.value })} helperText="Comma-separated. Leave empty so only the owner approves" />
              <FormControlLabel control={<Switch checked={editing.allow_self_approval} onChange={(e) => setEditing({ ...editing, allow_self_approval: e.target.checked })} />} label="Let people approve their own requests" />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={saveRule} sx={{ textTransform: "none" }}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
