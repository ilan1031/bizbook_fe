"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, InputAdornment, Link as MuiLink,
  MenuItem, Skeleton, Snackbar, TextField, Typography,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddIcon from "@mui/icons-material/Add";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import { validate } from "../../utils/fieldRules";
import {
  ApiFailure, SavedInvoice, Usage, freeCreateInvoice, freeGetInvoice, freeListInvoices, freeExport, freeMarkDownload, freeMe, getFreeToken, bizTokenIsValid, setBizToken, setFreeToken,
} from "../../services/freeInvoiceApi";
import InvoiceDocument, { DOC_WIDTH } from "./InvoiceDocument";
import AuthDialog from "./AuthDialog";
import f from "./freeInvoice.module.css";
import { TOOL_PAGES, type ToolVariant } from "./tools";
import { LogoMark } from "../../components/landing/Icons";
import {
  COLORS, GST_RATES, Invoice, MAX_EXTRA, MAX_LINES, Party, STATES, amountInWords, emptyLine, newInvoice, reviveInvoice, rupees, taxKind, totals,
} from "./invoiceCalc";

const DRAFT_KEY = "free_invoice_draft_v1";
const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "";
const MAX_LOGO = 150 * 1024;
const MAX_SIGNATURE = 100 * 1024;
const GREEN = "#187C19";
const SOFT = "#F3F8F3";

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

// A text link that adds an optional field, as on the reference page ("+ Add Email").
const AddLink = ({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) => (
  <Button size="small" startIcon={<AddIcon fontSize="small" />} onClick={onClick} disabled={disabled} sx={{ textTransform: "none", fontWeight: 600, minWidth: 0, px: 0.5 }}>{children}</Button>
);
// A dashed wide button ("Add Notes", "Add New Line").
const DashedButton = ({ children, onClick, disabled, icon = true }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; icon?: boolean }) => (
  <Button fullWidth onClick={onClick} disabled={disabled} startIcon={icon ? <AddIcon fontSize="small" /> : undefined}
    sx={{ border: "1px dashed #B7C7B7", color: "#333", textTransform: "none", fontWeight: 600, bgcolor: "#fff", py: 1, "&:hover": { bgcolor: SOFT } }}>{children}</Button>
);

// Template and colour choice, used on both steps.
function DesignPicker({ inv, set }: { inv: Invoice; set: <K extends keyof Invoice>(k: K, v: Invoice[K]) => void }) {
  return (
    <Box>
      <Typography sx={{ fontWeight: 700, fontSize: 14, mb: 1 }}>Template</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 150px))", gap: 1.25, mb: 2 }}>
        {(["classic", "modern", "minimal"] as const).map((k) => {
          const on = inv.template === k;
          return (
            <Box key={k} component="button" type="button" onClick={() => set("template", k)} aria-pressed={on}
              sx={{ border: on ? `2px solid ${GREEN}` : "1px solid #CFD8CF", borderRadius: 1.5, bgcolor: "#fff", p: 0.75, cursor: "pointer", textAlign: "center" }}>
              <Box sx={{ height: 72, borderRadius: 0.5, border: "1px solid #E4E4E4", overflow: "hidden", mb: 0.5, bgcolor: "#fff", position: "relative" }}>
                {k === "modern" && <Box sx={{ position: "absolute", left: 0, right: 0, top: 0, height: 18, bgcolor: inv.color }} />}
                <Box sx={{ position: "absolute", left: 8, top: k === "modern" ? 5 : 8, width: "38%", height: 6, borderRadius: 1, bgcolor: k === "modern" ? "#fff" : inv.color }} />
                {k !== "modern" && <Box sx={{ position: "absolute", left: 8, right: 8, top: 20, height: k === "classic" ? 3 : 1, bgcolor: k === "classic" ? inv.color : "#999" }} />}
                {[30, 40, 50].map((y) => <Box key={y} sx={{ position: "absolute", left: 8, right: 8, top: y, height: 3, bgcolor: "#E3E3E3" }} />)}
                <Box sx={{ position: "absolute", right: 8, bottom: 6, width: "34%", height: 8, bgcolor: k === "minimal" ? "transparent" : inv.color, borderTop: k === "minimal" ? `2px solid ${inv.color}` : "none" }} />
              </Box>
              <Typography sx={{ fontSize: 12, fontWeight: on ? 700 : 500, textTransform: "capitalize" }}>{k}</Typography>
            </Box>
          );
        })}
      </Box>
      <Typography sx={{ fontWeight: 700, fontSize: 14, mb: 1 }}>Colour</Typography>
      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
        {COLORS.map((c) => (
          <Box key={c} component="button" type="button" aria-label={`Colour ${c}`} aria-pressed={inv.color === c} onClick={() => set("color", c)}
            sx={{ width: 30, height: 30, borderRadius: "50%", bgcolor: c, border: inv.color === c ? "3px solid #1E293B" : "2px solid #fff", boxShadow: "0 0 0 1px #bbb", cursor: "pointer", p: 0 }} />
        ))}
      </Box>
    </Box>
  );
}

// Titles the pages start documents with ("Invoice", "Quotation", "Bill" …).
const PRESET_TITLES = [newInvoice().title, ...TOOL_PAGES.map((t) => t.docTitle)];

// What /free-invoice shows. The quotation, estimate, proforma and bill pages pass their own.
const INVOICE_VARIANT: ToolVariant = {
  docTitle: "",
  h1: "Free online invoice generator",
  h1Accent: "with GST",
  lead: "Add your details, pick a template and download a professional PDF. CGST, SGST and IGST are worked out for you and the amount is written in words.",
  toolName: "Invoice generator",
  cta: "Create free invoice ↓",
};

