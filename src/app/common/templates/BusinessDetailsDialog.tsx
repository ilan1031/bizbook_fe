"use client";

// The window behind the ⋮ menu on a document preview: change the business
// details printed at the top of the document, and choose whether the change is
// for every document ("Apply to all documents": saved on the organisation) or
// only this one ("Only this document": kept with this document).
import React, { useMemo, useState } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, Link as MuiLink, TextField, Typography } from "@mui/material";
import apiService from "../../../services/axiosService";
import { usePermissions } from "../../../services/PermissionProvider";
import { validate, normalize } from "../../../utils/fieldRules";
import { ORG_FIELD_GROUPS, ORG_FIELDS } from "../orgFields";

type Props = {
  open: boolean;
  onClose: () => void;
  org: any; // what the document shows now (organisation + this document's own changes)
  orgId: string;
  docRef: { kind: string; id: string };
  hasOverride: boolean;
  onSaved: (scope: "all" | "one" | "reset", fields?: Record<string, string>) => void;
};

const str = (v: any) => (v === undefined || v === null ? "" : String(v));

export default function BusinessDetailsDialog({ open, onClose, org, orgId, docRef, hasOverride, onSaved }: Props) {
  const perms = usePermissions();
  const canAll = Boolean(perms?.can("orgProfile", "edit"));
  const canOne = Boolean(perms?.can("templates", "edit"));
  const initial = useMemo(() => Object.fromEntries(ORG_FIELDS.map((f) => [f.key, str(org?.[f.key])])), [org]);
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string>("");
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);

  // Start from the current details each time the window opens.
  React.useEffect(() => {
    if (open) {
      setValues(initial);
      setTouched({});
      setError(null);
    }
  }, [open, initial]);

  const problems = useMemo(() => {
    const out: Record<string, string> = {};
    for (const f of ORG_FIELDS) {
      const v = values[f.key] ?? "";
      if (f.required && v.trim() === "") out[f.key] = `${f.label} is required.`;
      else {
        const m = validate(f.kind, v, { country: values.country });
        if (m) out[f.key] = m;
      }
    }
    return out;
  }, [values]);

  const changed = ORG_FIELDS.filter((f) => (values[f.key] ?? "") !== initial[f.key]);

  const clean = () => Object.fromEntries(ORG_FIELDS.map((f) => [f.key, String(normalize(f.kind, values[f.key] ?? "") ?? "")]));

  const send = async (scope: "all" | "one") => {
    setTouched(Object.fromEntries(ORG_FIELDS.map((f) => [f.key, true])));
    setError(null);
    if (Object.keys(problems).length) return;
    setBusy(scope);
    try {
      const fields = clean();
      if (scope === "all") {
        // Only what changed, so details typed elsewhere are not overwritten.
        const body = Object.fromEntries(changed.map((f) => [f.key, fields[f.key]]));
        await apiService({ method: "PUT", url: `api/v1/organization/${orgId}`, data: body });
      } else {
        await apiService({ method: "PUT", url: "api/v1/org/doc-overrides", data: { organization_id: orgId, kind: docRef.kind, doc_id: String(docRef.id), fields } });
      }
      onSaved(scope, fields);
      onClose();
    } catch (e: any) {
      setError({ field: e?.field, message: e?.message || "Couldn't save the details." });
    } finally {
      setBusy("");
    }
  };

  const reset = async () => {
    setBusy("reset");
    setError(null);
    try {
      await apiService({ method: "DELETE", url: "api/v1/org/doc-overrides", params: { organization_id: orgId, kind: docRef.kind, doc_id: String(docRef.id) } });
      onSaved("reset");
      onClose();
    } catch (e: any) {
      setError({ message: e?.message || "Couldn't reset this document." });
    } finally {
      setBusy("");
    }
  };

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="md">
      <DialogTitle>Edit business details</DialogTitle>
      <DialogContent dividers>
        <Alert severity="info" sx={{ mb: 2 }}>
          Choose <b>Apply to all documents</b> to change your organisation&apos;s details everywhere, or <b>Only this document</b> to change just what prints on this one.
          {hasOverride && " This document currently uses its own details."}
        </Alert>
        {(!canAll || !canOne) && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            {!canAll && !canOne
              ? "You can't change these details. Ask your administrator to allow Organisation Details and Invoice & Quote Templates."
              : !canAll
                ? "You can change this document only. Changing the organisation's details for all documents isn't allowed for your account."
                : "You can change the organisation's details for all documents, but not just this one."}
          </Alert>
        )}
        {ORG_FIELD_GROUPS.map((group) => (
          <Box key={group.title} sx={{ mb: 2 }}>
            <Typography sx={{ fontWeight: 600, fontSize: "13px", mb: 1 }}>{group.title}</Typography>
            <Grid container spacing={1.5}>
              {group.fields.map((f) => {
                const shown = (touched[f.key] && problems[f.key]) || (error?.field === f.key ? error.message : "");
                return (
                  <Grid item xs={12} sm={f.sm || 6} key={f.key}>
                    <TextField
                      fullWidth
                      size="small"
                      name={f.key}
                      id={`bd-${f.key}`}
                      label={f.label + (f.required ? " *" : "")}
                      value={values[f.key] ?? ""}
                      onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                      onBlur={() => {
                        setTouched({ ...touched, [f.key]: true });
                        const c = normalize(f.kind, values[f.key] ?? "");
                        if (typeof c === "string" && c !== values[f.key]) setValues((v) => ({ ...v, [f.key]: c }));
                      }}
                      error={Boolean(shown)}
                      helperText={shown || f.hint}
                      FormHelperTextProps={{ sx: { mx: 0 } }}
                    />
                  </Grid>
                );
              })}
            </Grid>
          </Box>
        ))}
        {error && !error.field && <Alert severity="error">{error.message}</Alert>}
        <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>
          More settings, including the logo: <MuiLink href={`/settings/organisation?org=${orgId}`}>Organisation details</MuiLink>
        </Typography>
      </DialogContent>
      <DialogActions sx={{ flexWrap: "wrap", gap: 1, px: 3, py: 1.5 }}>
        {hasOverride && (
          <Button onClick={reset} disabled={Boolean(busy) || !canOne} color="warning" sx={{ textTransform: "none", mr: "auto" }}>
            {busy === "reset" ? "Resetting…" : "Use organisation details for this document"}
          </Button>
        )}
        <Button onClick={onClose} disabled={Boolean(busy)} sx={{ textTransform: "none" }}>Cancel</Button>
        <Button variant="outlined" onClick={() => send("one")} disabled={Boolean(busy) || !canOne} sx={{ textTransform: "none", fontWeight: 600 }}>
          {busy === "one" ? "Saving…" : "Only this document"}
        </Button>
        <Button variant="contained" onClick={() => send("all")} disabled={Boolean(busy) || changed.length === 0 || !canAll} sx={{ textTransform: "none", fontWeight: 600 }}>
          {busy === "all" ? "Saving…" : "Apply to all documents"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
