"use client";

// GST Summary: tax collected on sales against tax paid on purchases, with the
// rate-wise split and the amount payable.
import React, { useState } from "react";
import { Alert, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import dayjs from "dayjs";
import ReportShell, { cellSx, formatINR, headCellSx } from "../ReportShell";
import useReport from "../useReport";

function SideTable({ title, side }: { title: string; side: any }) {
  return (
    <>
      <Typography sx={{ fontWeight: 700, fontSize: "14px", mt: 3, mb: 1 }}>
        {title} · {side.documents} document{side.documents === 1 ? "" : "s"}
      </Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={headCellSx}>GST RATE</TableCell>
            <TableCell sx={headCellSx} align="right">TAXABLE VALUE</TableCell>
            <TableCell sx={headCellSx} align="right">TAX</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {side.by_rate.length === 0 && (
            <TableRow>
              <TableCell colSpan={3} sx={{ ...cellSx, color: "#9a9db0", textAlign: "center" as const }}>Nothing in this period</TableCell>
            </TableRow>
          )}
          {side.by_rate.map((r) => (
            <TableRow key={r.rate}>
              <TableCell sx={cellSx}>{r.rate}%</TableCell>
              <TableCell sx={cellSx} align="right">{formatINR(r.taxable)}</TableCell>
              <TableCell sx={cellSx} align="right">{formatINR(r.tax)}</TableCell>
            </TableRow>
          ))}
          <TableRow>
            <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }}>Total</TableCell>
            <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">{formatINR(side.taxable)}</TableCell>
            <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">{formatINR(side.tax)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </>
  );
}

export default function GstSummaryPage(_props?: any) {
  const [from, setFrom] = useState<string>(dayjs().startOf("month").format("YYYY-MM-DD"));
  const [to, setTo] = useState<string>(dayjs().endOf("month").format("YYYY-MM-DD"));
  const params = () => ({ from, to });
  const { orgName, report, loading, error, run } = useReport("/api/v1/reports/gst-summary", params, "Couldn't generate the GST summary");

  return (
    <ReportShell
      title="GST Summary"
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
          {(report.notes || []).map((n) => (
            <Alert key={n} severity="info" sx={{ mb: 2 }}>{n}</Alert>
          ))}
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}> </TableCell>
                <TableCell sx={headCellSx} align="right">CGST</TableCell>
                <TableCell sx={headCellSx} align="right">SGST</TableCell>
                <TableCell sx={headCellSx} align="right">IGST</TableCell>
                <TableCell sx={headCellSx} align="right">TOTAL</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell sx={cellSx}>Tax collected on sales</TableCell>
                <TableCell sx={cellSx} align="right">{formatINR(report.sales.cgst)}</TableCell>
                <TableCell sx={cellSx} align="right">{formatINR(report.sales.sgst)}</TableCell>
                <TableCell sx={cellSx} align="right">{formatINR(report.sales.igst)}</TableCell>
                <TableCell sx={cellSx} align="right">{formatINR(report.sales.tax)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell sx={cellSx}>Tax paid on purchases (credit)</TableCell>
                <TableCell sx={cellSx} align="right">{formatINR(report.purchases.cgst)}</TableCell>
                <TableCell sx={cellSx} align="right">{formatINR(report.purchases.sgst)}</TableCell>
                <TableCell sx={cellSx} align="right">{formatINR(report.purchases.igst)}</TableCell>
                <TableCell sx={cellSx} align="right">{formatINR(report.purchases.tax)}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }}>Net {report.net.payable >= 0 ? "payable" : "refundable"}</TableCell>
                <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">{formatINR(report.net.cgst)}</TableCell>
                <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">{formatINR(report.net.sgst)}</TableCell>
                <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">{formatINR(report.net.igst)}</TableCell>
                <TableCell sx={{ fontWeight: 700, borderTop: "2px solid #4C526C" }} align="right">{formatINR(report.net.payable)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <SideTable title="Sales" side={report.sales} />
          <SideTable title="Purchases" side={report.purchases} />
        </>
      )}
    </ReportShell>
  );
}
