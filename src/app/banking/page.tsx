"use client";

// Banking: bring in a bank or cash statement, match each line to an entry in
// your books, and check the account reconciles.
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
  MenuItem,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import dayjs from "dayjs";
import apiService from "../../services/axiosService";
import { useSnackbar } from "../../components/SnackbarProvider";
import { usePermissions } from "../../services/PermissionProvider";
import { formatINR, cellSx, headCellSx } from "../reports/ReportShell";
import { statementFromCsv, StatementRow } from "./csv";

const orgOf = () => (typeof window !== "undefined" ? localStorage.getItem("organization_id") : null);
const STATUS_COLOR: Record<string, "default" | "success" | "warning"> = { matched: "success", unmatched: "warning", ignored: "default" };

export default function BankingPage(_props?: any) {
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  const canCreate = perms?.can("banking", "create");
  const canEdit = perms?.can("banking", "edit");
  const canDelete = perms?.can("banking", "delete");

  const [orgId, setOrgId] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [accountId, setAccountId] = useState<string>("");
  const [tab, setTab] = useState<number>(0);
  const [status, setStatus] = useState<string>("");
  const [txs, setTxs] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  // Import dialog
  const [importOpen, setImportOpen] = useState<boolean>(false);
  const [rows, setRows] = useState<StatementRow[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [importError, setImportError] = useState<string>("");
  const [importing, setImporting] = useState<boolean>(false);

  // Matching dialog
  const [matching, setMatching] = useState<any>(null);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [suggesting, setSuggesting] = useState<boolean>(false);

  // Reconcile
  const [asOf, setAsOf] = useState<string>(dayjs().format("YYYY-MM-DD"));
  const [opening, setOpening] = useState<string>("");
  const [recon, setRecon] = useState<any>(null);

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(orgOf());
  }, []);

  const loadAccounts = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/banking/accounts", params: { org_id: orgId } });
      const list = res.data?.data?.accounts || [];
      setAccounts(list);
      setAccountId((cur) => cur || list[0]?.account_id || "");
    } catch (e: any) {
      setError(e?.message || "Couldn't load your bank accounts");
    }
  }, [orgId]);

  const loadTxs = useCallback(async () => {
    if (!orgId || !accountId) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/banking/transactions", params: { org_id: orgId, account_id: accountId, ...(status ? { status } : {}), limit: 200 } });
      setTxs(res.data?.data?.transactions || []);
    } catch (e: any) {
      setError(e?.message || "Couldn't load the statement lines");
    } finally {
      setLoading(false);
    }
  }, [orgId, accountId, status]);

  const loadRecon = useCallback(async () => {
    if (!orgId || !accountId) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/banking/reconciliation", params: { org_id: orgId, account_id: accountId, as_of: asOf, statement_opening: opening } });
      setRecon(res.data?.data || null);
    } catch (e: any) {
      setRecon(null);
      setError(e?.message || "Couldn't reconcile");
    } finally {
      setLoading(false);
    }
  }, [orgId, accountId, asOf, opening]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);
  useEffect(() => {
    loadTxs();
  }, [loadTxs]);

  const act = async (id: string, body: any, done: string) => {
    try {
      await apiService({ method: "PATCH", url: `/api/v1/banking/transactions/${id}`, data: { org_id: orgId, ...body } });
      showMessage?.(done, "success");
      await Promise.all([loadTxs(), loadAccounts()]);
      return true;
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't do that", "error");
      return false;
    }
  };
  const remove = async (id: string) => {
    try {
      await apiService({ method: "DELETE", url: `/api/v1/banking/transactions/${id}`, params: { org_id: orgId } });
      showMessage?.("Deleted", "success");
      await Promise.all([loadTxs(), loadAccounts()]);
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't delete", "error");
    }
  };

  const openMatch = async (tx: any) => {
    setMatching(tx);
    setSuggestions([]);
    setSuggesting(true);
    try {
      const res = await apiService({ method: "GET", url: `/api/v1/banking/transactions/${tx._id}/suggestions`, params: { org_id: orgId } });
      setSuggestions(res.data?.data?.suggestions || []);
    } catch (e: any) {
      showMessage?.(e?.message || "Couldn't look for matches", "error");
    } finally {
      setSuggesting(false);
    }
  };

  const onFile = async (file: File | undefined) => {
    setImportError("");
    setRows([]);
    if (!file) return;
    setFileName(file.name);
    const parsed = statementFromCsv(await file.text());
    if ("error" in parsed) setImportError(parsed.error);
    else setRows(parsed.rows);
  };

  const doImport = async () => {
    setImporting(true);
    try {
      const res = await apiService({ method: "POST", url: "/api/v1/banking/transactions/import", data: { org_id: orgId, account_id: accountId, rows } });
      const d = res.data?.data;
      showMessage?.(`${d.imported} imported${d.duplicates ? `, ${d.duplicates} already there` : ""}${d.errors?.length ? `, ${d.errors.length} skipped` : ""}`, d.errors?.length ? "warning" : "success");
      setImportOpen(false);
      setRows([]);
      setFileName("");
      await Promise.all([loadTxs(), loadAccounts()]);
    } catch (e: any) {
      setImportError(e?.message || "Couldn't import");
    } finally {
      setImporting(false);
    }
  };

  const account = accounts.find((a) => a.account_id === accountId);

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%" }}>
      <Box sx={{ bgcolor: "white", borderBottom: "1px solid #e0e0e0", px: { xs: 1.5, md: 3 }, py: 1.5, display: "flex", flexDirection: { xs: "column", md: "row" }, gap: 1.5, justifyContent: "space-between", alignItems: { md: "center" } }}>
        <Box>
          <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Banking</Typography>
          <Typography sx={{ fontSize: "18px", fontWeight: 600 }}>Bank statements &amp; reconciliation</Typography>
        </Box>
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
          <TextField select size="small" label="Account" value={accountId} onChange={(e) => setAccountId((e.target as any).value)} sx={{ minWidth: { xs: "100%", md: 240 } }}>
            {accounts.map((a) => (
              <MenuItem key={a.account_id} value={a.account_id}>
                {a.account_name}
              </MenuItem>
            ))}
          </TextField>
          {canCreate && (
            <Button variant="contained" startIcon={<UploadFileOutlinedIcon />} disabled={!accountId} onClick={() => setImportOpen(true)} sx={{ textTransform: "none", fontWeight: 600 }}>
              Import statement
            </Button>
          )}
        </Stack>
      </Box>

      <Box sx={{ p: { xs: 1.5, md: 3 } }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {accounts.length === 0 && !error && (
          <Alert severity="info">No bank or cash account found. Add one in your Chart of Accounts (type Bank or Cash), then come back.</Alert>
        )}
        {account && (
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
            <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
              <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>BALANCE IN YOUR BOOKS</Typography>
              <Typography sx={{ fontSize: "22px", fontWeight: 600 }}>{formatINR(account.book_balance)}</Typography>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
              <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>STATEMENT LINES</Typography>
              <Typography sx={{ fontSize: "22px", fontWeight: 600 }}>{account.statement_lines}</Typography>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
              <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>STILL TO MATCH</Typography>
              <Typography sx={{ fontSize: "22px", fontWeight: 600, color: account.unmatched ? "warning.main" : "success.main" }}>{account.unmatched}</Typography>
            </Paper>
          </Stack>
        )}

        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
          <Tab label="Statement lines" sx={{ textTransform: "none" }} />
          <Tab label="Reconcile" sx={{ textTransform: "none" }} onClick={loadRecon} />
        </Tabs>

        {tab === 0 && (
          <>
            <TextField select size="small" label="Show" value={status} onChange={(e) => setStatus((e.target as any).value)} sx={{ minWidth: 160, mb: 2 }}>
              <MenuItem value="">All lines</MenuItem>
              <MenuItem value="unmatched">To match</MenuItem>
              <MenuItem value="matched">Matched</MenuItem>
              <MenuItem value="ignored">Ignored</MenuItem>
            </TextField>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={headCellSx}>DATE</TableCell>
                    <TableCell sx={headCellSx}>DESCRIPTION</TableCell>
                    <TableCell sx={headCellSx} align="right">AMOUNT</TableCell>
                    <TableCell sx={headCellSx}>STATUS</TableCell>
                    <TableCell sx={headCellSx} align="right">ACTIONS</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading && (
                    <TableRow>
                      <TableCell colSpan={5} align="center"><CircularProgress size={22} /></TableCell>
                    </TableRow>
                  )}
                  {!loading && txs.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center", py: 4 }}>
                        No statement lines yet. Import a CSV from your bank.
                      </TableCell>
                    </TableRow>
                  )}
                  {!loading &&
                    txs.map((t) => (
                      <TableRow key={t._id} hover>
                        <TableCell sx={cellSx}>{dayjs(t.date).format("DD-MM-YYYY")}</TableCell>
                        <TableCell sx={cellSx}>
                          {t.description || "—"}
                          {t.reference && <Typography component="span" sx={{ fontSize: "12px", color: "#6c718a" }}> · {t.reference}</Typography>}
                        </TableCell>
                        <TableCell sx={{ ...cellSx, color: t.amount < 0 ? "error.main" : "inherit" }} align="right">{formatINR(t.amount)}</TableCell>
                        <TableCell sx={cellSx}>
                          <Chip size="small" label={t.status === "unmatched" ? "To match" : t.status === "matched" ? `Matched ${t.matched_journal_id}` : "Ignored"} color={STATUS_COLOR[t.status]} variant="outlined" />
                        </TableCell>
                        <TableCell sx={cellSx} align="right">
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
                            {canEdit && t.status === "unmatched" && <Button size="small" onClick={() => openMatch(t)} sx={{ textTransform: "none" }}>Match</Button>}
                            {canEdit && t.status === "unmatched" && <Button size="small" color="inherit" onClick={() => act(t._id, { action: "ignore" }, "Ignored")} sx={{ textTransform: "none" }}>Ignore</Button>}
                            {canEdit && t.status === "ignored" && <Button size="small" onClick={() => act(t._id, { action: "unignore" }, "Restored")} sx={{ textTransform: "none" }}>Restore</Button>}
                            {canEdit && t.status === "matched" && <Button size="small" color="warning" onClick={() => act(t._id, { action: "unmatch" }, "Unmatched")} sx={{ textTransform: "none" }}>Unmatch</Button>}
                            {canDelete && t.status !== "matched" && <Button size="small" color="error" onClick={() => remove(t._id)} sx={{ textTransform: "none" }}>Delete</Button>}
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}

        {tab === 1 && (
          <Box>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 2 }}>
              <TextField label="As of" type="date" size="small" value={asOf} onChange={(e) => setAsOf((e.target as any).value)} InputLabelProps={{ shrink: true }} />
              <TextField label="Statement opening balance" size="small" value={opening} onChange={(e) => setOpening((e.target as any).value)} placeholder="0.00" helperText="Balance on the statement before its first line" />
              <Button variant="contained" onClick={loadRecon} disabled={!accountId || loading} sx={{ textTransform: "none", fontWeight: 600, alignSelf: "flex-start" }}>Run</Button>
            </Stack>
            {recon && (
              <>
                <Alert severity={recon.is_reconciled ? "success" : "warning"} sx={{ mb: 2 }}>
                  {recon.is_reconciled
                    ? "Reconciled: your books and the statement agree."
                    : recon.difference !== 0
                    ? `Not reconciled: there is a difference of ${formatINR(recon.difference)}. Check the statement's opening balance and the lines below.`
                    : `${recon.unmatched_statement.count} statement line(s) still need an entry in your books, or can be ignored.`}
                </Alert>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
                  {[["BOOK BALANCE", recon.book_balance], ["STATEMENT BALANCE", recon.statement_balance], ["DIFFERENCE", recon.difference]].map(([label, value]) => (
                    <Paper key={label as string} variant="outlined" sx={{ p: 2, flex: 1 }}>
                      <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{label}</Typography>
                      <Typography sx={{ fontSize: "20px", fontWeight: 600 }}>{formatINR(value)}</Typography>
                    </Paper>
                  ))}
                </Stack>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>On the statement, not matched ({recon.unmatched_statement.count})</Typography>
                <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
                  <Table size="small">
                    <TableBody>
                      {recon.unmatched_statement.items.length === 0 && (
                        <TableRow><TableCell sx={{ ...cellSx, color: "#9a9db0" }}>Nothing</TableCell></TableRow>
                      )}
                      {recon.unmatched_statement.items.map((i) => (
                        <TableRow key={i._id}>
                          <TableCell sx={cellSx}>{dayjs(i.date).format("DD-MM-YYYY")}</TableCell>
                          <TableCell sx={cellSx}>{i.description}</TableCell>
                          <TableCell sx={cellSx} align="right">{formatINR(i.amount)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>In your books, not on the statement yet ({recon.uncleared_book.count})</Typography>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableBody>
                      {recon.uncleared_book.items.length === 0 && (
                        <TableRow><TableCell sx={{ ...cellSx, color: "#9a9db0" }}>Nothing</TableCell></TableRow>
                      )}
                      {recon.uncleared_book.items.map((i) => (
                        <TableRow key={i.journal_id}>
                          <TableCell sx={cellSx}>{dayjs(i.date).format("DD-MM-YYYY")}</TableCell>
                          <TableCell sx={cellSx}>{[i.type, i.name].filter(Boolean).join(" · ")}</TableCell>
                          <TableCell sx={cellSx} align="right">{formatINR(i.amount)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </>
            )}
          </Box>
        )}
      </Box>

      {/* Import */}
      <Dialog open={importOpen} onClose={() => setImportOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Import a statement into {account?.account_name}</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: "13px", color: "#6c718a", mb: 2 }}>
            Choose the CSV your bank gives you. It needs a header row with a Date column and either Amount (money out is negative) or Debit and Credit columns. Description and Reference are optional. Importing the same file twice adds nothing.
          </Typography>
          <Button variant="outlined" component="label" sx={{ textTransform: "none" }}>
            {fileName || "Choose CSV file"}
            <input type="file" accept=".csv,text/csv" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          </Button>
          {importError && <Alert severity="error" sx={{ mt: 2 }}>{importError}</Alert>}
          {rows.length > 0 && (
            <>
              <Typography sx={{ fontSize: "13px", mt: 2, mb: 1 }}>{rows.length} lines found. First few:</Typography>
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableBody>
                    {rows.slice(0, 5).map((r, i) => (
                      <TableRow key={i}>
                        <TableCell sx={cellSx}>{r.date}</TableCell>
                        <TableCell sx={cellSx}>{r.description}</TableCell>
                        <TableCell sx={cellSx} align="right">{r.amount ?? `${r.debit || ""} ${r.credit || ""}`}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setImportOpen(false)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={doImport} disabled={importing || rows.length === 0} sx={{ textTransform: "none", fontWeight: 600 }}>
            {importing ? "Importing…" : `Import ${rows.length || ""} lines`}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Match */}
      <Dialog open={Boolean(matching)} onClose={() => setMatching(null)} fullWidth maxWidth="sm">
        <DialogTitle>Match this line to an entry</DialogTitle>
        <DialogContent>
          {matching && (
            <Typography sx={{ fontSize: "14px", mb: 2 }}>
              {dayjs(matching.date).format("DD-MM-YYYY")} · {matching.description || "—"} · <b>{formatINR(matching.amount)}</b>
            </Typography>
          )}
          {suggesting && <CircularProgress size={22} />}
          {!suggesting && suggestions.length === 0 && (
            <Alert severity="info">No entry in your books has this amount and direction nearby. Record it first (an invoice payment, an expense or a journal), then match it.</Alert>
          )}
          {suggestions.map((s) => (
            <Paper key={s.journal_id} variant="outlined" sx={{ p: 1.5, mb: 1, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1 }}>
              <Box>
                <Typography sx={{ fontSize: "13px", fontWeight: 600 }}>{s.type} · {formatINR(s.amount)}</Typography>
                <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>
                  {dayjs(s.date).format("DD-MM-YYYY")} · {[s.name, s.reference, s.notes].filter(Boolean).join(" · ") || s.journal_id}
                </Typography>
              </Box>
              <Button
                size="small"
                variant="contained"
                onClick={async () => {
                  if (await act(matching._id, { action: "match", journal_id: s.journal_id }, "Matched")) setMatching(null);
                }}
                sx={{ textTransform: "none" }}
              >
                Match
              </Button>
            </Paper>
          ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMatching(null)} sx={{ textTransform: "none" }}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
