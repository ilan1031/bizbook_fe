// The free document makers. Each one is the same generator as /free-invoice, opened with its own
// document title and its own explanation, so people searching for a quotation maker, a proforma
// invoice or a bill generator land on a page about exactly that.
//
// Every path here is a public page: AuthGuard lets anyone open it, the app layout shows it full
// screen, and the sitemap lists it.

export type QA = { q: string; a: string };

export type ToolVariant = {
  // Title the document starts with (the person can still rename it).
  docTitle: string;
  // The page heading: plain part, then the highlighted part.
  h1: string;
  h1Accent: string;
  lead: string;
  // Heading above the form, e.g. "Quotation maker".
  toolName: string;
  cta: string;
};

export type ToolPage = ToolVariant & {
  path: string;
  // Link text used in menus and "other free tools" lists.
  label: string;
  title: string;
  description: string;
  keywords: string[];
  // Explanation shown under the generator.
  about: { heading: string; paragraphs: string[] };
  include: { heading: string; items: string[] };
  faq: QA[];
};

const LIMIT = "A free account can download 3 documents. If you already use BizBooks, sign in with your BizBooks login and there is no limit.";

export const TOOL_PAGES: ToolPage[] = [
  {
    path: "/quotation-maker",
    label: "Quotation maker",
    title: "Free Quotation Maker Online | Quotation Format PDF with GST",
    description:
      "Free online quotation maker for India: add items, GST, discounts and your logo, pick a quotation format and download a PDF to send to your client.",
    keywords: ["quotation maker", "free quotation maker", "online quotation generator", "quotation format", "quotation format with GST", "price quotation PDF"],
    docTitle: "Quotation",
    h1: "Free quotation maker",
    h1Accent: "with GST",
    lead: "Give your client a clear price before the work starts. Add items, GST and discounts, pick a template and download a quotation PDF.",
    toolName: "Quotation maker",
    cta: "Create free quotation ↓",
    about: {
      heading: "What is a quotation?",
      paragraphs: [
        "A quotation (or quote) is the price you offer a client for goods or work before they agree to buy. It lists each item, its rate, the tax and the total, and usually says how long the price stays valid.",
        "A quotation is not a tax invoice. Once the client accepts it and you supply the goods or services, you issue a GST invoice for the agreed amount. You can make that invoice with the free invoice generator on this site.",
      ],
    },
    include: {
      heading: "What to put on a quotation",
      items: [
        "Your business name, address, phone and GSTIN",
        "The client's name and address",
        "A quotation number and date, and how long the price is valid",
        "Each item or service with quantity, rate and HSN or SAC code",
        "Discounts, GST (CGST and SGST, or IGST) and the total, also written in words",
        "Payment terms, delivery time and any conditions in the notes",
      ],
    },
    faq: [
      { q: "Is this quotation maker free?", a: LIMIT },
      { q: "Can I add GST to a quotation?", a: "Yes. Choose the GST rate for each item. CGST and SGST are used when you and your client are in the same state, and IGST when you are in different states." },
      { q: "How do I turn the quotation into an invoice?", a: "Open the generator again, keep the same items and change the title to “Tax Invoice”, or use the free invoice generator. In BizBooks accounting, quotations and invoices are kept together for each customer." },
      { q: "Can I add my logo and terms?", a: "Yes. You can add your logo, a signature, bank or UPI details and notes such as validity and payment terms." },
    ],
  },
  {
    path: "/estimate-maker",
    label: "Estimate maker",
    title: "Free Estimate Maker Online | Estimate Format PDF for India",
    description:
      "Make a free estimate online: list the work and materials, add GST and discounts, and download a clean estimate PDF in rupees with the total in words.",
    keywords: ["estimate maker", "free estimate maker", "estimate format", "online estimate generator", "cost estimate PDF", "estimate bill format"],
    docTitle: "Estimate",
    h1: "Free estimate maker",
    h1Accent: "for any job",
    lead: "Tell your customer what the job will cost. List the work and materials, add GST if you charge it, and download an estimate PDF.",
    toolName: "Estimate maker",
    cta: "Create free estimate ↓",
    about: {
      heading: "What is an estimate?",
      paragraphs: [
        "An estimate is an approximate price for a job, given before the work is done. Contractors, repair shops, designers and service businesses use it so the customer knows the likely cost.",
        "An estimate can change if the work changes. When the job is finished, send a tax invoice for the final amount.",
      ],
    },
    include: {
      heading: "What to put on an estimate",
      items: [
        "Your business details and the customer's name",
        "An estimate number and date",
        "The work and materials, each with quantity and rate",
        "GST if you are registered, and any discount",
        "The estimated total, also in words",
        "How long the estimate is valid and what could change the price",
      ],
    },
    faq: [
      { q: "Is the estimate maker free?", a: LIMIT },
      { q: "What is the difference between an estimate and a quotation?", a: "A quotation is a fixed price offer; an estimate is an approximate cost that may change. Many businesses use the words loosely. Pick the title that matches what you are promising." },
      { q: "Can I make an estimate without GST?", a: "Yes. Turn GST off if you are not registered, and the estimate shows only the prices and total." },
      { q: "Do I need an account to start?", a: "No. Fill in the whole estimate first. To preview or download it, sign in or create a free account with an email and password." },
    ],
  },
  {
    path: "/proforma-invoice-generator",
    label: "Proforma invoice generator",
    title: "Free Proforma Invoice Generator | Proforma Invoice Format PDF",
    description:
      "Create a proforma invoice online for free: add items, GST and advance terms, choose a format and download a PDF to share before the sale is final.",
    keywords: ["proforma invoice", "proforma invoice generator", "proforma invoice format", "free proforma invoice maker", "proforma invoice PDF", "proforma invoice with GST"],
    docTitle: "Proforma Invoice",
    h1: "Free proforma invoice",
    h1Accent: "generator",
    lead: "Send a buyer the full price, tax and terms before you deliver, so they can approve it or pay an advance. Download it as a PDF.",
    toolName: "Proforma invoice generator",
    cta: "Create proforma invoice ↓",
    about: {
      heading: "What is a proforma invoice?",
      paragraphs: [
        "A proforma invoice is a preliminary bill sent before goods or services are supplied. It shows what will be sold, at what price and with what tax, so the buyer can arrange payment, approval or an import licence.",
        "A proforma invoice is not a tax invoice and is not used to claim input tax credit. After the sale, issue a regular GST invoice.",
      ],
    },
    include: {
      heading: "What to put on a proforma invoice",
      items: [
        "The words “Proforma Invoice” at the top",
        "Your details and GSTIN, and the buyer's details",
        "A reference number and date",
        "Description, HSN or SAC code, quantity and rate of each item",
        "GST, the total and the amount in words",
        "Advance, payment and delivery terms, and bank or UPI details",
      ],
    },
    faq: [
      { q: "Is this proforma invoice generator free?", a: LIMIT },
      { q: "Is a proforma invoice valid for GST?", a: "No. It is an offer or a request for advance payment, not a tax invoice. Issue a GST invoice when you actually supply the goods or services." },
      { q: "Can I add bank details for an advance payment?", a: "Yes. Add your bank account, IFSC and UPI ID so the buyer can pay the advance." },
      { q: "Can I change the title later?", a: "Yes. The title box at the top of the form can be changed to “Quotation”, “Tax Invoice” or anything else up to 40 characters." },
    ],
  },
  {
    path: "/bill-generator",
    label: "Bill generator",
    title: "Free Online Bill Generator | Bill Maker with GST PDF",
    description:
      "Free online bill maker for shops, freelancers and service businesses in India: add items and GST, and download a professional bill as a PDF.",
    keywords: ["bill generator", "online bill maker", "free bill maker", "bill format", "GST bill generator", "bill PDF maker"],
    docTitle: "Bill",
    h1: "Free online bill",
    h1Accent: "generator",
    lead: "Make a neat bill for your customer in a minute. Add items, GST and discounts, and download a PDF to share on WhatsApp or email.",
    toolName: "Bill generator",
    cta: "Create free bill ↓",
    about: {
      heading: "Make a bill online without software",
      paragraphs: [
        "Shops, freelancers, tutors, repair services and small traders need a proper bill for every sale. This bill maker works in the browser on a phone or a computer, with nothing to install.",
        "If you are registered under GST, give the document the title “Tax Invoice” so it shows the details the law asks for. If you are under the composition scheme or sell exempt goods, use “Bill of Supply” and turn GST off.",
      ],
    },
    include: {
      heading: "What to put on a bill",
      items: [
        "Your shop or business name, address and phone",
        "Your GSTIN if registered",
        "A bill number and date",
        "Each item with quantity, rate and amount",
        "Discount, GST and the total in figures and in words",
        "Payment details such as UPI ID, and a thank-you note",
      ],
    },
    faq: [
      { q: "Is this bill generator free?", a: LIMIT },
      { q: "Can I use it on my phone?", a: "Yes. The page works in any phone browser, and the PDF can be shared straight from your phone." },
      { q: "What is the difference between a bill and an invoice?", a: "In everyday use they mean the same thing. Under GST, a registered business issues a “Tax Invoice”, and a composition dealer or a seller of exempt goods issues a “Bill of Supply”." },
      { q: "Does it work out GST for me?", a: "Yes. Pick the rate for each item and it splits the tax into CGST and SGST or IGST, and writes the total in words." },
    ],
  },
  {
    path: "/gst-invoice-format",
    label: "GST invoice format",
    title: "GST Invoice Format: Required Fields + Free GST Invoice Maker",
    description:
      "The fields a GST tax invoice must show in India, explained simply, with a free GST invoice maker that fills the format and downloads a PDF.",
    keywords: ["GST invoice format", "tax invoice format", "GST bill format", "GST invoice sample", "GST invoice template", "tax invoice format India"],
    docTitle: "Tax Invoice",
    h1: "GST invoice format,",
    h1Accent: "ready to fill",
    lead: "See what a GST tax invoice has to show, then fill it in below. Tax is split into CGST, SGST or IGST for you and the PDF is ready to send.",
    toolName: "GST invoice maker",
    cta: "Fill the GST format ↓",
    about: {
      heading: "The GST tax invoice format",
      paragraphs: [
        "Under the CGST Rules, a tax invoice issued by a GST-registered supplier must carry certain details. The list below covers the usual ones for a sale within India. Check special cases, such as exports or reverse charge, with your accountant.",
        "Instead of keeping a format in Excel or Word, fill the form on this page. It keeps the layout consistent, works out the tax split from the two states, and writes the amount in words.",
      ],
    },
    include: {
      heading: "Details a GST invoice must show",
      items: [
        "Supplier's name, address and GSTIN",
        "A unique invoice number (up to 16 characters, in a series) and the date",
        "Recipient's name, address and GSTIN if registered",
        "Place of supply with the state name, for supplies between states",
        "HSN code for goods or SAC code for services",
        "Description, quantity and unit, and the value of each item",
        "Taxable value after any discount",
        "GST rate and amount, shown as CGST and SGST, or IGST, and any cess",
        "Whether tax is payable under reverse charge",
        "Signature of the supplier or an authorised person",
      ],
    },
    faq: [
      { q: "Is this GST invoice format free to use?", a: LIMIT },
      { q: "When do I charge CGST and SGST instead of IGST?", a: "CGST and SGST apply when the supplier and the place of supply are in the same state. IGST applies when they are in different states. The generator picks this from the two states you enter." },
      { q: "Is the format different for services?", a: "The fields are the same, but services use a SAC code instead of an HSN code." },
      { q: "Can I use this for e-invoicing?", a: "No. This tool makes a PDF invoice. Businesses that must issue e-invoices need to report them to the GST invoice registration portal. BizBooks accounting can prepare e-invoice files." },
    ],
  },
];

export const TOOL_PATHS = TOOL_PAGES.map((t) => t.path);

export const toolPage = (path: string): ToolPage => {
  const page = TOOL_PAGES.find((t) => t.path === path);
  if (!page) throw new Error(`Unknown free tool page: ${path}`);
  return page;
};
