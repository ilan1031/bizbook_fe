"use client";

// Superadmin: every account on the platform, what each organisation holds, and
// a view-only way into any organisation's books. The owners never see this.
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
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import { usePermissions } from "../../../services/PermissionProvider";
import { startViewAs } from "../../../components/ViewAsBanner";
import { formatINR, cellSx, headCellSx } from "../../reports/ReportShell";

export default function AccountsPage(_props?: any) {
  const perms = usePermissions();
  const [tab, setTab] = useState<string>("accounts");
  const [search, setSearch] = useState<string>("");
  const [rows, setRows] = useState<any[] | null>(null);
  const [log, setLog] = useState<any[] | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [error, setError] = useState<string>("");

  const load = useCallback(async () => {
    setError("");
    try {
      if (tab === "accounts") {
        const res = await apiService({ method: "GET", url: "/api/v1/admin/accounts", params: { search: search || undefined } });
        setRows(res.data?.data || []);
      } else {
        const res = await apiService({ method: "GET", url: "/api/v1/admin/access-log" });
        setLog(res.data?.data || []);
      }
    } catch (e: any) {
      setError(e?.message || "Couldn't load");
    }
  }, [tab, search]);
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const open = async (u: any) => {
    try {
      const res = await apiService({ method: "GET", url: `/api/v1/admin/accounts/${u._id}` });
      setDetail(res.data?.data);
    } catch (e: any) {
      setError(e?.message || "Couldn't open the account");
    }
  };

  if (!perms?.isSuperadmin) return <Alert severity="warning" sx={{ m: 3 }}>Only the superadmin can see this page.</Alert>;

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%", p: { xs: 1.5, md: 3 } }}>
      <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Superadmin</Typography>
      <Typography sx={{ fontSize: "20px", fontWeight: 600, mb: 1 }}>All accounts</Typography>
      <Alert severity="info" sx={{ mb: 2 }}>
        Open any organisation in view-only mode to see its books as the owner does. Nothing can be changed, and the owner is not told. Each time you open one, it is logged below, for you only.
      </Alert>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Stack direction="row" spacing={1} sx={{ mb: 2 }} alignItems="center">
        <Chip label="Accounts" color={tab === "accounts" ? "primary" : "default"} onClick={() => setTab("accounts")} />
        <Chip label="Access log" color={tab === "log" ? "primary" : "default"} onClick={() => setTab("log")} />
        {tab === "accounts" && <TextField size="small" placeholder="Search email, company or mobile" value={search} onChange={(e) => setSearch((e.target as any).value)} sx={{ ml: 2, minWidth: 260 }} />}
      </Stack>

      {tab === "accounts" && (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>ACCOUNT</TableCell>
                <TableCell sx={headCellSx}>STATUS</TableCell>
                <TableCell sx={headCellSx} align="right">ORGS</TableCell>
                <TableCell sx={headCellSx} align="right">INVOICES</TableCell>
                <TableCell sx={headCellSx} align="right">BILLS</TableCell>
                <TableCell sx={headCellSx} align="right">CONTACTS</TableCell>
                <TableCell sx={headCellSx}>LAST SIGN-IN</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!rows && <TableRow><TableCell colSpan={7} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {rows && rows.length === 0 && <TableRow><TableCell colSpan={7} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>No accounts.</TableCell></TableRow>}
              {rows?.map((u) => (
                <TableRow key={u._id} hover sx={{ cursor: "pointer" }} onClick={() => open(u)}>
                  <TableCell sx={cellSx}>
                    <Typography sx={{ fontSize: "13px", fontWeight: 600 }}>{u.company_name || u.email}</Typography>
                    <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{u.email}</Typography>
                  </TableCell>
                  <TableCell sx={cellSx}><Chip size="small" color={u.status === "active" ? "success" : "default"} label={u.status} /></TableCell>
                  <TableCell sx={cellSx} align="right">{u.organisations}</TableCell>
                  <TableCell sx={cellSx} align="right">{u.invoices}</TableCell>
                  <TableCell sx={cellSx} align="right">{u.bills}</TableCell>
                  <TableCell sx={cellSx} align="right">{u.contacts}</TableCell>
                  <TableCell sx={cellSx}>{u.last_login_at ? dayjs(u.last_login_at).format("DD-MM-YYYY HH:mm") : "Never"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {tab === "log" && (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>WHEN</TableCell>
                <TableCell sx={headCellSx}>ORGANISATION</TableCell>
                <TableCell sx={headCellSx}>OWNER</TableCell>
                <TableCell sx={headCellSx} align="right">REQUESTS</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!log && <TableRow><TableCell colSpan={4} align="center"><CircularProgress size={22} /></TableCell></TableRow>}
              {log && log.length === 0 && <TableRow><TableCell colSpan={4} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>Nothing opened yet.</TableCell></TableRow>}
              {log?.map((l) => (
                <TableRow key={l._id}>
                  <TableCell sx={cellSx}>{dayjs(l.last_at).format("DD-MM-YYYY HH:mm")}</TableCell>
                  <TableCell sx={cellSx}>{l.org_name} <Typography component="span" sx={{ fontSize: "12px", color: "#6c718a" }}>#{l.organization_id}</Typography></TableCell>
                  <TableCell sx={cellSx}>{l.owner_email}</TableCell>
                  <TableCell sx={cellSx} align="right">{l.count}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} fullWidth maxWidth="md">
        <DialogTitle>{detail?.user?.company_name || detail?.user?.email}</DialogTitle>
        <DialogContent dividers>
          {detail && (
            <>
              <Typography sx={{ fontSize: "13px", color: "#6c718a", mb: 1.5 }}>
                {detail.user.email} · {detail.user.mobile} · {detail.user.status} · joined {dayjs(detail.user.createdAt).format("DD-MM-YYYY")}
              </Typography>
              {detail.organisations.length === 0 && <Typography sx={{ color: "#9a9db0" }}>No organisation yet.</Typography>}
              {detail.organisations.map((o: any) => (
                <Paper key={o.organization_id} variant="outlined" sx={{ p: 2, mb: 1.5 }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
                    <Box>
                      <Typography sx={{ fontWeight: 600 }}>{o.org_name}</Typography>
                      <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>#{o.organization_id}{o.gst_in ? ` · GSTIN ${o.gst_in}` : ""}{o.state ? ` · ${o.state}` : ""}</Typography>
                    </Box>
                    <Button
                      variant="contained"
                      size="small"
                      sx={{ textTransform: "none", fontWeight: 600 }}
                      onClick={() => {
                        startViewAs(o.organization_id, `${o.org_name} (${detail.user.email})`);
                        window.location.href = "/home";
                      }}
                    >
                      Open view-only
                    </Button>
                  </Box>
                  <Stack direction="row" spacing={3} sx={{ mt: 1.5, flexWrap: "wrap", rowGap: 1 }}>
                    {Object.entries(o.counts).map(([k, v]: any) => (
                      <Box key={k}><Typography sx={{ fontSize: "11px", color: "#6c718a", textTransform: "uppercase" }}>{k}</Typography><Typography sx={{ fontWeight: 600 }}>{v}</Typography></Box>
                    ))}
                  </Stack>
                  <Stack direction="row" spacing={3} sx={{ mt: 1.5, flexWrap: "wrap", rowGap: 1 }}>
                    <Box><Typography sx={{ fontSize: "11px", color: "#6c718a" }}>INVOICED</Typography><Typography sx={{ fontWeight: 600 }}>{formatINR(o.totals.invoiced)}</Typography></Box>
                    <Box><Typography sx={{ fontSize: "11px", color: "#6c718a" }}>OWED TO THEM</Typography><Typography sx={{ fontWeight: 600 }}>{formatINR(o.totals.receivables)}</Typography></Box>
                    <Box><Typography sx={{ fontSize: "11px", color: "#6c718a" }}>BILLED TO THEM</Typography><Typography sx={{ fontWeight: 600 }}>{formatINR(o.totals.billed)}</Typography></Box>
                    <Box><Typography sx={{ fontSize: "11px", color: "#6c718a" }}>THEY OWE</Typography><Typography sx={{ fontWeight: 600 }}>{formatINR(o.totals.payables)}</Typography></Box>
                  </Stack>
                </Paper>
              ))}
            </>
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setDetail(null)} sx={{ textTransform: "none" }}>Close</Button></DialogActions>
      </Dialog>
    </Box>
  );
}
