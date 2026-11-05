"use client";

// Cash Flow: how the cash and bank balance moved over a period, and what the
// money was for (day-to-day business, assets, or funding).
import React, { useState } from "react";
import { Alert, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import ReportShell, { cellSx, formatINR, headCellSx } from "../ReportShell";
import useReport from "../useReport";

export default function CashFlowPage(_props?: any) {
  const [from, setFrom] = useState<string>(dayjs().startOf("year").format("YYYY-MM-DD"));
  const [to, setTo] = useState<string>(dayjs().format("YYYY-MM-DD"));
  const params = () => ({ from, to });
  const { orgName, report, loading, error, run } = useReport("/api/v1/reports/cash-flow", params, "Couldn't generate the cash flow");

  return (
    <ReportShell
      title="Cash Flow"
      orgName={orgName}
      period={report ? `${dayjs(report.from).format("DD-MM-YYYY")} to ${dayjs(report.to).format("DD-MM-YYYY")}` : ""}
      maxWidth={820}
      filters={
        <>
          <TextField label="From" type="date" size="small" value={from} onChange={(e) => setFrom((e.target as any).value)} InputLabelProps={{ shrink: true }} />
          <TextField label="To" type="date" size="small" value={to} onChange={(e) => setTo((e.target as any).value)} InputLabelProps={{ shrink: true }} />
        </>
      }
      onRun={() => run(params())}
      loading={loading}
      error={error}
      hasReport={Boolean(report)}
    >
      {report && (
        <>
          {!report.checks.is_explained && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              {formatINR(report.checks.unexplained)} of the movement couldn&apos;t be traced to another account (an unbalanced journal, perhaps).
            </Alert>
          )}
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>ACTIVITY</TableCell>
                <TableCell sx={headCellSx} align="right">AMOUNT</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell sx={{ ...cellSx, fontWeight: 700 }}>Cash at the start</TableCell>
                <TableCell sx={{ ...cellSx, fontWeight: 700 }} align="right">{formatINR(report.opening_balance)}</TableCell>
              </TableRow>
              {report.sections.map((sec) => (
                <React.Fragment key={sec.key}>
                  <TableRow>
                    <TableCell colSpan={2} sx={{ ...cellSx, fontWeight: 700, bgcolor: "#f6f6fa" }}>{sec.title}</TableCell>
                  </TableRow>
                  {sec.items.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={2} sx={{ ...cellSx, pl: 4, color: "#9a9db0" }}>No movement</TableCell>
                    </TableRow>
                  )}
                  {sec.items.map((item) => (
                    <TableRow key={item.account_id} hover>
                      <TableCell sx={{ ...cellSx, pl: 4 }}>{item.account_name}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(item.amount)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell sx={{ ...cellSx, fontWeight: 600 }}>Net cash from {sec.title.toLowerCase()}</TableCell>
                    <TableCell sx={{ ...cellSx, fontWeight: 600 }} align="right">{formatINR(sec.total)}</TableCell>
                  </TableRow>
                </React.Fragment>
              ))}
              <TableRow>
                <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }}>Net change in cash</TableCell>
                <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">{formatINR(report.net_change)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell sx={{ fontSize: "14px", fontWeight: 700 }}>Cash at the end</TableCell>
                <TableCell sx={{ fontSize: "14px", fontWeight: 700 }} align="right">{formatINR(report.closing_balance)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>

          {report.cash_accounts.length > 0 && (
            <>
              <Typography sx={{ fontWeight: 600, fontSize: "14px", mt: 3, mb: 1 }}>Cash and bank accounts</Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={headCellSx}>ACCOUNT</TableCell>
                    <TableCell sx={headCellSx} align="right">START</TableCell>
                    <TableCell sx={headCellSx} align="right">CHANGE</TableCell>
                    <TableCell sx={headCellSx} align="right">END</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {report.cash_accounts.map((a) => (
                    <TableRow key={a.account_id}>
                      <TableCell sx={cellSx}>{a.account_name}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(a.opening)}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(a.change)}</TableCell>
                      <TableCell sx={cellSx} align="right">{formatINR(a.closing)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </>
      )}
    </ReportShell>
  );
}
