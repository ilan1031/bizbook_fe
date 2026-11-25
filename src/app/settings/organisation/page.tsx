"use client";

// Organisation details: the business name, address, contact details, GSTIN and
// PAN that print on every invoice and quote, and the logo. Every box shows the
// format it expects and checks what you type (the same rules as the server).
// /settings/organisation?org=<organization id>  (defaults to the open organisation)
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert, Box, Button, CircularProgress, Grid, Paper, Stack, TextField, Typography } from "@mui/material";
import apiService from "../../../services/axiosService";
import { useSnackbar } from "../../../components/SnackbarProvider";
import { usePermissions } from "../../../services/PermissionProvider";
import OrgLogoField from "../../common/OrgLogoField";
import { validate, normalize } from "../../../utils/fieldRules";
import { ORG_FIELD_GROUPS, ORG_FIELDS } from "../../common/orgFields";

const FIELDS = ORG_FIELD_GROUPS;
const ALL = ORG_FIELDS;

export default function OrganisationDetailsPage(_props?: any) {
  const router = useRouter();
  const params = useSearchParams();
  const { showMessage } = useSnackbar() || ({} as any);
  const perms = usePermissions();
  // Each field has its own permission. The superadmin picks which fields a user may
  // change (Users & Access > Organisation Details), so a role can be allowed only to
  // change the website and the logo, for example, while the rest stays read-only.
  // Keys the catalog exports are grouped (e.g. "address") -> the schema fields they cover.
  const FIELD_PERM: Record<string, string> = {
    org_name: "edit_org_name", trade_name: "edit_trade_name", tagline: "edit_tagline",
    contact_name: "edit_contact_name",
    gst_in: "edit_gstin", pan_no: "edit_pan",
    industry_type: "edit_industry", industry_name: "edit_industry",
    phone: "edit_phone", email: "edit_email", website: "edit_website",
    first_street: "edit_address", second_street: "edit_address", city: "edit_address", zip: "edit_address",
    country: "edit_country", country_code: "edit_country",
    state: "edit_state", state_code: "edit_state",
    org_type: "edit_org_type",
    fiscal_year_start_month: "edit_fiscal_year",
    language_code: "edit_language",
    time_zone: "edit_timezone", time_zone_formatted: "edit_timezone",
    date_format: "edit_date_format",
    currency_code: "edit_currency", currency_symbol: "edit_currency",
    tax_basis: "edit_tax_basis",
    theme: "edit_theme",
    portal_name: "edit_portal_name",
    logo: "edit_org_logo",
  };
  const canField = (key: string) => Boolean(perms?.isSuperadmin || perms?.can("orgProfile", FIELD_PERM[key] || "edit_org_name"));
  // Save is offered when at least one editable field has been changed.
  const canSaveAny = Boolean(perms?.isSuperadmin) || Object.keys(FIELD_PERM).some((k) => perms?.can("orgProfile", FIELD_PERM[k]));
  const [orgId, setOrgId] = useState<string>("");
  const [original, setOriginal] = useState<any>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [serverError, setServerError] = useState<{ field?: string; message: string } | null>(null);
  const [logo, setLogo] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string>("");

  useEffect(() => {
    // Browser-only value, read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOrgId(params?.get("org") || localStorage.getItem("organization_id") || "");
  }, [params]);

  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const res = await apiService({ method: "GET", url: `api/v1/organization/${orgId}` });
      const org = res.data?.data || {};
      setOriginal(org);
      setLogo(org.logo || "");
      setValues(Object.fromEntries(ALL.map((f) => [f.key, org[f.key] === undefined || org[f.key] === null ? "" : String(org[f.key])])));
    } catch (e: any) {
      setLoadError(e?.message || "Couldn't load the organisation.");
    }
  }, [orgId]);
  useEffect(() => {
    load();
  }, [load]);

  const problems = useMemo(() => {
    const out: Record<string, string> = {};
    for (const f of ALL) {
      const v = values[f.key] ?? "";
      if (f.required && v.trim() === "") out[f.key] = `${f.label} is required.`;
      else {
        const m = validate(f.kind, v, { country: values.country });
        if (m) out[f.key] = m;
      }
    }
    return out;
  }, [values]);

  const changed = original ? ALL.filter((f) => (values[f.key] ?? "") !== (original[f.key] === undefined || original[f.key] === null ? "" : String(original[f.key]))) : [];

  const save = async () => {
    setServerError(null);
    if (!canSaveAny) return;
    setTouched(Object.fromEntries(ALL.map((f) => [f.key, true])));
    if (Object.keys(problems).length) return;
    setSaving(true);
    try {
      const body: Record<string, string> = {};
      for (const f of changed) body[f.key] = String(normalize(f.kind, values[f.key]) ?? "");
      const res = await apiService({ method: "PUT", url: `api/v1/organization/${orgId}`, data: body });
      showMessage?.("Organisation details saved. They now print on all your documents.", "success");
      const saved = res.data?.data || {};
      setOriginal({ ...original, ...saved });
      setValues((v) => ({ ...v, ...Object.fromEntries(ALL.map((f) => [f.key, saved[f.key] === undefined || saved[f.key] === null ? v[f.key] : String(saved[f.key])])) }));
    } catch (e: any) {
      setServerError({ field: e?.field, message: e?.message || "Couldn't save the details." });
    } finally {
      setSaving(false);
    }
  };

  if (loadError) return <Alert severity="error" sx={{ m: 3 }}>{loadError}</Alert>;
  if (!original) return <CircularProgress sx={{ m: 4 }} size={24} />;

  return (
    <Box sx={{ bgcolor: "#f6f6fa", minHeight: "100%", p: { xs: 1.5, md: 3 } }}>
      <Box sx={{ maxWidth: 900, mx: "auto" }}>
        <Typography sx={{ fontSize: "12px", fontWeight: 500, color: "#4C526C" }}>Organisation</Typography>
        <Typography sx={{ fontSize: "20px", fontWeight: 600, mb: 2 }}>Organisation details</Typography>
        {!canSaveAny && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            You can view these details but not change them. Ask your administrator to allow &quot;Organisation Details&quot; editing.
          </Alert>
        )}
        <Alert severity="info" sx={{ mb: 2 }}>
          These print at the top of every invoice, quote and order. To change them for just one document, use the ⋮ menu on that document&apos;s preview.
        </Alert>

        <Paper variant="outlined" sx={{ p: 2.5, mb: 2 }}>
          <Typography sx={{ fontWeight: 600, fontSize: "14px", mb: 1.5 }}>Logo</Typography>
          <OrgLogoField organizationId={orgId} logo={logo} onChange={setLogo} disabled={!canField("logo")} />
        </Paper>

        {FIELDS.map((group) => (
          <Paper key={group.title} variant="outlined" sx={{ p: 2.5, mb: 2 }}>
            <Typography sx={{ fontWeight: 600, fontSize: "14px", mb: 1.5 }}>{group.title}</Typography>
            <Grid container spacing={2}>
              {group.fields.map((f) => {
                const error = (touched[f.key] || (serverError?.field === f.key)) && (problems[f.key] || (serverError?.field === f.key ? serverError.message : ""));
                return (
                  <Grid item xs={12} sm={f.sm || 6} key={f.key}>
                    <TextField
                      fullWidth
                      size="small"
                      disabled={!canField(f.key)}
                      id={f.key}
                      name={f.key}
                      label={f.label + (f.required ? " *" : "")}
                      value={values[f.key] ?? ""}
                      onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                      onBlur={() => {
                        setTouched({ ...touched, [f.key]: true });
                        const clean = normalize(f.kind, values[f.key] ?? "");
                        if (typeof clean === "string" && clean !== values[f.key]) setValues((v) => ({ ...v, [f.key]: clean }));
                      }}
                      error={Boolean(error)}
                      helperText={error || f.hint}
                      FormHelperTextProps={{ sx: { mx: 0 } }}
                    />
                  </Grid>
                );
              })}
            </Grid>
          </Paper>
        ))}

        {serverError && !serverError.field && <Alert severity="error" sx={{ mb: 2 }}>{serverError.message}</Alert>}
        <Stack direction="row" spacing={1.5}>
          {canSaveAny && <Button variant="contained" onClick={save} disabled={saving || changed.length === 0} sx={{ textTransform: "none", fontWeight: 600 }}>
            {saving ? "Saving…" : "Save details"}
          </Button>}
          <Button onClick={() => router.back()} sx={{ textTransform: "none" }}>Back</Button>
          {changed.length > 0 && <Typography sx={{ alignSelf: "center", fontSize: "12px", color: "#6c718a" }}>{changed.length} change{changed.length === 1 ? "" : "s"} not saved</Typography>}
        </Stack>
      </Box>
    </Box>
  );
}
