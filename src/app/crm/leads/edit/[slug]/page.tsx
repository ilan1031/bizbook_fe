"use client";
import React, { useEffect, useState } from "react";
import { Box } from "@mui/material";
import { useRouter, useParams } from "next/navigation";
import LeadForm, { LeadFormValues } from "../../LeadForm";
import { leadApi, currentOrgId, errorText, Lead } from "../../../../../services/crmApi";
import { useSnackbar } from "../../../../../components/SnackbarProvider";
import DotLoader from "../../../../../components/DotLoader";

const EditLeadPage = () => {
  const router = useRouter();
  const slug = useParams<{ slug: string }>()?.slug;
  const { showMessage } = useSnackbar();
  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!slug) return;
    const load = async () => {
      try {
        const org = currentOrgId();
        const res = await leadApi.get(org, slug);
        if (res.status && res.data) setLead(res.data);
        else showMessage(res.message || "Lead not found.", "error");
      } catch (error) {
        showMessage(errorText(error, "Could not load lead."), "error");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [slug]);

  if (!slug) return <DotLoader />;

  const handleSubmit = async (values: LeadFormValues) => {
    setIsSubmitting(true);
    try {
      const org = currentOrgId();
      const res = await leadApi.update(org, slug, {
        ...values,
        tags: values.tags ? values.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
      } as any);
      if (res.status) {
        showMessage("Lead updated.", "success");
        router.push(`/crm/leads/${slug}`);
      } else {
        showMessage(res.message || "Could not update lead.", "error");
      }
    } catch (error) {
      showMessage(errorText(error, "Could not update lead."), "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <DotLoader />;
  if (!lead) return null;

  return (
    <Box sx={{ p: 3 }}>
      <LeadForm
        submitLabel="Save"
        isSubmitting={isSubmitting}
        initialValues={{
          name: lead.name || "",
          email: lead.email || "",
          phone: lead.phone || "",
          company_name: lead.company_name || "",
          designation: lead.designation || "",
          status: lead.status || "new",
          assigned_to_name: lead.assigned_to_name || "",
          tags: (lead.tags || []).join(", "),
          notes: lead.notes || "",
        }}
        onSubmit={handleSubmit}
        onCancel={() => router.push(`/crm/leads/${slug}`)}
      />
    </Box>
  );
};

export default EditLeadPage;
