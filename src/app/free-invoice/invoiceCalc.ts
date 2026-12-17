// The free invoice generator's data shape and money sums (integer paise, so the page, the preview,
// the PDF and the server all agree to the paisa). The server (helpers/freeInvoice.js) repeats the sums.

export type Party = { name: string; address: string; city: string; state: string; pincode: string; gstin: string; pan: string; email: string; phone: string };
export type Line = { name: string; description: string; hsn: string; quantity: string; price: string; discountPercent: string; gstRate: string };
export type Extra = { label: string; amount: string };
export type Invoice = {
  template: "classic" | "modern" | "minimal";
  color: string;
  title: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  seller: Party;
  buyer: Party;
  gstMode: "auto" | "intra" | "inter" | "none";
  items: Line[];
  extraCharges: Extra[];
  discountAmount: string;
  roundOff: boolean;
  notes: string;
  terms: string;
  bank: { accountName: string; bankName: string; accountNumber: string; ifsc: string; upi: string };
  logo: string;
  signature: string;
};

export const MAX_LINES = 50;
export const MAX_EXTRA = 5;
export const BRAND_GREEN = "#187C19";
export const COLORS = [BRAND_GREEN, "#1565C0", "#C62828", "#6A1B9A", "#37474F", "#E65100"];
export const GST_RATES = ["0", "3", "5", "12", "18", "28"];
export const STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

