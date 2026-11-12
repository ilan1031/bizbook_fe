// The business details printed on documents, with the format each one expects.
// Shared by the Organisation details page and the "Edit business details"
// window on a document preview.
export type FieldDef = { key: string; label: string; kind: string; hint: string; required?: boolean; sm?: number };

export const ORG_FIELD_GROUPS: { title: string; fields: FieldDef[] }[] = [
  {
    title: "Business",
    fields: [
      { key: "org_name", label: "Business name", kind: "business_name", hint: "As it should print on documents, e.g. Sri Lakshmi Traders", required: true, sm: 6 },
      { key: "trade_name", label: "Trade name", kind: "business_name", hint: "Optional. If you trade under another name, it prints under the business name", sm: 6 },
      { key: "tagline", label: "Tagline", kind: "tagline", hint: "Optional line under the name, e.g. Manufacturer & Distributor", sm: 6 },
      { key: "gst_in", label: "GSTIN", kind: "gstin", hint: "15 characters, e.g. 33AAACB2902M1Z0. Leave empty if not registered for GST", sm: 6 },
      { key: "pan_no", label: "PAN", kind: "pan", hint: "10 characters, e.g. ABCPE1234F", sm: 6 },
    ],
  },
  {
    title: "Contact",
    fields: [
      { key: "phone", label: "Phone", kind: "phone", hint: "e.g. +91 98765 43210", required: true, sm: 4 },
      { key: "email", label: "Email", kind: "email", hint: "e.g. accounts@example.com", sm: 4 },
      { key: "website", label: "Website", kind: "url", hint: "e.g. www.example.com", sm: 4 },
    ],
  },
  {
    title: "Address",
    fields: [
      { key: "first_street", label: "Address line 1", kind: "address", hint: "Door no. and street", sm: 6 },
      { key: "second_street", label: "Address line 2", kind: "address", hint: "Area or landmark", sm: 6 },
      { key: "city", label: "City", kind: "place", hint: "e.g. Coimbatore", sm: 3 },
      { key: "state", label: "State", kind: "place", hint: "e.g. Tamil Nadu", sm: 3 },
      { key: "zip", label: "PIN code", kind: "pincode", hint: "6 digits, e.g. 641012", required: true, sm: 3 },
      { key: "country", label: "Country", kind: "place", hint: "e.g. India", sm: 3 },
    ],
  },
];

export const ORG_FIELDS: FieldDef[] = ORG_FIELD_GROUPS.flatMap((g) => g.fields);
