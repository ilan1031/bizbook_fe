// Text of the "how it works" and FAQ sections. The same list feeds the FAQ structured data, so what
// search engines read always matches what people see.
export const STEPS = [
  { title: "Add your details", text: "Type your business and client details, add the items with their GST rates, and attach your logo, bank details or signature if you like. No account is needed for this step." },
  { title: "Pick a look", text: "Choose one of three templates and a colour. Tax, totals and the amount in words are worked out as you type." },
  { title: "Download the PDF", text: "Sign in or create a free account with an email and password, check the preview and download your invoice. It is kept under “My invoices” so you can download it again." },
];

export const FAQ = [
  { q: "Is this invoice generator free?", a: "Yes. A free account can create and download 3 invoices. If you already use BizBooks, sign in with your BizBooks login and there is no invoice limit." },
  { q: "Do I need to sign up to make an invoice?", a: "You can fill in the whole invoice without an account. To preview or download it, you sign in or create a free account with an email and password." },
  { q: "Does it calculate CGST, SGST and IGST?", a: "Yes. It uses CGST and SGST when your state and your client's state are the same, and IGST when they differ. You can also choose the tax type yourself or turn GST off." },
  { q: "Can I use it to make a quotation or estimate?", a: "Yes. Change the title at the top to “Quotation” or “Estimate” and the PDF is labelled that way." },
  { q: "Can I change an invoice after downloading it?", a: "No. A downloaded invoice can be viewed and downloaded again, but not edited or deleted. To correct one, create a new invoice, which counts towards the 3 free invoices." },
  { q: "Is there a watermark on the PDF?", a: "Yes, the preview and the PDF carry a light Abielan Tech logo watermark." },
  { q: "What happens to the details I type?", a: "They stay in your browser until you sign in and download. The invoice you download is then saved under your free account so you can get it again." },
];
