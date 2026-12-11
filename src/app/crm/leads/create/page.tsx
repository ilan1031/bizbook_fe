"use client";
import React, { useState } from "react";
import { Box } from "@mui/material";
import { useRouter } from "next/navigation";
import LeadForm, { LeadFormValues } from "../LeadForm";
import { leadApi, currentOrgId, errorText } from "../../../../services/crmApi";
import { useSnackbar } from "../../../../components/SnackbarProvider";

const CreateLeadPage = () => {
  const router = useRouter();
  const { showMessage } = useSnackbar();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (values: LeadFormValues) => {
    setIsSubmitting(true);
    try {
      const org = currentOrgId();
      const res = await leadApi.create(org, {
        ...values,
        tags: values.tags ? values.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
      } as any);
      if (res.status) {
        showMessage("Lead created.", "success");
        router.push("/crm/leads");
      } else {
        showMessage(res.message || "Could not create lead.", "error");
      }
    } catch (error) {
      showMessage(errorText(error, "Could not create lead."), "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <LeadForm submitLabel="Create" isSubmitting={isSubmitting} onSubmit={handleSubmit} onCancel={() => router.push("/crm/leads")} />
    </Box>
  );
};

export default CreateLeadPage;
