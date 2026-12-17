"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, Link as MuiLink,
  MenuItem, Paper, Snackbar, Switch, TextField, Typography,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddIcon from "@mui/icons-material/Add";
import { validate } from "../../utils/fieldRules";
import {
  ApiFailure, Usage, freeCreateInvoice, freeExport, freeMarkDownload, freeMe, freeUpdateInvoice, getFreeToken, mainTokenIsValid, setFreeToken,
} from "../../services/freeInvoiceApi";
import InvoiceDocument, { DOC_WIDTH } from "./InvoiceDocument";
import AuthDialog from "./AuthDialog";
import {
  COLORS, GST_RATES, Invoice, MAX_EXTRA, MAX_LINES, Party, STATES, amountInWords, emptyLine, newInvoice, reviveInvoice, rupees, taxKind, totals,
} from "./invoiceCalc";

const DRAFT_KEY = "free_invoice_draft_v1";
const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "";
const MAX_LOGO = 150 * 1024;
const MAX_SIGNATURE = 100 * 1024;

type Mode = "loading" | "visitor" | "free" | "main";
type Action = "preview" | "download";

// What each text box is checked against (the same rules the server applies).
const KIND_OF: Record<string, string> = { gstin: "gstin", pan: "pan", email: "email", phone: "phone", pincode: "pincode", ifsc: "ifsc", accountNumber: "account_number", upi: "upi", hsn: "hsn" };
const formatError = (field: string, value: string): string => {
  const kind = KIND_OF[field];
  if (!kind || !value.trim()) return "";
  return validate(kind, value) || "";
};

const readImage = (file: File, maxBytes: number): Promise<string> =>
  new Promise((resolve, reject) => {
    if (!["image/png", "image/jpeg"].includes(file.type)) return reject(new Error("Choose a PNG or JPG picture."));
    if (file.size > maxBytes) return reject(new Error(`That picture is too big. Use one under ${Math.round(maxBytes / 1024)} KB.`));
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("That picture couldn't be read."));
    r.readAsDataURL(file);
  });

const Section = ({ n, title, children, hint }: { n: number; title: string; children: React.ReactNode; hint?: string }) => (
  <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 2, mb: 2 }}>
    <Typography component="h2" sx={{ fontSize: 16, fontWeight: 700, mb: hint ? 0.25 : 1.5 }}>{n} · {title}</Typography>
    {hint && <Typography sx={{ fontSize: 12, color: "text.secondary", mb: 1.5 }}>{hint}</Typography>}
    {children}
  </Paper>
);

