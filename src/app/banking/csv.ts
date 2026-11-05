// A small CSV reader for bank statements: quoted fields, commas inside quotes,
// and a header row that is matched by name (banks all label columns differently).

export type StatementRow = { date: string; description: string; reference: string; amount?: string; debit?: string; credit?: string };

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const input = text.replace(/^﻿/, "");
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && input[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

const find = (header: string[], names: RegExp): number => header.findIndex((h) => names.test(h.trim().toLowerCase()));

// Turns the CSV into rows the server understands. Returns { rows } or { error }.
export function statementFromCsv(text: string): { rows: StatementRow[] } | { error: string } {
  const table = parseCsv(text);
  if (table.length < 2) return { error: "The file needs a header row and at least one transaction." };
  const header = table[0];
  const date = find(header, /^(txn\s*)?(transaction\s*)?date|value date|posting date/);
  const description = find(header, /description|narration|particulars|details|remarks/);
  const reference = find(header, /ref|cheque|chq|utr/);
  const amount = find(header, /^amount$|^amt$/);
  const debit = find(header, /debit|withdrawal|paid out|dr\b/);
  const credit = find(header, /credit|deposit|paid in|cr\b/);
  if (date < 0) return { error: "No date column found. Name it Date." };
  if (amount < 0 && debit < 0 && credit < 0) return { error: "No amount column found. Use Amount, or Debit and Credit." };
  const rows = table.slice(1).map((r) => ({
    date: (r[date] || "").trim(),
    description: description >= 0 ? (r[description] || "").trim() : "",
    reference: reference >= 0 ? (r[reference] || "").trim() : "",
    ...(amount >= 0 ? { amount: (r[amount] || "").trim() } : { debit: debit >= 0 ? (r[debit] || "").trim() : "", credit: credit >= 0 ? (r[credit] || "").trim() : "" }),
  }));
  return { rows };
}