export default function FreeInvoiceApp({ children, variant = INVOICE_VARIANT }: { children?: React.ReactNode; variant?: ToolVariant }) {
  const [inv, setInv] = useState<Invoice>(() => ({ ...newInvoice(), invoiceDate: "", dueDate: "" })); // dates are filled in after mount (the server and browser may disagree on "today")
  const [serverId, setServerId] = useState<string>("");
  const [savedSig, setSavedSig] = useState<string>("");
  const [serverCounted, setServerCounted] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [mode, setMode] = useState<Mode>("loading");
  const [usage, setUsage] = useState<Usage | null>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [authOpen, setAuthOpen] = useState(false);
  const [pending, setPending] = useState<Action | null>(null);
  const [limitOpen, setLimitOpen] = useState(false);
  const [pdfJob, setPdfJob] = useState(false);
  const [saved, setSaved] = useState<SavedInvoice[]>([]);
  const [autoDl, setAutoDl] = useState("");
  const [busy, setBusy] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [toast, setToast] = useState<{ text: string; severity: "error" | "success" | "info" } | null>(null);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const pdfRef = useRef<HTMLDivElement>(null);
  const formTop = useRef<HTMLDivElement>(null);
  const previewWrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.8);

  // A blank document, titled for this page.
  const fresh = useCallback((): Invoice => ({ ...newInvoice(), ...(variant.docTitle ? { title: variant.docTitle } : {}) }), [variant.docTitle]);

  // ----- the draft lives in this browser -----
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        const draft = reviveInvoice(d.invoice);
        // A draft still carrying a ready-made title takes this page's title: opening the bill
        // generator turns a "Quotation" draft into a "Bill". A title the person typed is kept.
        if (variant.docTitle && PRESET_TITLES.includes(draft.title)) draft.title = variant.docTitle;
        setInv(draft);
        setServerId(typeof d.serverId === "string" ? d.serverId : "");
        setSavedSig(typeof d.savedSig === "string" ? d.savedSig : "");
        setServerCounted(d.serverCounted === true);
      } else {
        setInv(fresh());
      }
    } catch {
      setInv(fresh());
      // An unreadable draft is ignored.
    }
    setLoaded(true);
  }, [fresh, variant.docTitle]);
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
      if (await bizTokenIsValid()) return setMode("main");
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
  const reveal = (k: string) => setShown((s) => ({ ...s, [k]: true }));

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
  const problemText = problems.length ? `Please fill in ${problems.join(", ")}.` : formatProblems.length ? `Please correct: ${formatProblems.slice(0, 3).join(", ")}.` : "";

  const signOutFree = () => {
    setFreeToken(null);
    setBizToken(null);
    setServerId("");
    setSavedSig("");
    setServerCounted(false);
    setUsage(null);
    setMode("visitor");
    setStep(1);
  };

  // ----- the PDF, made in this browser -----
  const makePdf = async () => {
    setPdfJob(true);
    try {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const el = pdfRef.current;
      if (!el) throw new Error("not ready");
      // Pictures (logo, signature, watermark) must be loaded before the page is drawn.
      await Promise.all(Array.from(el.querySelectorAll("img")).map((im) => (im.complete ? Promise.resolve() : new Promise((r) => { im.onload = im.onerror = () => r(null); }))));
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
  const toTop = () => setTimeout(() => formTop.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);

  const loadSaved = useCallback(async () => {
    try {
      setSaved((await freeListInvoices()).invoices);
    } catch (e) {
      if ((e as ApiFailure).status === 401) { setFreeToken(null); setMode("visitor"); }
    }
  }, []);
  useEffect(() => {
    if (mode === "free") loadSaved();
    else setSaved([]);
  }, [mode, loadSaved]);

  // Open a saved invoice in the form and preview (and optionally download it right away).
  const openSaved = async (id: string, download: boolean) => {
    setBusy(true);
    try {
      const r = await freeGetInvoice(id);
      const revived = reviveInvoice(r.invoice.data);
      setInv(revived);
      setServerId(id);
      setSavedSig(JSON.stringify(revived));
      setServerCounted(!!r.invoice.counted);
      setShowErrors(false);
      setStep(2);
      toTop();
      if (download) setAutoDl(id);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (autoDl && serverId === autoDl && savedSig) {
      setAutoDl("");
      perform("download", "free");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoDl, serverId, savedSig]);

  const perform = async (action: Action, m: Mode) => {
    if (problems.length || formatProblems.length) {
      setShowErrors(true);
      setStep(1);
      setToast({ text: problemText, severity: "error" });
      return;
    }
    if (action === "preview") {
      setStep(2);
      toTop();
      return;
    }
    setBusy(true);
    try {
      if (m === "free") {
        if (usage && usage.remaining === 0 && !serverCounted) {
          setLimitOpen(true);
          return;
        }
        // Free accounts can only create: the invoice is saved once, and never changed afterwards.
        let id = serverId;
        if (!id) {
          const r = await freeCreateInvoice(inv);
          id = r.invoice.id;
          setServerId(id);
          setSavedSig(JSON.stringify(inv));
          setServerCounted(false);
        }
        const r = await freeMarkDownload(id);
        setUsage(r.me);
        setServerCounted(true);
        loadSaved();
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
      if (problems.length || formatProblems.length) {
        setShowErrors(true);
        setToast({ text: problemText, severity: "error" });
        return;
      }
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

  // A BizBooks user signed in from the dialog: no limit, nothing saved to their books.
  const bizbooksSignedIn = () => {
    setMode("main");
    setAuthOpen(false);
    const a = pending;
    setPending(null);
    if (a) setTimeout(() => perform(a, "main"), 0);
  };

  const startNew = (skipConfirm?: boolean) => {
    if (!skipConfirm && !window.confirm("Start a new, empty document? The current form will be cleared.")) return;
    setInv(fresh());
    setServerId("");
    setSavedSig("");
    setServerCounted(false);
    setShowErrors(false);
    setShown({});
    setStep(1);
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

  // The preview is scaled to the width it has.
  const locked = mode === "free" && !!serverId; // a saved invoice is never edited
  const view = locked ? 2 : step;
  const previewVisible = view === 2 && (mode === "free" || mode === "main");
  useEffect(() => {
    if (!previewVisible) return;
    const fit = () => setScale(Math.min(1, (previewWrap.current?.clientWidth || DOC_WIDTH) / DOC_WIDTH));
    const h = setTimeout(fit, 30);
    window.addEventListener("resize", fit);
    return () => {
      clearTimeout(h);
      window.removeEventListener("resize", fit);
    };
  }, [previewVisible]);

  const pickImage = async (which: "logo" | "signature", file?: File | null) => {
    if (!file) return;
    try {
      set(which, await readImage(file, which === "logo" ? MAX_LOGO : MAX_SIGNATURE));
    } catch (e: any) {
      setToast({ text: e.message, severity: "error" });
    }
  };

  const err = (value: string, key: string, required = false) => formatError(key, value) || (showErrors && required && !value.trim() ? "Required" : "");
  const fp = (value: string, key: string, required = false) => {
    const e = err(value, key, required);
    return { size: "small" as const, fullWidth: true, error: Boolean(e), helperText: e || undefined, sx: { bgcolor: "#fff" } };
  };
  const has = (k: string, v: string) => Boolean(shown[k] || v);

  const pill =
    mode === "main" ? "BizBooks account · no limit" : mode === "free" && usage ? `${usage.remaining} of ${usage.limit} free invoices left` : mode === "visitor" ? "Free · 3 invoices with a free account" : "";

  // ----- Billed by / Billed to -----
  const partyPanel = (who: "seller" | "buyer") => {
    const p = inv[who];
    const mine = who === "seller";
    return (
      <Box sx={{ bgcolor: SOFT, borderRadius: 2, p: { xs: 2, sm: 2.5 } }}>
        <Typography sx={{ fontWeight: 700, fontSize: 16, mb: 0.25 }}>{mine ? "Billed By" : "Billed To"} <Typography component="span" sx={{ fontSize: 12, fontWeight: 400, color: "text.secondary" }}>{mine ? "(Your details)" : "(Client details)"}</Typography></Typography>
        <Typography sx={{ fontSize: 12, color: "text.secondary", mb: 1.5 }}>{mine ? "Who is issuing this invoice" : "Who is paying this invoice"}</Typography>
        <Box sx={{ display: "grid", gap: 1.5 }}>
          <TextField label={mine ? "Your business name" : "Client's business name"} required value={p.name} onChange={(e) => setParty(who, "name", e.target.value)} inputProps={{ maxLength: 150 }} {...fp(p.name, "name", true)} />
          <TextField label="Address (optional)" value={p.address} onChange={(e) => setParty(who, "address", e.target.value)} inputProps={{ maxLength: 250 }} {...fp(p.address, "address")} />
          <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "1fr 1fr" }}>
            <TextField label="City" value={p.city} onChange={(e) => setParty(who, "city", e.target.value)} inputProps={{ maxLength: 100 }} {...fp(p.city, "city")} />
            <TextField label="PIN code" value={p.pincode} onChange={(e) => setParty(who, "pincode", e.target.value)} inputProps={{ maxLength: 10 }} {...fp(p.pincode, "pincode")} />
          </Box>
          <TextField select label="State" value={p.state} onChange={(e) => setParty(who, "state", e.target.value)} {...fp(p.state, "state")}>
            <MenuItem value=""><em>Not set</em></MenuItem>
            {STATES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </TextField>
          <TextField label={mine ? "Your GSTIN (optional)" : "Client's GSTIN (optional)"} value={p.gstin} onChange={(e) => setParty(who, "gstin", e.target.value.toUpperCase())} inputProps={{ maxLength: 15 }} {...fp(p.gstin, "gstin")} />
          {has(`${who}.pan`, p.pan) && <TextField label="PAN" value={p.pan} onChange={(e) => setParty(who, "pan", e.target.value.toUpperCase())} inputProps={{ maxLength: 10 }} {...fp(p.pan, "pan")} />}
          {has(`${who}.email`, p.email) && <TextField label="Email" value={p.email} onChange={(e) => setParty(who, "email", e.target.value)} inputProps={{ maxLength: 254 }} {...fp(p.email, "email")} />}
          {has(`${who}.phone`, p.phone) && <TextField label="Phone" value={p.phone} onChange={(e) => setParty(who, "phone", e.target.value)} inputProps={{ maxLength: 20 }} {...fp(p.phone, "phone")} />}
        </Box>
        <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap", mt: 1 }}>
          {!has(`${who}.email`, p.email) && <AddLink onClick={() => reveal(`${who}.email`)}>Add Email</AddLink>}
          {!has(`${who}.phone`, p.phone) && <AddLink onClick={() => reveal(`${who}.phone`)}>Add Phone</AddLink>}
          {!has(`${who}.pan`, p.pan) && <AddLink onClick={() => reveal(`${who}.pan`)}>Add PAN</AddLink>}
        </Box>
      </Box>
    );
  };

  // ----- item lines: a table on wide screens, cards on narrow ones -----
  const TABLE = "minmax(150px,2.4fr) 84px 76px 72px 92px 72px 96px 96px 104px 34px";
  const head = (s: string, left = false) => <Box sx={{ textAlign: left ? "left" : "right", fontWeight: 700, fontSize: 12, color: "#fff" }}>{s}</Box>;
  const num = { "& input": { textAlign: "right" } };
  const lineRow = (l: typeof inv.items[number], i: number) => {
    const ln = t.lines[i];
    const taxText = kind === null ? "—" : kind ? rupees(ln.cgst + ln.sgst) : rupees(ln.igst);
    const descOn = has(`line${i}.desc`, l.description);
    return (
      <Box key={i} sx={{ borderBottom: "1px solid #E3E8E3", py: 1.25 }}>
        <Box sx={{ display: { xs: "none", lg: "grid" }, gridTemplateColumns: TABLE, gap: 1, alignItems: "start" }}>
          <TextField variant="standard" placeholder="Item name" value={l.name} onChange={(e) => setLine(i, "name", e.target.value)} inputProps={{ maxLength: 200, "aria-label": `Item ${i + 1} name` }} />
          <TextField variant="standard" placeholder="HSN/SAC" value={l.hsn} onChange={(e) => setLine(i, "hsn", e.target.value)} inputProps={{ maxLength: 8, "aria-label": `Item ${i + 1} HSN or SAC` }} error={Boolean(err(l.hsn, "hsn"))} helperText={err(l.hsn, "hsn") ? "4, 6 or 8 digits" : undefined} />
          <TextField select variant="standard" value={GST_RATES.includes(l.gstRate) ? l.gstRate : "18"} onChange={(e) => setLine(i, "gstRate", e.target.value)} disabled={kind === null} inputProps={{ "aria-label": `Item ${i + 1} GST rate` }}>
            {GST_RATES.map((r) => <MenuItem key={r} value={r}>{r}%</MenuItem>)}
          </TextField>
          <TextField variant="standard" value={l.quantity} onChange={(e) => setLine(i, "quantity", e.target.value)} inputProps={{ inputMode: "decimal", "aria-label": `Item ${i + 1} quantity` }} sx={num} />
          <TextField variant="standard" placeholder="0" value={l.price} onChange={(e) => setLine(i, "price", e.target.value)} InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }} inputProps={{ inputMode: "decimal", "aria-label": `Item ${i + 1} rate` }} sx={num} />
          <TextField variant="standard" placeholder="0" value={l.discountPercent} onChange={(e) => setLine(i, "discountPercent", e.target.value)} InputProps={{ endAdornment: <InputAdornment position="end">%</InputAdornment> }} inputProps={{ inputMode: "decimal", "aria-label": `Item ${i + 1} discount percent` }} sx={num} />
          <Box sx={{ textAlign: "right", fontSize: 14, pt: 0.5 }}>{rupees(ln.taxable)}</Box>
          <Box sx={{ textAlign: "right", fontSize: 14, pt: 0.5, color: "text.secondary" }}>{taxText}</Box>
          <Box sx={{ textAlign: "right", fontSize: 14, pt: 0.5, fontWeight: 700 }}>{rupees(ln.total)}</Box>
          <IconButton size="small" aria-label={`Remove item ${i + 1}`} disabled={inv.items.length === 1} onClick={() => setInv((p) => ({ ...p, items: p.items.filter((_, x) => x !== i) }))}><DeleteOutlineIcon fontSize="small" /></IconButton>
        </Box>

        <Box sx={{ display: { xs: "grid", lg: "none" }, gap: 1.25, gridTemplateColumns: "1fr 1fr 1fr" }}>
          <Box sx={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 1 }}>
            <Typography sx={{ fontWeight: 700, fontSize: 13 }}>{i + 1}.</Typography>
            <TextField size="small" fullWidth label="Item name" value={l.name} onChange={(e) => setLine(i, "name", e.target.value)} inputProps={{ maxLength: 200 }} />
            <IconButton size="small" aria-label={`Remove item ${i + 1}`} disabled={inv.items.length === 1} onClick={() => setInv((p) => ({ ...p, items: p.items.filter((_, x) => x !== i) }))}><DeleteOutlineIcon fontSize="small" /></IconButton>
          </Box>
          <TextField size="small" label="Quantity" value={l.quantity} onChange={(e) => setLine(i, "quantity", e.target.value)} inputProps={{ inputMode: "decimal" }} />
          <TextField size="small" label="Rate (₹)" value={l.price} onChange={(e) => setLine(i, "price", e.target.value)} inputProps={{ inputMode: "decimal" }} />
          <TextField size="small" label="Discount %" value={l.discountPercent} onChange={(e) => setLine(i, "discountPercent", e.target.value)} inputProps={{ inputMode: "decimal" }} />
          <TextField size="small" label="HSN/SAC" value={l.hsn} onChange={(e) => setLine(i, "hsn", e.target.value)} inputProps={{ maxLength: 8 }} error={Boolean(err(l.hsn, "hsn"))} helperText={err(l.hsn, "hsn") ? "4, 6 or 8 digits" : undefined} />
          <TextField select size="small" label="GST %" value={GST_RATES.includes(l.gstRate) ? l.gstRate : "18"} onChange={(e) => setLine(i, "gstRate", e.target.value)} disabled={kind === null}>
            {GST_RATES.map((r) => <MenuItem key={r} value={r}>{r}%</MenuItem>)}
          </TextField>
          <Box sx={{ textAlign: "right", alignSelf: "center" }}><Typography sx={{ fontSize: 11, color: "text.secondary", lineHeight: 1 }}>Total</Typography><Typography sx={{ fontWeight: 700 }}>{rupees(ln.total)}</Typography></Box>
        </Box>

        {descOn ? (
          <TextField fullWidth size="small" sx={{ mt: 1, bgcolor: "#fff" }} placeholder="Description (optional)" value={l.description} onChange={(e) => setLine(i, "description", e.target.value)} inputProps={{ maxLength: 500 }} />
        ) : (
          <AddLink onClick={() => reveal(`line${i}.desc`)}>Add Description</AddLink>
        )}
      </Box>
    );
  };

  const optional = (key: string, value: string, label: string, node: React.ReactNode) => (has(key, value) ? node : <DashedButton onClick={() => reveal(key)}>{label}</DashedButton>);

  const stepper = (
    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1.5, mb: 2, flexWrap: "wrap" }}>
      {[{ n: 1, label: "Add invoice details" }, { n: 2, label: "Design & download" }].map((s, i) => (
        <React.Fragment key={s.n}>
          {i > 0 && <Typography sx={{ color: "#999" }}>›</Typography>}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, opacity: view === s.n ? 1 : 0.55 }}>
            <Box sx={{ width: 24, height: 24, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 13, fontWeight: 700, bgcolor: view === s.n ? GREEN : "transparent", color: view === s.n ? "#fff" : "#555", border: view === s.n ? "none" : "1px solid #888" }}>{s.n}</Box>
            <Typography sx={{ fontWeight: view === s.n ? 700 : 500, fontSize: 15 }}>{s.label}</Typography>
          </Box>
        </React.Fragment>
      ))}
    </Box>
  );

  return (
    <Box className={f.root} sx={{ bgcolor: "#fff", minHeight: "100vh" }}>
      <Box component="header" sx={{ bgcolor: "rgba(255,255,255,.96)", backdropFilter: "blur(8px)", borderBottom: "1px solid #E3EEE3", boxShadow: "0 2px 12px rgba(24,124,25,.08)", px: { xs: 1.5, md: 4 }, py: 1, display: "flex", alignItems: "center", gap: { xs: 1, md: 2 }, position: "sticky", top: 0, zIndex: 10 }}>
        <MuiLink href="/" underline="none" aria-label="BizBooks home" className={f.heading} sx={{ display: "flex", alignItems: "center", gap: { xs: 0.75, sm: 1.25 }, color: "#1E293B", fontSize: { xs: 20, sm: 24 }, whiteSpace: "nowrap", flexShrink: 0 }}>
          <LogoMark size={36} />
          BizBooks
        </MuiLink>
        <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 0.5, ml: 2, fontSize: 14, fontWeight: 600 }}>
          <Box sx={{ px: 1.5, py: 0.75, borderRadius: 99, bgcolor: "#EAF5EA", color: GREEN }}>{variant.docTitle ? variant.toolName : "Free invoice generator"}</Box>
          <MuiLink href="/" underline="none" sx={{ px: 1.5, py: 0.75, borderRadius: 99, color: "#4A5A4C", "&:hover": { bgcolor: "#F3F8F3" } }}>About BizBooks</MuiLink>
        </Box>
        <Box sx={{ flex: 1 }} />
        {pill && <Chip label={pill} size="small" sx={{ bgcolor: "#EAF5EA", color: GREEN, fontWeight: 700, border: "1px solid #CDE6CD", minWidth: 0, maxWidth: { xs: 128, sm: "none" }, "& .MuiChip-label": { overflow: "hidden", textOverflow: "ellipsis" } }} />}
        {mode === "visitor" && <Button size="small" variant="contained" sx={{ borderRadius: 99, px: { xs: 1.75, sm: 2.5 }, fontWeight: 700, whiteSpace: "nowrap", flexShrink: 0 }} onClick={() => { setPending(null); setAuthOpen(true); }}>Sign in</Button>}
        {(mode === "free" || mode === "main") && <Button size="small" variant="outlined" sx={{ borderRadius: 99, px: { xs: 1.75, sm: 2.5 }, fontWeight: 700, whiteSpace: "nowrap", flexShrink: 0 }} onClick={signOutFree}>Sign out</Button>}
        
      </Box>

      {/* Hero */}
      <Box sx={{ position: "relative", overflow: "hidden", color: "#fff", background: "linear-gradient(135deg, #0C4A0E 0%, #187C19 55%, #3FA34D 100%)", px: { xs: 2, md: 4 }, pt: { xs: 4, md: 7 }, pb: { xs: 9, md: 12 } }}>
        {/* soft shapes and a dotted pattern */}
        <Box aria-hidden sx={{ position: "absolute", width: 420, height: 420, borderRadius: "50%", right: -120, top: -160, background: "radial-gradient(circle, rgba(255,255,255,.18), rgba(255,255,255,0) 70%)" }} />
        <Box aria-hidden sx={{ position: "absolute", width: 360, height: 360, borderRadius: "50%", left: -140, bottom: -180, background: "radial-gradient(circle, rgba(196,237,83,.25), rgba(196,237,83,0) 70%)" }} />
        <Box aria-hidden sx={{ position: "absolute", inset: 0, opacity: 0.12, backgroundImage: "radial-gradient(#fff 1px, transparent 1.5px)", backgroundSize: "22px 22px" }} />

        <Box sx={{ position: "relative", maxWidth: 1120, mx: "auto", display: "grid", gridTemplateColumns: { xs: "1fr", md: "1.1fr 0.9fr" }, gap: { xs: 4, md: 6 }, alignItems: "center" }}>
          <Box sx={{ textAlign: { xs: "center", md: "left" } }}>
            <Chip label="100% free · no card needed" size="small" sx={{ bgcolor: "rgba(255,255,255,.18)", color: "#fff", fontWeight: 600, mb: 2 }} />
            <Typography component="h1" className={f.heading} sx={{ fontSize: { xs: 32, md: 50 }, fontWeight: 800, lineHeight: 1.12 }}>
              {variant.h1} <Box component="span" sx={{ color: "#C4ED53" }}>{variant.h1Accent}</Box>
            </Typography>
            <Typography sx={{ fontSize: { xs: 15, md: 18 }, opacity: 0.95, maxWidth: 560, mt: 2, mx: { xs: "auto", md: 0 } }}>
              {variant.lead}
            </Typography>
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", justifyContent: { xs: "center", md: "flex-start" }, mt: 2.5 }}>
              {["GST ready", "Amount in words", "3 templates", "PDF in seconds"].map((f) => (
                <Box key={f} sx={{ display: "flex", alignItems: "center", gap: 0.5, bgcolor: "rgba(255,255,255,.14)", border: "1px solid rgba(255,255,255,.25)", borderRadius: 99, px: 1.5, py: 0.5, fontSize: 13, fontWeight: 600 }}>
                  <CheckCircleOutlineIcon sx={{ fontSize: 16, color: "#C4ED53" }} /> {f}
                </Box>
              ))}
            </Box>
            <Button variant="contained" size="large" sx={{ mt: 3.5, bgcolor: "#C4ED53", color: "#0C3D0E", fontWeight: 800, px: 4, boxShadow: "0 6px 18px rgba(0,0,0,.25)", "&:hover": { bgcolor: "#D5F57E" } }} onClick={() => formTop.current?.scrollIntoView({ behavior: "smooth" })}>{variant.cta}</Button>
            <Typography sx={{ fontSize: 13, opacity: 0.85, mt: 1.5 }}>3 free {variant.docTitle ? "documents" : "invoices"} with a free account · Made by Abielan Tech</Typography>
          </Box>

          {/* a small invoice drawn in CSS */}
          <Box aria-hidden sx={{ position: "relative", display: { xs: "none", md: "block" }, height: 360 }}>
            <Box sx={{ position: "absolute", right: 20, top: 0, width: 300, bgcolor: "#fff", color: "#1E293B", borderRadius: 2, p: 2.5, transform: "rotate(3deg)", boxShadow: "0 24px 50px rgba(0,0,0,.35)" }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
                <Typography sx={{ fontWeight: 800, color: GREEN, letterSpacing: 1 }}>{(variant.docTitle || "Invoice").toUpperCase()}</Typography>
                <Typography sx={{ fontSize: 11, color: "#777" }}>INV-0001</Typography>
              </Box>
              <Box sx={{ height: 3, bgcolor: GREEN, mb: 1.5 }} />
              <Box sx={{ display: "flex", gap: 1, mb: 1.5 }}>
                {[0, 1].map((i) => <Box key={i} sx={{ flex: 1, bgcolor: "#F3F8F3", borderRadius: 1, p: 1 }}><Box sx={{ height: 5, width: "50%", bgcolor: GREEN, opacity: 0.6, mb: 0.75, borderRadius: 1 }} /><Box sx={{ height: 5, bgcolor: "#D7DED7", mb: 0.5, borderRadius: 1 }} /><Box sx={{ height: 5, width: "70%", bgcolor: "#D7DED7", borderRadius: 1 }} /></Box>)}
              </Box>
              {[["Website design", "₹25,000"], ["Hosting (1 yr)", "₹4,000"]].map((r) => (
                <Box key={r[0]} sx={{ display: "flex", justifyContent: "space-between", fontSize: 12, py: 0.75, borderBottom: "1px solid #EEE" }}><span>{r[0]}</span><b>{r[1]}</b></Box>
              ))}
              <Box sx={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#666", mt: 1 }}><span>CGST + SGST (18%)</span><span>₹5,220</span></Box>
              <Box sx={{ display: "flex", justifyContent: "space-between", bgcolor: GREEN, color: "#fff", borderRadius: 1, px: 1.25, py: 0.9, mt: 1, fontWeight: 800 }}><span>Total</span><span>₹34,220</span></Box>
            </Box>
            <Box sx={{ position: "absolute", left: 0, bottom: 36, bgcolor: "#fff", color: "#1E293B", borderRadius: 2, px: 2, py: 1.25, display: "flex", alignItems: "center", gap: 1.25, transform: "rotate(-4deg)", boxShadow: "0 14px 30px rgba(0,0,0,.3)" }}>
              <CheckCircleOutlineIcon sx={{ color: GREEN }} />
              <Box><Typography sx={{ fontSize: 11, color: "#777", lineHeight: 1.1 }}>PDF ready</Typography><Typography sx={{ fontSize: 14, fontWeight: 800, lineHeight: 1.2 }}>Invoice-0001.pdf</Typography></Box>
            </Box>
            <Box sx={{ position: "absolute", right: 0, bottom: 0, bgcolor: "#C4ED53", color: "#0C3D0E", borderRadius: 99, px: 2, py: 0.75, fontWeight: 800, fontSize: 13, transform: "rotate(-2deg)", boxShadow: "0 8px 20px rgba(0,0,0,.25)" }}>Thirty-Four Thousand Two Hundred Twenty Only</Box>
          </Box>
        </Box>

        {/* curved edge into the white page */}
        <Box component="svg" aria-hidden viewBox="0 0 1440 80" preserveAspectRatio="none" sx={{ position: "absolute", left: 0, bottom: -1, width: "100%", height: { xs: 34, md: 64 }, display: "block" }}>
          <path d="M0,40 C240,90 480,0 720,30 C960,60 1200,90 1440,35 L1440,80 L0,80 Z" fill="#ffffff" />
        </Box>
      </Box>

      <Box ref={formTop} sx={{ maxWidth: 1120, mx: "auto", px: { xs: 1.5, md: 3 }, py: { xs: 3, md: 4 }, scrollMarginTop: 70 }}>
        <Typography component="h2" className={f.heading} sx={{ textAlign: "center", fontSize: { xs: 22, md: 30 }, fontWeight: 600, mb: 2 }}>{variant.toolName} <Typography component="span" sx={{ color: "text.secondary", fontSize: { xs: 14, md: 18 }, fontWeight: 400 }}>(add details, choose a look, download)</Typography></Typography>
        {stepper}

        {mode === "free" && usage && usage.remaining === 0 && !serverCounted && (
          <Alert severity="warning" sx={{ mb: 2 }} action={<Button color="inherit" size="small" href="/organisation">Sign up for BizBooks</Button>}>
            You have used your 3 free invoices. To keep invoicing, sign up for the full BizBooks app.
          </Alert>
        )}

        {view === 1 && (
          <Box sx={{ border: "1px solid #E3E8E3", borderRadius: 2, boxShadow: "0 2px 10px rgba(0,0,0,.05)", p: { xs: 1.5, sm: 3, md: 4 } }}>
            <Box sx={{ textAlign: "center", mb: 2 }}>
              <TextField variant="standard" value={inv.title} onChange={(e) => set("title", e.target.value)} inputProps={{ maxLength: 40, "aria-label": "Invoice title", style: { textAlign: "center", fontSize: 30, color: "#777" } }} sx={{ maxWidth: 360 }} />
              <Typography sx={{ fontSize: 12, color: "text.secondary" }}>You can rename the title (for example "Tax Invoice" or "Proforma Invoice")</Typography>
            </Box>

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(0,1fr) 260px" }, gap: 3, mb: 3 }}>
              <Box sx={{ display: "grid", gap: 1.5, maxWidth: 420 }}>
                <TextField variant="standard" label="Invoice No." required value={inv.invoiceNumber} onChange={(e) => set("invoiceNumber", e.target.value)} inputProps={{ maxLength: 40 }} error={showErrors && !inv.invoiceNumber.trim()} helperText={showErrors && !inv.invoiceNumber.trim() ? "Required" : undefined} />
                <TextField variant="standard" type="date" label="Invoice Date" required InputLabelProps={{ shrink: true }} value={inv.invoiceDate} onChange={(e) => set("invoiceDate", e.target.value)} />
                <TextField variant="standard" type="date" label="Due Date" InputLabelProps={{ shrink: true }} value={inv.dueDate} onChange={(e) => set("dueDate", e.target.value)} />
              </Box>
              <Box>
                <Box component="label" sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 0.5, border: "2px dashed #B7C7B7", borderRadius: 2, minHeight: 120, cursor: "pointer", color: "text.secondary", bgcolor: "#FAFCFA", p: 1, textAlign: "center", "&:hover": { bgcolor: SOFT } }}>
                  {inv.logo ? <img src={inv.logo} alt="Your logo" style={{ maxHeight: 90, maxWidth: 220 }} /> : <><AddPhotoAlternateOutlinedIcon /><Typography sx={{ fontSize: 14, fontWeight: 600 }}>Add Business Logo</Typography><Typography sx={{ fontSize: 11 }}>PNG or JPG, up to 150 KB</Typography></>}
                  <input hidden type="file" accept="image/png,image/jpeg" onChange={(e) => { pickImage("logo", e.target.files?.[0]); e.target.value = ""; }} />
                </Box>
                {inv.logo && <Box sx={{ textAlign: "center" }}><Button size="small" onClick={() => set("logo", "")}>Remove logo</Button></Box>}
              </Box>
            </Box>

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2, mb: 3 }}>
              {partyPanel("seller")}
              {partyPanel("buyer")}
            </Box>

            <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "flex-start", mb: 2 }}>
              <TextField select size="small" label="GST" value={inv.gstMode} onChange={(e) => set("gstMode", e.target.value as Invoice["gstMode"])} sx={{ minWidth: 260 }}
                helperText={kind === null ? "No GST on this invoice" : kind ? "CGST + SGST (same state)" : "IGST (different states)"}>
                <MenuItem value="auto">Automatic from the two states</MenuItem>
                <MenuItem value="intra">CGST + SGST (same state)</MenuItem>
                <MenuItem value="inter">IGST (different states)</MenuItem>
                <MenuItem value="none">No GST</MenuItem>
              </TextField>
              <TextField size="small" label="Currency" value="Indian Rupee (INR, ₹)" disabled sx={{ minWidth: 220 }} />
            </Box>

            <Box sx={{ display: { xs: "none", lg: "grid" }, gridTemplateColumns: TABLE, gap: 1, bgcolor: GREEN, borderRadius: "8px 8px 0 0", px: 0, py: 1, alignItems: "center", "& > div": { px: 0.5 } }}>
              {head("Item", true)}{head("HSN/SAC")}{head("GST rate")}{head("Qty")}{head("Rate")}{head("Disc.")}{head("Amount")}{head(kind === false ? "IGST" : "CGST+SGST")}{head("Total")}<Box />
            </Box>
            <Box sx={{ border: { lg: "1px solid #E3E8E3" }, borderTop: 0, px: { lg: 0.5 } }}>
              {inv.items.map(lineRow)}
            </Box>
            <Box sx={{ mt: 1.5 }}>
              <DashedButton onClick={() => setInv((p) => ({ ...p, items: [...p.items, emptyLine()] }))} disabled={inv.items.length >= MAX_LINES}>Add New Line</DashedButton>
              {showErrors && !inv.items.some((l) => l.name.trim() && Number(l.quantity) > 0) && <Typography sx={{ color: "error.main", fontSize: 12, mt: 0.5 }}>Add at least one item with a name and quantity.</Typography>}
            </Box>

            {/* Totals */}
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 340px" }, gap: 3, mt: 3, alignItems: "start" }}>
              <Box sx={{ display: "grid", gap: 1.5 }}>
                {optional("terms", inv.terms, "Add Terms & Conditions", <TextField multiline minRows={3} fullWidth label="Terms & conditions" value={inv.terms} onChange={(e) => set("terms", e.target.value)} inputProps={{ maxLength: 2000 }} />)}
                {optional("notes", inv.notes, "Add Notes", <TextField multiline minRows={3} fullWidth label="Notes" value={inv.notes} onChange={(e) => set("notes", e.target.value)} inputProps={{ maxLength: 1500 }} />)}
                {optional("bank", Object.values(inv.bank).join(""), "Add Bank Details", (
                  <Box sx={{ bgcolor: SOFT, borderRadius: 2, p: 2, display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
                    <Typography sx={{ fontWeight: 700, gridColumn: "1 / -1" }}>Bank details</Typography>
                    <TextField label="Account holder" value={inv.bank.accountName} onChange={(e) => setBank("accountName", e.target.value)} inputProps={{ maxLength: 100 }} {...fp(inv.bank.accountName, "accountName")} />
                    <TextField label="Bank name" value={inv.bank.bankName} onChange={(e) => setBank("bankName", e.target.value)} inputProps={{ maxLength: 100 }} {...fp(inv.bank.bankName, "bankName")} />
                    <TextField label="Account number" value={inv.bank.accountNumber} onChange={(e) => setBank("accountNumber", e.target.value)} inputProps={{ maxLength: 18 }} {...fp(inv.bank.accountNumber, "accountNumber")} />
                    <TextField label="IFSC" value={inv.bank.ifsc} onChange={(e) => setBank("ifsc", e.target.value.toUpperCase())} inputProps={{ maxLength: 11 }} {...fp(inv.bank.ifsc, "ifsc")} />
                    <TextField label="UPI ID (optional)" value={inv.bank.upi} onChange={(e) => setBank("upi", e.target.value)} inputProps={{ maxLength: 80 }} {...fp(inv.bank.upi, "upi")} />
                  </Box>
                ))}
                {inv.signature ? (
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                    <img src={inv.signature} alt="Your signature" style={{ maxHeight: 50, maxWidth: 140, border: "1px solid #ddd", borderRadius: 6 }} />
                    <Button size="small" onClick={() => set("signature", "")}>Remove signature</Button>
                  </Box>
                ) : (
                  <Button component="label" fullWidth startIcon={<AddIcon fontSize="small" />} sx={{ border: "1px dashed #B7C7B7", color: "#333", textTransform: "none", fontWeight: 600, py: 1, "&:hover": { bgcolor: SOFT } }}>
                    Add Signature
                    <input hidden type="file" accept="image/png,image/jpeg" onChange={(e) => { pickImage("signature", e.target.files?.[0]); e.target.value = ""; }} />
                  </Button>
                )}
              </Box>

              <Box sx={{ bgcolor: SOFT, borderRadius: 2, p: 2 }}>
                {[
                  ["Amount", rupees(t.gross), true],
                  ["Discount", "−" + rupees(t.discount), t.discount > 0],
                  ["CGST", rupees(t.cgst), kind === true],
                  ["SGST", rupees(t.sgst), kind === true],
                  ["IGST", rupees(t.igst), kind === false],
                ].filter((r) => r[2]).map((r, i) => (
                  <Box key={i} sx={{ display: "flex", justifyContent: "space-between", fontSize: 14, py: 0.4 }}><span>{r[0] as string}</span><span>{r[1] as string}</span></Box>
                ))}
                {inv.extraCharges.map((c, i) => (
                  <Box key={i} sx={{ display: "grid", gridTemplateColumns: "1fr 110px auto", gap: 1, my: 0.75, alignItems: "center" }}>
                    <TextField size="small" placeholder="Extra charge (e.g. Shipping)" value={c.label} onChange={(e) => setInv((p) => ({ ...p, extraCharges: p.extraCharges.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)) }))} inputProps={{ maxLength: 60 }} sx={{ bgcolor: "#fff" }} />
                    <TextField size="small" placeholder="₹ 0" value={c.amount} onChange={(e) => setInv((p) => ({ ...p, extraCharges: p.extraCharges.map((x, k) => (k === i ? { ...x, amount: e.target.value } : x)) }))} inputProps={{ inputMode: "decimal" }} sx={{ bgcolor: "#fff" }} />
                    <IconButton size="small" aria-label="Remove charge" onClick={() => setInv((p) => ({ ...p, extraCharges: p.extraCharges.filter((_, k) => k !== i) }))}><DeleteOutlineIcon fontSize="small" /></IconButton>
                  </Box>
                ))}
                {(has("extraDiscount", inv.discountAmount)) && (
                  <Box sx={{ display: "grid", gridTemplateColumns: "1fr 110px", gap: 1, my: 0.75, alignItems: "center" }}>
                    <Typography sx={{ fontSize: 14 }}>Extra discount</Typography>
                    <TextField size="small" placeholder="₹ 0" value={inv.discountAmount} onChange={(e) => set("discountAmount", e.target.value)} inputProps={{ inputMode: "decimal" }} sx={{ bgcolor: "#fff" }} />
                  </Box>
                )}
                <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap" }}>
                  <AddLink onClick={() => setInv((p) => ({ ...p, extraCharges: [...p.extraCharges, { label: "", amount: "" }] }))} disabled={inv.extraCharges.length >= MAX_EXTRA}>Add Extra Charge</AddLink>
                  {!has("extraDiscount", inv.discountAmount) && <AddLink onClick={() => reveal("extraDiscount")}>Add Discount</AddLink>}
                </Box>
                {t.roundOff !== 0 && <Box sx={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "text.secondary" }}><span>Round off</span><span>{(t.roundOff < 0 ? "−" : "") + rupees(Math.abs(t.roundOff))}</span></Box>}
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderTop: "1px solid #CFDACF", mt: 1, pt: 1 }}>
                  <Typography sx={{ fontSize: 20, fontWeight: 700 }}>Total <Typography component="span" sx={{ fontSize: 14 }}>(INR)</Typography></Typography>
                  <Typography sx={{ fontSize: 22, fontWeight: 700 }}>{rupees(t.total)}</Typography>
                </Box>
                <Typography sx={{ fontSize: 12, color: "text.secondary", mt: 0.5 }}>{amountInWords(t.total)}</Typography>
                <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13, marginTop: 8 }}>
                  <input type="checkbox" checked={inv.roundOff} onChange={(e) => set("roundOff", e.target.checked)} /> Round off to whole rupees
                </label>
              </Box>
            </Box>

            <Box sx={{ borderTop: "1px solid #E3E8E3", mt: 3, pt: 3 }}>
              <DesignPicker inv={inv} set={set} />
            </Box>

            {showErrors && problemText && <Alert severity="error" sx={{ mt: 2 }}>{problemText}</Alert>}
            <Box sx={{ textAlign: "center", mt: 3 }}>
              <Button variant="contained" size="large" disabled={mode === "loading"} onClick={() => gate("preview")} sx={{ minWidth: 260, fontWeight: 700 }}>Continue: preview &amp; download</Button>
              {mode === "visitor" && <Typography sx={{ fontSize: 12, color: "text.secondary", mt: 1 }}><LockOutlinedIcon sx={{ fontSize: 13, verticalAlign: "-2px" }} /> You'll be asked to sign in or create a free account (email and password only).</Typography>}
              <Box><Button size="small" sx={{ mt: 1 }} onClick={() => startNew()}>Start a new invoice</Button></Box>
            </Box>
          </Box>
        )}

        {view === 2 && (
          <Box sx={{ border: "1px solid #E3E8E3", borderRadius: 2, boxShadow: "0 2px 10px rgba(0,0,0,.05)", p: { xs: 1.5, sm: 3 } }}>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(0,1fr) 300px" }, gap: 3, alignItems: "start" }}>
              <Box ref={previewWrap} sx={{ bgcolor: "#EEF1EE", borderRadius: 2, p: { xs: 1, sm: 2 }, overflow: "hidden", minHeight: 300 }}>
                {previewVisible ? (
                  <Box sx={{ width: DOC_WIDTH * scale, mx: "auto", boxShadow: "0 1px 6px rgba(0,0,0,.2)" }}>
                    {/* zoom shrinks the layout box too, so the page needs no height tricks */}
                    <div style={{ zoom: scale, width: DOC_WIDTH }}>
                      <InvoiceDocument invoice={inv} />
                    </div>
                  </Box>
                ) : (
                  <Box sx={{ textAlign: "center", py: 6 }}>
                    <Skeleton variant="rounded" height={220} sx={{ maxWidth: 420, mx: "auto", mb: 2 }} animation={false} />
                    <LockOutlinedIcon sx={{ fontSize: 34, color: GREEN }} />
                    <Typography sx={{ fontWeight: 700, mt: 1 }}>Sign in to see your invoice</Typography>
                    <Button variant="contained" sx={{ mt: 1.5 }} onClick={() => { setPending("preview"); setAuthOpen(true); }}>Sign in or create a free account</Button>
                  </Box>
                )}
              </Box>
              <Box sx={{ display: "grid", gap: 2 }}>
                <DesignPicker inv={inv} set={set} />
                <Box sx={{ display: "grid", gap: 1, borderTop: "1px solid #E3E8E3", pt: 2 }}>
                  <Button variant="contained" size="large" disabled={busy || mode === "loading"} onClick={() => gate("download")} sx={{ fontWeight: 700 }}>{busy ? "Preparing…" : "Download PDF"}</Button>
                  {mode === "free" && usage && <Typography sx={{ fontSize: 12, color: "text.secondary" }}>The first download of an invoice uses one of your free invoices ({usage.remaining} of {usage.limit} left). Once downloaded, an invoice is saved and cannot be changed; downloading it again is free.</Typography>}
                  {mode === "main" && <Typography sx={{ fontSize: 12, color: "text.secondary" }}>You're signed in to BizBooks: no limit. This invoice is not saved to your books.</Typography>}
                  {locked ? <Button onClick={() => startNew(true)}>+ Create a new invoice</Button> : <Button onClick={() => { setStep(1); toTop(); }}>← Edit details</Button>}
                </Box>
              </Box>
            </Box>
          </Box>
        )}

        {mode === "free" && (
          <Box sx={{ mt: 4 }}>
            <Typography component="h2" className={f.heading} sx={{ fontSize: { xs: 22, md: 28 }, mb: 0.5 }}>My invoices</Typography>
            <Typography sx={{ fontSize: 13, color: "text.secondary", mb: 2 }}>Invoices you download are kept here, so you can view and download them again any time. They cannot be edited or deleted, and downloading one again does not use another free invoice.</Typography>
            {saved.length === 0 ? (
              <Box sx={{ border: "1px dashed #BFD8BF", borderRadius: 2, p: 3, textAlign: "center", color: "text.secondary", fontSize: 14 }}>Nothing here yet. Fill in the invoice above and press “Download PDF”: it will be kept here.</Box>
            ) : (
              <Box sx={{ display: "grid", gap: 1.25 }}>
                {saved.map((s) => (
                  <Box key={s.id} sx={{ border: s.id === serverId ? "1.5px solid " + GREEN : "1px solid #E3E8E3", borderRadius: 2, p: 1.5, display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap", bgcolor: s.id === serverId ? "#F3F9F3" : "#fff" }}>
                    <Box sx={{ flex: "1 1 200px", minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.number || "Invoice"}{s.client_name ? ` · ${s.client_name}` : ""}</Typography>
                      <Typography sx={{ fontSize: 12, color: "text.secondary" }}>Updated {new Date(s.updated_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</Typography>
                    </Box>
                    <Typography sx={{ fontWeight: 700 }}>{rupees(s.total_paise)}</Typography>
                    <Chip size="small" label={s.counted ? "Downloaded" : "Saved"} sx={{ bgcolor: s.counted ? "#EAF5EA" : "#F1F3F1", color: s.counted ? GREEN : "#555", fontWeight: 600 }} />
                    <Box sx={{ display: "flex", gap: 0.5, alignItems: "center" }}>
                      <Button size="small" disabled={busy} onClick={() => openSaved(s.id, false)}>View</Button>
                      <Button size="small" variant="contained" disabled={busy} onClick={() => openSaved(s.id, true)}>Download</Button>
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </Box>
        )}

        {children}

        <Typography sx={{ fontSize: 12, color: "text.secondary", lineHeight: 1.7, mt: 3 }}>
          <b>Privacy:</b> what you type stays in this browser until you sign in and download. Then the invoice you download is saved on our server under your free account (email, a one-way password hash, and the invoice details you entered) so you can come back to it. We keep your email address (as an irreversible code) and how many free invoices it used, even if the account is later closed, so the 3 free invoices can't be reset. We don't sell your data. See the <MuiLink href="/legal/privacy">Privacy Policy</MuiLink> and <MuiLink href="/legal/terms">Terms</MuiLink>.
          {mode === "free" && (
            <> You can <MuiLink component="button" type="button" onClick={downloadMyData} sx={{ verticalAlign: "baseline", fontSize: 12 }}>download your data</MuiLink>. To close your account{SUPPORT_EMAIL ? <>, write to <MuiLink href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</MuiLink></> : ", write to the support address shown in the app"}.</>
          )}
        </Typography>

        <Box component="footer" sx={{ textAlign: "center", color: "#6c718a", fontSize: 12, py: 2 }}>
          Powered by <MuiLink href="https://www.abielan.in" target="_blank" rel="noopener noreferrer" underline="hover" sx={{ fontWeight: 600 }}>Abielan Tech</MuiLink>
          {" · "}<MuiLink href="/legal/terms" color="inherit" underline="hover">Terms</MuiLink>{" · "}<MuiLink href="/legal/privacy" color="inherit" underline="hover">Privacy</MuiLink>
        </Box>
      </Box>

      <AuthDialog open={authOpen} onClose={() => { setAuthOpen(false); setPending(null); }} onSignedIn={signedIn} onBizBooksSignedIn={bizbooksSignedIn} />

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