export default function FreeInvoicePage() {
  const [inv, setInv] = useState<Invoice>(() => newInvoice());
  const [serverId, setServerId] = useState<string>("");
  const [savedSig, setSavedSig] = useState<string>("");
  const [serverCounted, setServerCounted] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [mode, setMode] = useState<Mode>("loading");
  const [usage, setUsage] = useState<Usage | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [pending, setPending] = useState<Action | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [limitOpen, setLimitOpen] = useState(false);
  const [pdfJob, setPdfJob] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [toast, setToast] = useState<{ text: string; severity: "error" | "success" | "info" } | null>(null);
  const pdfRef = useRef<HTMLDivElement>(null);
  const previewWrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // ----- the draft lives in this browser -----
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        setInv(reviveInvoice(d.invoice));
        setServerId(typeof d.serverId === "string" ? d.serverId : "");
        setSavedSig(typeof d.savedSig === "string" ? d.savedSig : "");
        setServerCounted(d.serverCounted === true);
      }
    } catch {
      // An unreadable draft is ignored.
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    const h = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ invoice: inv, serverId, savedSig, serverCounted }));
      } catch {
        // Storage full or blocked: the page still works, it just won't remember.
      }
    }, 400);
    return () => clearTimeout(h);
  }, [inv, serverId, savedSig, serverCounted, loaded]);

  // ----- who is here: a BizBooks user (no limit), a free account, or a visitor -----
  useEffect(() => {
    (async () => {
      if (await mainTokenIsValid()) return setMode("main");
      if (getFreeToken()) {
        try {
          const r = await freeMe();
          setUsage(r.me);
          return setMode("free");
        } catch (e) {
          if ((e as ApiFailure).status === 401) setFreeToken(null);
        }
      }
      setMode("visitor");
    })();
  }, []);

  const set = useCallback(<K extends keyof Invoice>(k: K, v: Invoice[K]) => setInv((p) => ({ ...p, [k]: v })), []);
  const setParty = (who: "seller" | "buyer", k: keyof Party, v: string) => setInv((p) => ({ ...p, [who]: { ...p[who], [k]: v } }));
  const setLine = (i: number, k: string, v: string) => setInv((p) => ({ ...p, items: p.items.map((l, x) => (x === i ? { ...l, [k]: v } : l)) }));
  const setBank = (k: string, v: string) => setInv((p) => ({ ...p, bank: { ...p.bank, [k]: v } }));

  const t = useMemo(() => totals(inv), [inv]);
  const kind = taxKind(inv);

  // ----- checks before preview / download -----
  const problems = useMemo(() => {
    const out: string[] = [];
    if (!inv.seller.name.trim()) out.push("your business name");
    if (!inv.buyer.name.trim()) out.push("the client's name");
    if (!inv.invoiceNumber.trim()) out.push("the invoice number");
    if (!inv.invoiceDate) out.push("the invoice date");
    if (!inv.items.some((l) => l.name.trim() && Number(l.quantity) > 0)) out.push("at least one item with a name and quantity");
    return out;
  }, [inv]);
  const formatProblems = useMemo(() => {
    const bad: string[] = [];
    for (const who of ["seller", "buyer"] as const) for (const k of ["gstin", "pan", "email", "phone", "pincode"] as const) if (formatError(k, inv[who][k])) bad.push(`${who === "seller" ? "Your" : "Client"} ${k.toUpperCase()}`);
    for (const k of ["ifsc", "accountNumber", "upi"]) if (formatError(k, (inv.bank as any)[k])) bad.push(k);
    inv.items.forEach((l, i) => { if (formatError("hsn", l.hsn)) bad.push(`Line ${i + 1} HSN/SAC`); });
    return bad;
  }, [inv]);

  const signOutFree = () => {
    setFreeToken(null);
    setUsage(null);
    setMode("visitor");
  };

  // ----- the PDF, made in this browser -----
  const makePdf = async () => {
    setPdfJob(true);
    try {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const el = pdfRef.current;
      if (!el) throw new Error("not ready");
      const html2pdf: any = ((await import("html2pdf.js")) as any).default;
      const name = `Invoice-${(inv.invoiceNumber || "document").replace(/[^A-Za-z0-9_-]+/g, "-")}.pdf`;
      await html2pdf()
        .from(el)
        .set({
          filename: name,
          margin: 0,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: { scale: 2, useCORS: false, scrollX: 0, scrollY: 0, windowWidth: DOC_WIDTH },
          jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
          pagebreak: { mode: ["css", "legacy"], avoid: ["tr"] },
        })
        .save();
    } finally {
      setPdfJob(false);
    }
  };

  const fail = (e: any) => setToast({ text: (e as ApiFailure)?.message || "Something went wrong. Please try again.", severity: "error" });

  const perform = async (action: Action, m: Mode) => {
    if (problems.length || formatProblems.length) {
      setShowErrors(true);
      setToast({ text: problems.length ? `Please fill in ${problems.join(", ")}.` : `Please correct: ${formatProblems.slice(0, 3).join(", ")}.`, severity: "error" });
      return;
    }
    if (action === "preview") return setPreviewOpen(true);
    setBusy(true);
    try {
      if (m === "free") {
        if (usage && usage.remaining === 0 && !serverCounted) {
          setLimitOpen(true);
          return;
        }
        const sig = JSON.stringify(inv);
        let id = serverId;
        if (id && sig !== savedSig) {
          try {
            await freeUpdateInvoice(id, inv);
            setSavedSig(sig);
          } catch (e) {
            if ((e as ApiFailure).status !== 404) throw e;
            id = "";
          }
        }
        if (!id) {
          const r = await freeCreateInvoice(inv);
          id = r.invoice.id;
          setServerId(id);
          setSavedSig(sig);
          setServerCounted(false);
        }
        const r = await freeMarkDownload(id);
        setUsage(r.me);
        setServerCounted(true);
      }
      await makePdf();
    } catch (e) {
      const f = e as ApiFailure;
      if (f?.me) setUsage(f.me);
      if (f?.status === 401) {
        signOutFree();
        setPending(action);
        setAuthOpen(true);
      } else if (f?.code === "LIMIT_REACHED") setLimitOpen(true);
      else fail(e);
    } finally {
      setBusy(false);
    }
  };

  const gate = (action: Action) => {
    if (mode === "loading") return;
    if (mode === "visitor") {
      setPending(action);
      setAuthOpen(true);
      return;
    }
    perform(action, mode);
  };

  const signedIn = (me: Usage) => {
    setUsage(me);
    setMode("free");
    setAuthOpen(false);
    const a = pending;
    setPending(null);
    if (a) setTimeout(() => perform(a, "free"), 0);
  };

  const startNew = () => {
    if (!window.confirm("Start a new, empty invoice? The current form will be cleared.")) return;
    setInv(newInvoice());
    setServerId("");
    setSavedSig("");
    setServerCounted(false);
    setShowErrors(false);
  };

  const downloadMyData = async () => {
    try {
      const data = await freeExport();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "my-free-invoice-data.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) {
      fail(e);
    }
  };

  // The preview is scaled to fit the window.
  useEffect(() => {
    if (!previewOpen) return;
    const fit = () => {
      const w = previewWrap.current?.clientWidth || DOC_WIDTH;
      setScale(Math.min(1, w / DOC_WIDTH));
    };
    const h = setTimeout(fit, 50);
    window.addEventListener("resize", fit);
    return () => {
      clearTimeout(h);
      window.removeEventListener("resize", fit);
    };
  }, [previewOpen]);

  const pickImage = async (which: "logo" | "signature", file?: File | null) => {
    if (!file) return;
    try {
      set(which, await readImage(file, which === "logo" ? MAX_LOGO : MAX_SIGNATURE));
    } catch (e: any) {
      setToast({ text: e.message, severity: "error" });
    }
  };

  const fieldProps = (value: string, key: string, required = false) => {
    const err = formatError(key, value) || (showErrors && required && !value.trim() ? "Required" : "");
    return { size: "small" as const, fullWidth: true, error: Boolean(err), helperText: err || undefined };
  };

  const partyForm = (who: "seller" | "buyer", title: string) => {
    const p = inv[who];
    return (
      <Section n={who === "seller" ? 2 : 3} title={title}>
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
          <TextField label={who === "seller" ? "Business name *" : "Client name *"} value={p.name} onChange={(e) => setParty(who, "name", e.target.value)} inputProps={{ maxLength: 150 }} sx={{ gridColumn: { sm: "1 / -1" } }} {...fieldProps(p.name, "name", true)} />
          <TextField label="Address" value={p.address} onChange={(e) => setParty(who, "address", e.target.value)} inputProps={{ maxLength: 250 }} sx={{ gridColumn: { sm: "1 / -1" } }} {...fieldProps(p.address, "address")} />
          <TextField label="City" value={p.city} onChange={(e) => setParty(who, "city", e.target.value)} inputProps={{ maxLength: 100 }} {...fieldProps(p.city, "city")} />
          <TextField label="PIN code" value={p.pincode} onChange={(e) => setParty(who, "pincode", e.target.value)} inputProps={{ maxLength: 10 }} {...fieldProps(p.pincode, "pincode")} />
          <TextField select label={who === "seller" ? "State" : "State (place of supply)"} value={p.state} onChange={(e) => setParty(who, "state", e.target.value)} {...fieldProps(p.state, "state")}>
            <MenuItem value=""><em>Not set</em></MenuItem>
            {STATES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </TextField>
          <TextField label="GSTIN" value={p.gstin} onChange={(e) => setParty(who, "gstin", e.target.value.toUpperCase())} inputProps={{ maxLength: 15 }} {...fieldProps(p.gstin, "gstin")} />
          <TextField label="PAN" value={p.pan} onChange={(e) => setParty(who, "pan", e.target.value.toUpperCase())} inputProps={{ maxLength: 10 }} {...fieldProps(p.pan, "pan")} />
          <TextField label="Email" value={p.email} onChange={(e) => setParty(who, "email", e.target.value)} inputProps={{ maxLength: 254 }} {...fieldProps(p.email, "email")} />
          <TextField label="Phone" value={p.phone} onChange={(e) => setParty(who, "phone", e.target.value)} inputProps={{ maxLength: 20 }} {...fieldProps(p.phone, "phone")} />
        </Box>
      </Section>
    );
  };

  const pill =
    mode === "main" ? "BizBooks account · no limit" : mode === "free" && usage ? `${usage.remaining} of ${usage.limit} free invoices left` : mode === "visitor" ? "Free · sign in to preview & download" : "";

  const actionButtons = (
    <Box sx={{ display: "grid", gap: 1 }}>
      <Button variant="contained" disabled={busy || mode === "loading"} onClick={() => gate("preview")}>Preview invoice</Button>
      <Button variant="contained" disabled={busy || mode === "loading"} onClick={() => gate("download")}>{busy ? "Preparing…" : "Download PDF"}</Button>
    </Box>
  );

  return (
    <Box sx={{ bgcolor: "background.default", minHeight: "100vh", pb: { xs: 9, md: 0 } }}>
      <Box component="header" sx={{ bgcolor: "primary.main", color: "#fff", px: { xs: 2, md: 4 }, py: 1.25, display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap", position: "sticky", top: 0, zIndex: 10 }}>
        <MuiLink href="/" underline="none" sx={{ color: "#fff", fontWeight: 700, fontSize: 20 }}>BizBooks</MuiLink>
        <Typography sx={{ fontSize: 14, opacity: 0.95 }}>Free invoice generator</Typography>
        <Box sx={{ flex: 1 }} />
        {pill && <Chip label={pill} size="small" sx={{ bgcolor: "#fff", color: "primary.main", fontWeight: 700 }} />}
        {mode === "visitor" && <Button size="small" variant="outlined" sx={{ color: "#fff", borderColor: "#fff" }} onClick={() => { setPending(null); setAuthOpen(true); }}>Sign in</Button>}
        {mode === "free" && <Button size="small" variant="outlined" sx={{ color: "#fff", borderColor: "#fff" }} onClick={signOutFree}>Sign out</Button>}
        {mode === "main" && <Button size="small" variant="outlined" sx={{ color: "#fff", borderColor: "#fff" }} href="/home">Open BizBooks</Button>}
      </Box>

      <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, md: 3 }, py: 2.5 }}>
        <Typography component="h1" sx={{ fontSize: { xs: 22, md: 28 }, fontWeight: 700 }}>Create a GST invoice online, free</Typography>
        <Typography sx={{ color: "text.secondary", fontSize: 14, mb: 2 }}>
          Fill in the details below. Sign in (it takes a minute) to preview and download the PDF. A free account can download 3 invoices.
        </Typography>

        {mode === "free" && usage && usage.remaining === 0 && !serverCounted && (
          <Alert severity="warning" sx={{ mb: 2 }} action={<Button color="inherit" size="small" href="/organisation">Sign up for BizBooks</Button>}>
            You have used your 3 free invoices. To keep invoicing, sign up for the full BizBooks app.
          </Alert>
        )}

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(0,1fr) 340px" }, gap: 2.5, alignItems: "start" }}>
          <Box>
            <Section n={1} title="Invoice details">
              <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "repeat(4, 1fr)" } }}>
                <TextField size="small" label="Title" value={inv.title} onChange={(e) => set("title", e.target.value)} inputProps={{ maxLength: 40 }} />
                <TextField size="small" label="Invoice no. *" value={inv.invoiceNumber} onChange={(e) => set("invoiceNumber", e.target.value)} inputProps={{ maxLength: 40 }} error={showErrors && !inv.invoiceNumber.trim()} helperText={showErrors && !inv.invoiceNumber.trim() ? "Required" : undefined} />
                <TextField size="small" type="date" label="Invoice date *" InputLabelProps={{ shrink: true }} value={inv.invoiceDate} onChange={(e) => set("invoiceDate", e.target.value)} />
                <TextField size="small" type="date" label="Due date" InputLabelProps={{ shrink: true }} value={inv.dueDate} onChange={(e) => set("dueDate", e.target.value)} />
              </Box>
              <Box sx={{ mt: 1.5, display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
                {inv.logo ? <img src={inv.logo} alt="Your logo" style={{ maxHeight: 56, maxWidth: 160, border: "1px solid #ddd", borderRadius: 6 }} /> : null}
                <Button component="label" variant="outlined" size="small">
                  {inv.logo ? "Change logo" : "Add logo"}
                  <input hidden type="file" accept="image/png,image/jpeg" onChange={(e) => { pickImage("logo", e.target.files?.[0]); e.target.value = ""; }} />
                </Button>
                {inv.logo && <Button size="small" onClick={() => set("logo", "")}>Remove</Button>}
                <Typography sx={{ fontSize: 12, color: "text.secondary" }}>PNG or JPG, up to 150 KB</Typography>
              </Box>
            </Section>

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" }, columnGap: 2 }}>
              {partyForm("seller", "Billed by (you)")}
              {partyForm("buyer", "Billed to (client)")}
            </Box>

            <Section n={4} title="Items" hint="Amounts are in Indian rupees. Add both states to get CGST + SGST (same state) or IGST (different states) automatically.">
              <Box sx={{ maxWidth: 360, mb: 1.5 }}>
                <TextField select size="small" fullWidth label="GST" value={inv.gstMode} onChange={(e) => set("gstMode", e.target.value as Invoice["gstMode"])}
                  helperText={kind === null ? "No GST on this invoice" : kind ? "CGST + SGST will be charged" : "IGST will be charged"}>
                  <MenuItem value="auto">Automatic from the two states</MenuItem>
                  <MenuItem value="intra">CGST + SGST (same state)</MenuItem>
                  <MenuItem value="inter">IGST (different states)</MenuItem>
                  <MenuItem value="none">No GST</MenuItem>
                </TextField>
              </Box>
              {inv.items.map((l, i) => (
                <Box key={i} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 1.5, p: 1.5, mb: 1.5 }}>
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
                    <Typography sx={{ fontWeight: 600, fontSize: 13 }}>Item {i + 1}</Typography>
                    <IconButton size="small" aria-label={`Remove item ${i + 1}`} disabled={inv.items.length === 1} onClick={() => setInv((p) => ({ ...p, items: p.items.filter((_, x) => x !== i) }))}><DeleteOutlineIcon fontSize="small" /></IconButton>
                  </Box>
                  <Box sx={{ display: "grid", gap: 1.25, gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(6, 1fr)" } }}>
                    <TextField size="small" label="Item name" value={l.name} onChange={(e) => setLine(i, "name", e.target.value)} inputProps={{ maxLength: 200 }} sx={{ gridColumn: { xs: "1 / -1", md: "span 3" } }} />
                    <TextField label="HSN/SAC" value={l.hsn} onChange={(e) => setLine(i, "hsn", e.target.value)} inputProps={{ maxLength: 8 }} sx={{ gridColumn: { md: "span 1" } }} {...fieldProps(l.hsn, "hsn")} />
                    <TextField size="small" label="Quantity" inputMode="decimal" value={l.quantity} onChange={(e) => setLine(i, "quantity", e.target.value)} />
                    <TextField size="small" label="Rate (₹)" inputMode="decimal" value={l.price} onChange={(e) => setLine(i, "price", e.target.value)} />
                    <TextField size="small" label="Discount %" inputMode="decimal" value={l.discountPercent} onChange={(e) => setLine(i, "discountPercent", e.target.value)} />
                    <TextField select size="small" label="GST %" value={GST_RATES.includes(l.gstRate) ? l.gstRate : "18"} onChange={(e) => setLine(i, "gstRate", e.target.value)} disabled={kind === null}>
                      {GST_RATES.map((r) => <MenuItem key={r} value={r}>{r}%</MenuItem>)}
                    </TextField>
                    <TextField size="small" label="Description (optional)" value={l.description} onChange={(e) => setLine(i, "description", e.target.value)} inputProps={{ maxLength: 500 }} sx={{ gridColumn: "1 / -1" }} />
                  </Box>
                  <Typography sx={{ fontSize: 12, color: "text.secondary", mt: 0.75, textAlign: "right" }}>Line total {rupees(t.lines[i]?.total || 0)}</Typography>
                </Box>
              ))}
              <Button startIcon={<AddIcon />} size="small" variant="outlined" disabled={inv.items.length >= MAX_LINES} onClick={() => setInv((p) => ({ ...p, items: [...p.items, emptyLine()] }))}>Add item</Button>
              {showErrors && !inv.items.some((l) => l.name.trim() && Number(l.quantity) > 0) && <Typography sx={{ color: "error.main", fontSize: 12, mt: 0.5 }}>Add at least one item with a name and quantity.</Typography>}

              <Box sx={{ mt: 2.5 }}>
                <Typography sx={{ fontWeight: 600, fontSize: 13, mb: 1 }}>Extra charges and discount</Typography>
                {inv.extraCharges.map((c, i) => (
                  <Box key={i} sx={{ display: "grid", gridTemplateColumns: "1fr 130px auto", gap: 1, mb: 1 }}>
                    <TextField size="small" label="Label (e.g. Shipping)" value={c.label} onChange={(e) => setInv((p) => ({ ...p, extraCharges: p.extraCharges.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)) }))} inputProps={{ maxLength: 60 }} />
                    <TextField size="small" label="Amount (₹)" inputMode="decimal" value={c.amount} onChange={(e) => setInv((p) => ({ ...p, extraCharges: p.extraCharges.map((x, k) => (k === i ? { ...x, amount: e.target.value } : x)) }))} />
                    <IconButton size="small" aria-label="Remove charge" onClick={() => setInv((p) => ({ ...p, extraCharges: p.extraCharges.filter((_, k) => k !== i) }))}><DeleteOutlineIcon fontSize="small" /></IconButton>
                  </Box>
                ))}
                <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "center" }}>
                  <Button size="small" startIcon={<AddIcon />} disabled={inv.extraCharges.length >= MAX_EXTRA} onClick={() => setInv((p) => ({ ...p, extraCharges: [...p.extraCharges, { label: "", amount: "" }] }))}>Add charge</Button>
                  <TextField size="small" label="Extra discount (₹)" inputMode="decimal" value={inv.discountAmount} onChange={(e) => set("discountAmount", e.target.value)} sx={{ width: 170 }} />
                  <FormControlLabel control={<Switch size="small" checked={inv.roundOff} onChange={(e) => set("roundOff", e.target.checked)} />} label={<Typography sx={{ fontSize: 13 }}>Round off to whole rupees</Typography>} />
                </Box>
              </Box>
            </Section>

            <Section n={5} title="Notes, terms, bank details and signature">
              <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
                <TextField size="small" multiline minRows={3} label="Notes" value={inv.notes} onChange={(e) => set("notes", e.target.value)} inputProps={{ maxLength: 1500 }} />
                <TextField size="small" multiline minRows={3} label="Terms & conditions" value={inv.terms} onChange={(e) => set("terms", e.target.value)} inputProps={{ maxLength: 2000 }} />
                <TextField size="small" label="Account holder" value={inv.bank.accountName} onChange={(e) => setBank("accountName", e.target.value)} inputProps={{ maxLength: 100 }} />
                <TextField size="small" label="Bank name" value={inv.bank.bankName} onChange={(e) => setBank("bankName", e.target.value)} inputProps={{ maxLength: 100 }} />
                <TextField label="Account number" value={inv.bank.accountNumber} onChange={(e) => setBank("accountNumber", e.target.value)} inputProps={{ maxLength: 18 }} {...fieldProps(inv.bank.accountNumber, "accountNumber")} />
                <TextField label="IFSC" value={inv.bank.ifsc} onChange={(e) => setBank("ifsc", e.target.value.toUpperCase())} inputProps={{ maxLength: 11 }} {...fieldProps(inv.bank.ifsc, "ifsc")} />
                <TextField label="UPI ID" value={inv.bank.upi} onChange={(e) => setBank("upi", e.target.value)} inputProps={{ maxLength: 80 }} {...fieldProps(inv.bank.upi, "upi")} />
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
                  {inv.signature ? <img src={inv.signature} alt="Your signature" style={{ maxHeight: 44, maxWidth: 120, border: "1px solid #ddd", borderRadius: 6 }} /> : null}
                  <Button component="label" variant="outlined" size="small">
                    {inv.signature ? "Change signature" : "Add signature"}
                    <input hidden type="file" accept="image/png,image/jpeg" onChange={(e) => { pickImage("signature", e.target.files?.[0]); e.target.value = ""; }} />
                  </Button>
                  {inv.signature && <Button size="small" onClick={() => set("signature", "")}>Remove</Button>}
                </Box>
              </Box>
            </Section>

            <Typography sx={{ fontSize: 12, color: "text.secondary", lineHeight: 1.7, mb: 2 }}>
              <b>Privacy:</b> what you type stays in this browser until you sign in and download. Then the invoice you download is saved on our server under your free account (email, a one-way password hash, and the invoice details you entered) so you can come back to it. We keep your email address (as an irreversible code) and how many free invoices it used, even if the account is later closed, so the 3 free invoices can't be reset. We don't sell your data. See the <MuiLink href="/legal/privacy">Privacy Policy</MuiLink> and <MuiLink href="/legal/terms">Terms</MuiLink>.
              {mode === "free" && (
                <> You can <MuiLink component="button" type="button" onClick={downloadMyData} sx={{ verticalAlign: "baseline", fontSize: 12 }}>download your data</MuiLink>. To close your account{SUPPORT_EMAIL ? <>, write to <MuiLink href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</MuiLink></> : ", write to the support address shown in the app"}.</>
              )}
            </Typography>
          </Box>

          <Box sx={{ position: { md: "sticky" }, top: { md: 72 } }}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, mb: 2 }}>
              <Typography component="h2" sx={{ fontSize: 16, fontWeight: 700, mb: 1 }}>Summary</Typography>
              {[
                ["Sub-total", rupees(t.gross), true],
                ["Discount", "−" + rupees(t.discount), t.discount > 0],
                ["CGST", rupees(t.cgst), kind === true],
                ["SGST", rupees(t.sgst), kind === true],
                ["IGST", rupees(t.igst), kind === false],
                ["Extra charges", rupees(t.extra), t.extra > 0],
                ["Extra discount", "−" + rupees(t.extraDiscount), t.extraDiscount > 0],
                ["Round off", (t.roundOff < 0 ? "−" : "") + rupees(Math.abs(t.roundOff)), t.roundOff !== 0],
              ].filter((r) => r[2]).map((r, i) => (
                <Box key={i} sx={{ display: "flex", justifyContent: "space-between", fontSize: 14, py: 0.35 }}><span>{r[0] as string}</span><span>{r[1] as string}</span></Box>
              ))}
              <Box sx={{ display: "flex", justifyContent: "space-between", fontSize: 18, fontWeight: 700, borderTop: "1px solid", borderColor: "divider", mt: 1, pt: 1 }}><span>Total</span><span>{rupees(t.total)}</span></Box>
              <Typography sx={{ fontSize: 12, color: "text.secondary", mt: 0.75 }}>{amountInWords(t.total)}</Typography>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, mb: 2 }}>
              <Typography component="h2" sx={{ fontSize: 16, fontWeight: 700, mb: 1 }}>Template &amp; colour</Typography>
              <Box sx={{ display: "flex", gap: 1, mb: 1.5 }}>
                {(["classic", "modern", "minimal"] as const).map((k) => (
                  <Button key={k} size="small" fullWidth variant={inv.template === k ? "contained" : "outlined"} onClick={() => set("template", k)} sx={{ textTransform: "capitalize" }}>{k}</Button>
                ))}
              </Box>
              <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
                {COLORS.map((c) => (
                  <Box key={c} component="button" type="button" aria-label={`Colour ${c}`} onClick={() => set("color", c)}
                    sx={{ width: 28, height: 28, borderRadius: "50%", bgcolor: c, border: inv.color === c ? "3px solid #1E293B" : "2px solid #fff", boxShadow: "0 0 0 1px #bbb", cursor: "pointer", p: 0 }} />
                ))}
              </Box>
            </Paper>
            <Box sx={{ display: { xs: "none", md: "block" } }}>{actionButtons}</Box>
            <Button size="small" sx={{ mt: 1 }} onClick={startNew}>Start a new invoice</Button>
            {(showErrors && (problems.length > 0 || formatProblems.length > 0)) && (
              <Alert severity="error" sx={{ mt: 1.5 }}>{problems.length ? `Please fill in ${problems.join(", ")}.` : `Please correct: ${formatProblems.slice(0, 3).join(", ")}.`}</Alert>
            )}
          </Box>
        </Box>

        <Box component="footer" sx={{ textAlign: "center", color: "#6c718a", fontSize: 12, py: 2 }}>
          Powered by <MuiLink href="https://www.abielan.in" target="_blank" rel="noopener noreferrer" underline="hover" sx={{ fontWeight: 600 }}>Abielan Tech</MuiLink>
          {" · "}<MuiLink href="/legal/terms" color="inherit" underline="hover">Terms</MuiLink>{" · "}<MuiLink href="/legal/privacy" color="inherit" underline="hover">Privacy</MuiLink>
        </Box>
      </Box>

      {/* Phone: the actions stay at the foot of the screen. */}
      <Box sx={{ display: { xs: "flex", md: "none" }, position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 20, bgcolor: "#fff", borderTop: "1px solid #ddd", p: 1.25, gap: 1, alignItems: "center" }}>
        <Box sx={{ minWidth: 0, flex: "0 0 auto", pr: 0.5 }}>
          <Typography sx={{ fontSize: 11, color: "text.secondary", lineHeight: 1.1 }}>Total</Typography>
          <Typography sx={{ fontSize: 16, fontWeight: 700, lineHeight: 1.2 }}>{rupees(t.total)}</Typography>
        </Box>
        <Button variant="outlined" size="small" sx={{ flex: 1 }} disabled={busy || mode === "loading"} onClick={() => gate("preview")}>Preview</Button>
        <Button variant="contained" size="small" sx={{ flex: 1 }} disabled={busy || mode === "loading"} onClick={() => gate("download")}>{busy ? "…" : "Download"}</Button>
      </Box>

      <AuthDialog open={authOpen} onClose={() => { setAuthOpen(false); setPending(null); }} onSignedIn={signedIn} />

      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} fullWidth maxWidth="md">
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
          <Box sx={{ flex: 1 }}>Preview</Box>
          <Button variant="contained" size="small" disabled={busy} onClick={() => { setPreviewOpen(false); gate("download"); }}>Download PDF</Button>
          <Button size="small" onClick={() => setPreviewOpen(false)}>Close</Button>
        </DialogTitle>
        <DialogContent dividers sx={{ bgcolor: "#EEF0EE", p: { xs: 1, sm: 2 } }}>
          <Box ref={previewWrap} sx={{ width: "100%", overflow: "hidden" }}>
            <Box sx={{ width: DOC_WIDTH, transform: `scale(${scale})`, transformOrigin: "top left", height: "auto", mb: `${(scale - 1) * 1050}px`, boxShadow: "0 1px 6px rgba(0,0,0,.2)" }}>
              <InvoiceDocument invoice={inv} />
            </Box>
          </Box>
        </DialogContent>
      </Dialog>

      <Dialog open={limitOpen} onClose={() => setLimitOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>You've used your 3 free invoices</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 14 }}>
            A free account can download 3 invoices. To keep invoicing, create your full BizBooks account. It also tracks customers, payments and GST, and has no invoice limit.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setLimitOpen(false)}>Close</Button>
          <Button variant="contained" href="/organisation">Sign up for BizBooks</Button>
        </DialogActions>
      </Dialog>

      {/* The PDF is drawn from this copy, off screen, only while it is being made. */}
      {pdfJob && (
        <Box sx={{ position: "fixed", left: "-10000px", top: 0 }} aria-hidden>
          <InvoiceDocument ref={pdfRef} invoice={inv} />
        </Box>
      )}

      <Snackbar open={Boolean(toast)} autoHideDuration={6000} onClose={() => setToast(null)} anchorOrigin={{ vertical: "top", horizontal: "center" }}>
        {toast ? <Alert severity={toast.severity} onClose={() => setToast(null)} sx={{ width: "100%" }}>{toast.text}</Alert> : undefined}
      </Snackbar>
    </Box>
  );
}