const emptyParty = (): Party => ({ name: "", address: "", city: "", state: "", pincode: "", gstin: "", pan: "", email: "", phone: "" });
export const emptyLine = (): Line => ({ name: "", description: "", hsn: "", quantity: "1", price: "", discountPercent: "", gstRate: "18" });
const isoToday = (plusDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + plusDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const newInvoice = (): Invoice => ({
  template: "classic",
  color: BRAND_GREEN,
  title: "Invoice",
  invoiceNumber: "INV-0001",
  invoiceDate: isoToday(),
  dueDate: isoToday(15),
  seller: emptyParty(),
  buyer: emptyParty(),
  gstMode: "auto",
  items: [emptyLine()],
  extraCharges: [],
  discountAmount: "",
  roundOff: true,
  notes: "",
  terms: "",
  bank: { accountName: "", bankName: "", accountNumber: "", ifsc: "", upi: "" },
  logo: "",
  signature: "",
});

// Reads a saved draft defensively: anything missing or of the wrong kind falls back to the default.
export const reviveInvoice = (raw: any): Invoice => {
  const base = newInvoice();
  if (!raw || typeof raw !== "object") return base;
  const str = (v: any, d = "") => (typeof v === "string" ? v : typeof v === "number" ? String(v) : d);
  const party = (p: any, d: Party): Party => Object.fromEntries(Object.keys(d).map((k) => [k, str(p?.[k])])) as Party;
  const items = Array.isArray(raw.items) && raw.items.length ? raw.items.slice(0, MAX_LINES) : base.items;
  return {
    ...base,
    template: ["classic", "modern", "minimal"].includes(raw.template) ? raw.template : base.template,
    color: /^#[0-9A-Fa-f]{6}$/.test(str(raw.color)) ? raw.color : base.color,
    title: str(raw.title, base.title),
    invoiceNumber: str(raw.invoiceNumber, base.invoiceNumber),
    invoiceDate: str(raw.invoiceDate, base.invoiceDate),
    dueDate: str(raw.dueDate, base.dueDate),
    seller: party(raw.seller, base.seller),
    buyer: party(raw.buyer, base.buyer),
    gstMode: ["auto", "intra", "inter", "none"].includes(raw.gstMode) ? raw.gstMode : "auto",
    items: items.map((it: any) => ({ name: str(it?.name), description: str(it?.description), hsn: str(it?.hsn), quantity: str(it?.quantity), price: str(it?.price), discountPercent: str(it?.discountPercent), gstRate: str(it?.gstRate, "18") })),
    extraCharges: (Array.isArray(raw.extraCharges) ? raw.extraCharges : []).slice(0, MAX_EXTRA).map((c: any) => ({ label: str(c?.label), amount: str(c?.amount) })),
    discountAmount: str(raw.discountAmount),
    roundOff: raw.roundOff !== false,
    notes: str(raw.notes),
    terms: str(raw.terms),
    bank: { accountName: str(raw.bank?.accountName), bankName: str(raw.bank?.bankName), accountNumber: str(raw.bank?.accountNumber), ifsc: str(raw.bank?.ifsc), upi: str(raw.bank?.upi) },
    logo: /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(str(raw.logo)) ? raw.logo : "",
    signature: /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(str(raw.signature)) ? raw.signature : "",
  };
};

const n = (v: string) => {
  const x = Number(String(v ?? "").replace(/,/g, ""));
  return Number.isFinite(x) ? x : 0;
};
const paise = (rupees: string) => Math.round(n(rupees) * 100);

// true: same state (CGST+SGST), false: another state (IGST), null: no GST.
export const taxKind = (d: Invoice): boolean | null => {
  if (d.gstMode === "none") return null;
  if (d.gstMode === "intra") return true;
  if (d.gstMode === "inter") return false;
  const a = d.seller.state.trim().toLowerCase();
  const b = d.buyer.state.trim().toLowerCase();
  return a && b ? a === b : true;
};

export type Totals = {
  lines: { gross: number; discount: number; taxable: number; cgst: number; sgst: number; igst: number; total: number }[];
  gross: number; discount: number; taxable: number; cgst: number; sgst: number; igst: number; extra: number; extraDiscount: number; roundOff: number; total: number;
};
export const totals = (d: Invoice): Totals => {
  const intra = taxKind(d);
  let gross = 0, discount = 0, taxable = 0, cgst = 0, sgst = 0, igst = 0;
  const lines = d.items.map((it) => {
    const g = Math.round(n(it.quantity) * n(it.price) * 100);
    const disc = Math.round((g * n(it.discountPercent)) / 100);
    const net = g - disc;
    const tax = intra === null ? 0 : Math.round((net * n(it.gstRate)) / 100);
    const c = intra === true ? Math.floor(tax / 2) : 0;
    const s = intra === true ? tax - c : 0;
    const ig = intra === false ? tax : 0;
    gross += g; discount += disc; taxable += net; cgst += c; sgst += s; igst += ig;
    return { gross: g, discount: disc, taxable: net, cgst: c, sgst: s, igst: ig, total: net + c + s + ig };
  });
  const extra = d.extraCharges.reduce((a, c) => a + paise(c.amount), 0);
  const extraDiscount = paise(d.discountAmount);
  const before = taxable + cgst + sgst + igst + extra - extraDiscount;
  const rounded = d.roundOff ? Math.round(before / 100) * 100 : before;
  return { lines, gross, discount, taxable, cgst, sgst, igst, extra, extraDiscount, roundOff: rounded - before, total: Math.max(0, rounded) };
};

export const rupees = (p: number) => "₹" + (p / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const below100 = (x: number) => (x < 20 ? ONES[x] : TENS[Math.floor(x / 10)] + (x % 10 ? " " + ONES[x % 10] : ""));
const below1000 = (x: number) => (x >= 100 ? ONES[Math.floor(x / 100)] + " Hundred" + (x % 100 ? " " + below100(x % 100) : "") : below100(x));
// Indian grouping: crore, lakh, thousand.
const words = (x: number): string => {
  if (x === 0) return "Zero";
  const parts: string[] = [];
  let r = x;
  for (const [unit, name] of [[1e7, "Crore"], [1e5, "Lakh"], [1e3, "Thousand"]] as [number, string][]) {
    if (r >= unit) {
      const q = Math.floor(r / unit);
      parts.push((q >= 100 && unit === 1e7 ? words(q) : below1000(q)) + " " + name);
      r %= unit;
    }
  }
  if (r) parts.push(below1000(r));
  return parts.join(" ");
};
// "Rupees One Lakh Twenty Three Thousand And Fifty Paise Only"
export const amountInWords = (totalPaise: number): string => {
  const p = Math.max(0, Math.round(totalPaise));
  const r = Math.floor(p / 100);
  const ps = p % 100;
  const rs = `Rupees ${words(r)}`;
  return ps ? `${rs} And ${below100(ps)} Paise Only` : `${rs} Only`;
};
