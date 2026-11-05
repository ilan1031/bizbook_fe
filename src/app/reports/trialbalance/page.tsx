"use client";

// Trial Balance: every account's balance on a date, debits against credits.
// Add a start date to see the period's movement as well as the balance.
import React, { useState } from "react";
import { Alert, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import ReportShell, { cellSx, formatINR, headCellSx } from "../ReportShell";
import useReport from "../useReport";

export default function TrialBalancePage(_props?: any) {
  const [asOf, setAsOf] = useState<string>(dayjs().format("YYYY-MM-DD"));
  const [from, setFrom] = useState<string>("");
  const params = () => ({ as_of: asOf, ...(from ? { from } : {}) });
  const { orgName, report, loading, error, run } = useReport("/api/v1/reports/trial-balance", params, "Couldn't generate the trial balance");
  const withPeriod = Boolean(report?.from);

  // Group rows by account type, in the order the server sorted them.
  const groups: Record<string, any[]> = {};
  (report?.accounts || []).forEach((a: any) => {
    (groups[a.account_type_formatted] = groups[a.account_type_formatted] || []).push(a);
  });

  return (
    <ReportShell
      title="Trial Balance"
      orgName={orgName}
      period={report ? `${report.from ? `${dayjs(report.from).format("DD-MM-YYYY")} to ` : "As of "}${dayjs(report.as_of).format("DD-MM-YYYY")}` : ""}
      filters={
        <>
          <TextField label="From (optional)" type="date" size="small" value={from} onChange={(e) => setFrom((e.target as any).value)} InputLabelProps={{ shrink: true }} />
          <TextField label="As of" type="date" size="small" value={asOf} onChange={(e) => setAsOf((e.target as any).value)} InputLabelProps={{ shrink: true }} />
        </>
      }
      onRun={() => run(params())}
      loading={loading}
      error={error}
      hasReport={Boolean(report)}
    >
      {report && (
        <>
          {!report.checks.is_balanced && (
            <Alert severity="error" sx={{ mb: 2 }}>
              The books don&apos;t balance: debits and credits differ by {formatINR(report.totals.difference)}. Check the journals for this period.
            </Alert>
          )}
          {report.accounts.length === 0 ? (
            <Typography sx={{ color: "#9a9db0", textAlign: "center" as const, py: 4 }}>No entries up to this date.</Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={headCellSx}>ACCOUNT</TableCell>
                  {withPeriod && <TableCell sx={headCellSx} align="right">OPENING</TableCell>}
                  {withPeriod && <TableCell sx={headCellSx} align="right">PERIOD DEBIT</TableCell>}
                  {withPeriod && <TableCell sx={headCellSx} align="right">PERIOD CREDIT</TableCell>}
                  <TableCell sx={headCellSx} align="right">DEBIT</TableCell>
                  <TableCell sx={headCellSx} align="right">CREDIT</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {Object.entries(groups).map(([type, rows]) => (
                  <React.Fragment key={type}>
                    <TableRow>
                      <TableCell colSpan={withPeriod ? 6 : 3} sx={{ ...cellSx, fontWeight: 700, bgcolor: "#f6f6fa" }}>
                        {type}
                      </TableCell>
                    </TableRow>
                    {rows.map((a) => (
                      <TableRow key={a.account_id} hover>
                        <TableCell sx={{ ...cellSx, pl: 3 }}>{a.account_name}</TableCell>
                        {withPeriod && <TableCell sx={cellSx} align="right">{formatINR(a.opening)}</TableCell>}
                        {withPeriod && <TableCell sx={cellSx} align="right">{formatINR(a.period_debit)}</TableCell>}
                        {withPeriod && <TableCell sx={cellSx} align="right">{formatINR(a.period_credit)}</TableCell>}
                        <TableCell sx={cellSx} align="right">{a.debit ? formatINR(a.debit) : ""}</TableCell>
                        <TableCell sx={cellSx} align="right">{a.credit ? formatINR(a.credit) : ""}</TableCell>
                      </TableRow>
                    ))}
                  </React.Fragment>
                ))}
                <TableRow>
                  <TableCell sx={{ fontSize: "14px", fontWeight: 700, borderTop: "2px solid #4C526C" }} colSpan={withPeriod ? 4 : 1}>
                    Total
                  </TableCell>
                  <TableCell sx={{ fontSize: "14px", fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">
                    {formatINR(report.totals.debit)}
                  </TableCell>
                  <TableCell sx={{ fontSize: "14px", fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">
                    {formatINR(report.totals.credit)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}
          {report.checks.is_balanced && report.accounts.length > 0 && (
            <Typography sx={{ fontSize: "12px", color: "primary.main", mt: 2, textAlign: "right" as const }}>
              ✓ Debits equal credits ({report.checks.journal_count} journal{report.checks.journal_count === 1 ? "" : "s"} included)
            </Typography>
          )}
        </>
      )}
    </ReportShell>
  );
}
