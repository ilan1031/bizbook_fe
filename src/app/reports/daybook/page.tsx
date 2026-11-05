"use client";

// Day Book: every posted entry, day by day, with the accounts it touched.
import React, { useState } from "react";
import { Alert, Box, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import ReportShell, { cellSx, formatINR, headCellSx } from "../ReportShell";
import useReport from "../useReport";

export default function DayBookPage(_props?: any) {
  const [from, setFrom] = useState<string>(dayjs().startOf("month").format("YYYY-MM-DD"));
  const [to, setTo] = useState<string>(dayjs().endOf("month").format("YYYY-MM-DD"));
  const params = () => ({ from, to });
  const { orgName, report, loading, error, run } = useReport("/api/v1/reports/day-book", params, "Couldn't generate the day book");

  return (
    <ReportShell
      title="Day Book"
      orgName={orgName}
      period={report ? `${dayjs(report.from).format("DD-MM-YYYY")} to ${dayjs(report.to).format("DD-MM-YYYY")}` : ""}
      maxWidth={1000}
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
      {report && report.truncated && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Showing the first {report.limit} entries. Choose a shorter period to see the rest.
        </Alert>
      )}
      {report && report.days.length === 0 && (
        <Typography sx={{ color: "#9a9db0", textAlign: "center" as const, py: 4 }}>No entries in this period.</Typography>
      )}
      {report &&
        report.days.map((day) => (
          <Box key={day.date} sx={{ mb: 3 }}>
            <Typography sx={{ fontWeight: 700, fontSize: "14px", bgcolor: "#f6f6fa", px: 1.5, py: 0.75 }}>
              {dayjs(day.date).format("dddd, DD-MM-YYYY")}
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={headCellSx}>ENTRY</TableCell>
                  <TableCell sx={headCellSx}>ACCOUNT</TableCell>
                  <TableCell sx={headCellSx} align="right">DEBIT</TableCell>
                  <TableCell sx={headCellSx} align="right">CREDIT</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {day.entries.map((entry) =>
                  entry.lines.map((l, i) => (
                    <TableRow key={`${entry.journal_id}-${i}`}>
                      <TableCell sx={{ ...cellSx, verticalAlign: "top" as const }}>
                        {i === 0 && (
                          <>
                            <Typography sx={{ fontSize: "13px", fontWeight: 600 }}>{entry.type}</Typography>
                            <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>{[entry.name, entry.reference, entry.notes].filter(Boolean).join(" · ") || entry.journal_id}</Typography>
                          </>
                        )}
                      </TableCell>
                      <TableCell sx={{ ...cellSx, pl: l.credit ? 4 : 2 }}>{l.account_name}</TableCell>
                      <TableCell sx={cellSx} align="right">{l.debit ? formatINR(l.debit) : ""}</TableCell>
                      <TableCell sx={cellSx} align="right">{l.credit ? formatINR(l.credit) : ""}</TableCell>
                    </TableRow>
                  ))
                )}
                <TableRow>
                  <TableCell colSpan={2} sx={{ ...cellSx, fontWeight: 600 }}>Day total</TableCell>
                  <TableCell sx={{ ...cellSx, fontWeight: 600 }} align="right">{formatINR(day.debit)}</TableCell>
                  <TableCell sx={{ ...cellSx, fontWeight: 600 }} align="right">{formatINR(day.debit)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Box>
        ))}
      {report && report.days.length > 0 && (
        <Typography sx={{ fontSize: "12px", color: "#6c718a", textAlign: "right" as const }}>
          {report.totals.entries} entr{report.totals.entries === 1 ? "y" : "ies"} · {formatINR(report.totals.amount)} in total
        </Typography>
      )}
    </ReportShell>
  );
}
