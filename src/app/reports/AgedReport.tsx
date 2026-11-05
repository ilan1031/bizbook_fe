"use client";

// Aged receivables / payables: what is still owed, by how long it is overdue,
// per customer or vendor. Click a row to see the documents behind it.
import React, { useState } from "react";
import { Box, Collapse, IconButton, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import dayjs from "dayjs";
import ReportShell, { cellSx, formatINR, headCellSx } from "./ReportShell";
import useReport from "./useReport";

export default function AgedReport({ kind }: { kind: "receivables" | "payables" }) {
  const isReceivables = kind === "receivables";
  const title = isReceivables ? "Aged Receivables" : "Aged Payables";
  const partyLabel = isReceivables ? "CUSTOMER" : "VENDOR";
  const [asOf, setAsOf] = useState<string>(dayjs().format("YYYY-MM-DD"));
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const params = () => ({ as_of: asOf });
  const { orgName, report, loading, error, run } = useReport(`/api/v1/reports/aged-${kind}`, params, `Couldn't generate ${title.toLowerCase()}`);
  const buckets: { key: string; label: string }[] = report?.buckets || [];

  return (
    <ReportShell
      title={title}
      orgName={orgName}
      period={report ? `As of ${dayjs(report.as_of).format("DD-MM-YYYY")}` : ""}
      maxWidth={1100}
      filters={<TextField label="As of" type="date" size="small" value={asOf} onChange={(e) => setAsOf((e.target as any).value)} InputLabelProps={{ shrink: true }} />}
      onRun={() => run(params())}
      loading={loading}
      error={error}
      hasReport={Boolean(report)}
    >
      {report && report.parties.length === 0 && (
        <Typography sx={{ color: "#9a9db0", textAlign: "center" as const, py: 4 }}>
          Nothing is outstanding on this date.
        </Typography>
      )}
      {report && report.parties.length > 0 && (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ ...headCellSx, width: 40 }} />
              <TableCell sx={headCellSx}>{partyLabel}</TableCell>
              {buckets.map((b) => (
                <TableCell key={b.key} sx={headCellSx} align="right">{b.label.toUpperCase()}</TableCell>
              ))}
              <TableCell sx={headCellSx} align="right">TOTAL</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {report.parties.map((p) => {
              const id = p.party_id || p.party_name;
              return (
                <React.Fragment key={id}>
                  <TableRow hover onClick={() => setOpen((o) => ({ ...o, [id]: !o[id] }))} sx={{ cursor: "pointer" as const }}>
                    <TableCell sx={cellSx}>
                      <IconButton size="small" aria-label={open[id] ? "Hide documents" : "Show documents"}>
                        {open[id] ? <KeyboardArrowUpIcon fontSize="small" /> : <KeyboardArrowDownIcon fontSize="small" />}
                      </IconButton>
                    </TableCell>
                    <TableCell sx={{ ...cellSx, fontWeight: 600 }}>{p.party_name}</TableCell>
                    {buckets.map((b) => (
                      <TableCell key={b.key} sx={cellSx} align="right">{p[b.key] ? formatINR(p[b.key]) : "–"}</TableCell>
                    ))}
                    <TableCell sx={{ ...cellSx, fontWeight: 600 }} align="right">{formatINR(p.total)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={buckets.length + 3} sx={{ p: 0, border: 0 }}>
                      <Collapse in={Boolean(open[id])} unmountOnExit>
                        <Box sx={{ pl: 6, py: 1, bgcolor: "#fafafd" }}>
                          <Table size="small">
                            <TableBody>
                              {p.documents.map((d, i) => (
                                <TableRow key={`${d.number}-${i}`}>
                                  <TableCell sx={cellSx}>{d.number}</TableCell>
                                  <TableCell sx={cellSx}>Due {dayjs(d.due_date).format("DD-MM-YYYY")}</TableCell>
                                  <TableCell sx={cellSx}>{d.days_past_due > 0 ? `${d.days_past_due} days overdue` : "Not yet due"}</TableCell>
                                  <TableCell sx={cellSx} align="right">{formatINR(d.balance)}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </Box>
                      </Collapse>
                    </TableCell>
                  </TableRow>
                </React.Fragment>
              );
            })}
            <TableRow>
              <TableCell colSpan={2} sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }}>Total</TableCell>
              {buckets.map((b) => (
                <TableCell key={b.key} sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">{formatINR(report.totals[b.key])}</TableCell>
              ))}
              <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">{formatINR(report.totals.total)}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      )}
    </ReportShell>
  );
}
