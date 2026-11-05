"use client";

// General Ledger: one account's entries over a period, with the opening
// balance and a running balance after each entry.
import React, { useEffect, useState } from "react";
import { Alert, MenuItem, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import apiService from "../../../services/axiosService";
import ReportShell, { cellSx, formatINR, headCellSx } from "../ReportShell";
import useReport from "../useReport";

export default function GeneralLedgerPage(_props?: any) {
  const [accountId, setAccountId] = useState<string>("");
  const [accounts, setAccounts] = useState<any[]>([]);
  const [from, setFrom] = useState<string>(dayjs().startOf("month").format("YYYY-MM-DD"));
  const [to, setTo] = useState<string>(dayjs().endOf("month").format("YYYY-MM-DD"));
  // With no account chosen the server lists the accounts to pick from.
  const params = () => ({ ...(accountId ? { account_id: accountId } : {}), from, to });
  const { orgId, orgName, report, loading, error, run } = useReport("/api/v1/reports/general-ledger", params, "Couldn't generate the general ledger");

  useEffect(() => {
    if (!orgId) return;
    apiService({ method: "GET", url: "/api/v1/reports/general-ledger", params: { org_id: orgId } })
      .then((res) => setAccounts(res.data?.data?.accounts || []))
      .catch(() => {});
  }, [orgId]);

  const ledger = report?.entries ? report : null;

  return (
    <ReportShell
      title="General Ledger"
      orgName={orgName}
      period={ledger ? `${ledger.account.account_name} · ${dayjs(ledger.from).format("DD-MM-YYYY")} to ${dayjs(ledger.to).format("DD-MM-YYYY")}` : ""}
      maxWidth={1000}
      filters={
        <>
          <TextField select label="Account" size="small" value={accountId} onChange={(e) => setAccountId((e.target as any).value)} sx={{ minWidth: { xs: "100%", md: 220 } }}>
            {accounts.map((a) => (
              <MenuItem key={a.account_id} value={a.account_id}>
                {a.account_code ? `${a.account_code} · ` : ""}
                {a.account_name}
              </MenuItem>
            ))}
          </TextField>
          <TextField label="From" type="date" size="small" value={from} onChange={(e) => setFrom((e.target as any).value)} InputLabelProps={{ shrink: true }} />
          <TextField label="To" type="date" size="small" value={to} onChange={(e) => setTo((e.target as any).value)} InputLabelProps={{ shrink: true }} />
        </>
      }
      onRun={() => run(params())}
      loading={loading}
      error={error}
      hasReport={Boolean(ledger)}
    >
      {!ledger && <Alert severity="info">Choose an account and a period, then run the report.</Alert>}
      {ledger && (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={headCellSx}>DATE</TableCell>
              <TableCell sx={headCellSx}>TYPE</TableCell>
              <TableCell sx={headCellSx}>DETAILS</TableCell>
              <TableCell sx={headCellSx} align="right">DEBIT</TableCell>
              <TableCell sx={headCellSx} align="right">CREDIT</TableCell>
              <TableCell sx={headCellSx} align="right">BALANCE</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableCell colSpan={5} sx={{ ...cellSx, fontWeight: 600 }}>Opening balance</TableCell>
              <TableCell sx={{ ...cellSx, fontWeight: 600 }} align="right">{formatINR(ledger.opening_balance)}</TableCell>
            </TableRow>
            {ledger.entries.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center" as const }}>
                  No entries in this period.
                </TableCell>
              </TableRow>
            )}
            {ledger.entries.map((e, i) => (
              <TableRow key={`${e.journal_id}-${i}`} hover>
                <TableCell sx={cellSx}>{dayjs(e.date).format("DD-MM-YYYY")}</TableCell>
                <TableCell sx={cellSx}>{e.type}</TableCell>
                <TableCell sx={cellSx}>{[e.name, e.reference, e.notes].filter(Boolean).join(" · ") || e.journal_id}</TableCell>
                <TableCell sx={cellSx} align="right">{e.debit ? formatINR(e.debit) : ""}</TableCell>
                <TableCell sx={cellSx} align="right">{e.credit ? formatINR(e.credit) : ""}</TableCell>
                <TableCell sx={cellSx} align="right">{formatINR(e.balance)}</TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={3} sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }}>Totals · closing balance</TableCell>
              <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">{formatINR(ledger.totals.debit)}</TableCell>
              <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">{formatINR(ledger.totals.credit)}</TableCell>
              <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">{formatINR(ledger.closing_balance)}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      )}
      {ledger && (
        <Typography sx={{ fontSize: "12px", color: "#6c718a", mt: 1.5 }}>
          Balances run in the account&apos;s own direction ({ledger.account.normal_side === "debit" ? "increases with debits" : "increases with credits"}).
        </Typography>
      )}
    </ReportShell>
  );
}
