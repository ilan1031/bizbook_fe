"use client";

// Watches every text box in the app and checks what is typed against the shared
// rules in src/utils/fieldRules.ts (the same rules the server applies). A field
// is recognised by its name or id (gst_no, email, phone, ...), or, failing that,
// by its input type or its label. When a value is wrong, a short message under
// the box says what the format is and gives an example; clean values (GSTIN,
// PAN and IFSC in capitals, tidy spacing in names) are corrected when you leave
// the box. Forms that already show their own error for a box keep it.
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { KINDS, kindForName, normalize, validate } from "../utils/fieldRules";

const SKIP_TYPES = new Set(["password", "checkbox", "radio", "file", "hidden", "submit", "button", "range", "color", "date", "datetime-local", "time", "month", "week", "search"]);
// Pages whose "email" box also takes a mobile number, or that don't hold business data.
const SKIP_PATH = /login|forgot|reset|create-password|sign-?in/i;

// When a box has no name worth reading, its label can still say what it is.
const LABELS: [RegExp, string][] = [
  [/\bgstin\b|\bgst (no|number)\b|\buin\b/i, "gstin"],
  [/\bpan\b(?! card holder)/i, "pan"],
  [/\bifsc\b/i, "ifsc"],
  [/\be-?mail\b/i, "email"],
  [/\bmobile\b/i, "mobile"],
  [/\bphone\b|\btelephone\b|\blandline\b/i, "phone"],
  [/\b(pin ?code|zip|postal)\b/i, "pincode"],
  [/\bhsn\b|\bsac\b/i, "hsn"],
  [/\bwebsite\b/i, "url"],
  [/\bupi\b/i, "upi"],
  [/\baccount (no|number)\b/i, "account_number"],
  [/\bfirst name\b|\blast name\b/i, "person_name"],
];

const MAX_LENGTH: Record<string, number> = { gstin: 17, pan: 12, tan: 12, ifsc: 13, hsn: 10, email: 254, mobile: 20, phone: 24, person_name: 60, business_name: 150, tagline: 150, pincode: 12, upi: 80 };
const INPUT_MODE: Record<string, string> = { email: "email", mobile: "tel", phone: "tel", hsn: "numeric", account_number: "numeric", url: "url" };
const EXAMPLES: Record<string, string> = { gstin: "33AAACB2902M1Z0", pan: "ABCPE1234F", tan: "CHEA12345B", ifsc: "HDFC0001234", hsn: "998314", msme: "UDYAM-TN-02-0012345", vehicle: "TN09AB1234", upi: "shop@okhdfcbank" };

const setValue = (el: HTMLInputElement | HTMLTextAreaElement, value: string) => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
};

const kindOf = (el: HTMLInputElement | HTMLTextAreaElement): string | null => {
  if (el.getAttribute("role") === "combobox" || el.getAttribute("aria-autocomplete")) return null;
  const type = (el as HTMLInputElement).type || "text";
  if (SKIP_TYPES.has(type)) return null;
  const byName = kindForName(el.getAttribute("name") || "") || kindForName(el.id || "");
  if (byName) return byName;
  if (type === "email") return "email";
  if (type === "tel") return "phone";
  const holder = el.closest(".MuiFormControl-root");
  const label = (holder?.querySelector("label")?.textContent || el.getAttribute("aria-label") || "").trim();
  if (label) for (const [re, kind] of LABELS) if (re.test(label)) return kind;
  return null;
};

const boxOf = (el: Element) => (el.closest(".MuiFormControl-root") as HTMLElement | null) || (el.parentElement as HTMLElement);
const hasOwnError = (box: HTMLElement) => Boolean(box.querySelector(".MuiFormHelperText-root.Mui-error"));

const show = (el: HTMLInputElement | HTMLTextAreaElement, message: string | null) => {
  const box = boxOf(el);
  if (!box) return;
  let note = box.parentElement?.querySelector(`:scope > .fv-msg[data-for="${el.id || el.name}"]`) as HTMLElement | null;
  if (!message || hasOwnError(box)) {
    note?.remove();
    el.removeAttribute("data-fv-invalid");
    el.removeAttribute("aria-invalid");
    return;
  }
  if (!note) {
    note = document.createElement("div");
    note.className = "fv-msg";
    note.setAttribute("role", "alert");
    note.setAttribute("data-for", el.id || el.name || "");
    box.insertAdjacentElement("afterend", note);
  }
  note.textContent = message;
  el.setAttribute("data-fv-invalid", "true");
  el.setAttribute("aria-invalid", "true");
};

export default function FieldGuard() {
  const pathname = usePathname() || "";

  useEffect(() => {
    if (SKIP_PATH.test(pathname)) return undefined;
    const touched = new WeakSet<Element>();

    const target = (e: Event) => {
      const el = e.target as HTMLElement | null;
      if (!el || !(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return null;
      const kind = kindOf(el);
      return kind && KINDS[kind] ? { el, kind } : null;
    };

    const onFocus = (e: Event) => {
      const t = target(e);
      if (!t) return;
      const { el, kind } = t;
      if (!el.getAttribute("maxlength") && MAX_LENGTH[kind]) el.setAttribute("maxlength", String(MAX_LENGTH[kind]));
      if (!el.getAttribute("inputmode") && INPUT_MODE[kind]) el.setAttribute("inputmode", INPUT_MODE[kind]);
      // An empty box with no hint of its own shows what the format looks like.
      if (!el.value && !el.getAttribute("placeholder") && EXAMPLES[kind]) el.setAttribute("placeholder", `e.g. ${EXAMPLES[kind]}`);
    };

    const check = (el: HTMLInputElement | HTMLTextAreaElement, kind: string) => {
      const row = el.closest("form, [role=dialog], body") as HTMLElement | null;
      const countryBox = row?.querySelector('input[name$="country"], input[id$="country"]') as HTMLInputElement | null;
      show(el, validate(kind, el.value, { country: countryBox?.value }));
    };

    const onBlur = (e: Event) => {
      const t = target(e);
      if (!t) return;
      const { el, kind } = t;
      touched.add(el);
      const clean = normalize(kind, el.value);
      if (typeof clean === "string" && clean !== el.value && el.value.trim() !== "") setValue(el, clean);
      check(el, kind);
    };

    const onInput = (e: Event) => {
      const t = target(e);
      if (!t || !touched.has(t.el)) return;
      check(t.el, t.kind);
    };

    document.addEventListener("focusin", onFocus, true);
    document.addEventListener("focusout", onBlur, true);
    document.addEventListener("input", onInput, true);
    return () => {
      document.removeEventListener("focusin", onFocus, true);
      document.removeEventListener("focusout", onBlur, true);
      document.removeEventListener("input", onInput, true);
    };
  }, [pathname]);

  return (
    <style>{`
      .fv-msg { color: #d32f2f; font-size: 12px; line-height: 1.35; margin: 3px 14px 8px; font-family: inherit; }
      input[data-fv-invalid="true"], textarea[data-fv-invalid="true"] { caret-color: #d32f2f; }
      .MuiInputBase-root:has(> [data-fv-invalid="true"]) fieldset { border-color: #d32f2f !important; }
      .MuiInputBase-root:has(> [data-fv-invalid="true"]) { box-shadow: 0 0 0 1px rgba(211,47,47,0.35); }
    `}</style>
  );
}
