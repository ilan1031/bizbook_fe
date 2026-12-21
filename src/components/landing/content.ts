// Text for the public landing page (src/app/page.tsx).
//
// Entries marked `placeholder: true` are waiting for real pricing and ratings
// from the BizBooks team.

export const SIGN_IN = "/organisation/login";
export const SIGN_UP = "/organisation";

export const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "For teams", href: "#teams" },
  { label: "Free invoice generator", href: "/free-invoice" },
];

export type IconName =
  | "invoice"
  | "cart"
  | "box"
  | "bank"
  | "people"
  | "file"
  | "shield"
  | "portal"
  | "chart";

export const HIGHLIGHTS: { label: string; icon: IconName }[] = [
  { label: "GST invoices", icon: "invoice" },
  { label: "Quotes & sales orders", icon: "invoice" },
  { label: "Purchases & bills", icon: "cart" },
  { label: "Inventory", icon: "box" },
  { label: "Banking", icon: "bank" },
  { label: "Payroll: PF, ESI, PT", icon: "people" },
  { label: "GST returns", icon: "file" },
  { label: "E-invoice", icon: "file" },
  { label: "E-way bill", icon: "file" },
  { label: "Customer portal", icon: "portal" },
  { label: "Team roles", icon: "people" },
  { label: "Reports", icon: "chart" },
];

export const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "invoice",
    title: "GST Invoices & Quotes",
    text: "Send quotes, turn them into GST invoices, and let CGST, SGST or IGST work itself out.",
  },
  {
    icon: "cart",
    title: "Purchases & Bills",
    text: "Record purchase orders, vendor bills and expenses, and see what you owe and when.",
  },
  {
    icon: "box",
    title: "Inventory",
    text: "Track stock for every item, in your own units of measure, with stock value on demand.",
  },
  {
    icon: "bank",
    title: "Banking",
    text: "Record receipts, payments and cheques, and let bank rules sort routine entries.",
  },
  {
    icon: "people",
    title: "Payroll with PF, ESI & PT",
    text: "Run payroll for your team with PF, ESI and professional tax deductions worked out.",
  },
  {
    icon: "file",
    title: "GST Returns & E-way Bills",
    text: "Prepare GST return drafts, e-invoice and e-way bill files from your own records.",
  },
];

export const STEPS = [
  {
    title: "From quote to paid invoice, faster",
    text: "Send quotes, convert them to invoices in a click, and share them with customers through their own portal.",
    checks: ["Quotes, sales orders and invoices", "Customer portal for your buyers"],
  },
  {
    title: "GST that adds up on its own",
    text: "Every invoice and bill feeds your GST summary, so your returns start from your books, not a spreadsheet.",
    checks: [],
  },
  {
    title: "Reports that answer real questions",
    text: "Profit and loss, balance sheet, cash flow and aged dues, all from the same set of books.",
    checks: ["Profit & loss and balance sheet", "Aged receivables and payables"],
  },
];

export const FACTS = [
  { value: "GST", text: "CGST, SGST and IGST on every invoice, with GST summary and return reports." },
  { value: "PF · ESI · PT", text: "Statutory payroll deductions worked out for each employee, every month." },
  { value: "E-invoice", text: "E-invoice and e-way bill files prepared from your sales documents." },
];

// Waiting for real plans and prices from the BizBooks team.
export const RATING = { placeholder: true, text: "Customer rating to be added" };

export const PLANS = [
  {
    placeholder: true,
    name: "Plan name",
    text: "Plan description to be added.",
    price: "₹ —",
    period: "/month",
    features: ["GST invoices & quotes", "Purchases & inventory", "Banking & reports", "Plan limits to be added"],
    dark: false,
  },
  {
    placeholder: true,
    name: "Plan name",
    text: "Plan description to be added.",
    price: "₹ —",
    period: "/month",
    features: ["Everything in the first plan", "Payroll with PF, ESI & PT", "Team roles & customer portal", "Plan limits to be added"],
    dark: true,
  },
];

export const TEAM_FEATURES: { title: string; text: string }[] = [
  {
    title: "Team roles & permissions",
    text: "Give each person only the pages and actions they need, and change it any time.",
  },
  {
    title: "Customer portal",
    text: "Customers sign in to see their quotes and invoices, without emailing you for copies.",
  },
  {
    title: "Reports & dashboard",
    text: "See sales, dues and cash on your dashboard, and open any report from the same books.",
  },
];

export const FOOTER_COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "How it works", href: "#how-it-works" },
      { label: "For teams", href: "#teams" },
      { label: "Free invoice generator", href: "/free-invoice" },
    ],
  },
  {
    title: "Free tools",
    links: [
      { label: "Quotation maker", href: "/quotation-maker" },
      { label: "Estimate maker", href: "/estimate-maker" },
      { label: "Proforma invoice", href: "/proforma-invoice-generator" },
      { label: "Bill generator", href: "/bill-generator" },
      { label: "GST invoice format", href: "/gst-invoice-format" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", href: SIGN_IN },
      { label: "Create account", href: SIGN_UP },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of Service", href: "/legal/terms" },
      { label: "Privacy Policy", href: "/legal/privacy" },
    ],
  },
];
