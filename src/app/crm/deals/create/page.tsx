"use client";
import React, { useEffect, useState } from "react";
import { Box, Button, Grid, MenuItem, Paper, TextField, Typography } from "@mui/material";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useRouter } from "next/navigation";
import { dealApi, pipelineStageApi, currentOrgId, errorText, PipelineStage } from "../../../../services/crmApi";
import { useSnackbar } from "../../../../components/SnackbarProvider";

const validationSchema = Yup.object({
  title: Yup.string().required("Title is required"),
  stage_id: Yup.string().required("Stage is required"),
});

const CreateDealPage = () => {
  const router = useRouter();
  const { showMessage } = useSnackbar();
  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const org = currentOrgId();
        const res = await pipelineStageApi.list(org);
        setStages(res.data || []);
      } catch (error) {
        showMessage(errorText(error, "Could not load pipeline stages."), "error");
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const formik = useFormik({
    initialValues: { title: "", value: "", currency: "INR", stage_id: "", assigned_to_name: "" },
    validationSchema,
    enableReinitialize: true,
    onSubmit: async (values) => {
      setIsSubmitting(true);
      try {
        const org = currentOrgId();
        const res = await dealApi.create(org, { ...values, value: Number(values.value) || 0 } as any);
        if (res.status && res.data) {
          showMessage("Deal created.", "success");
          router.push(`/crm/deals/${res.data.deal_id}`);
        } else {
          showMessage(res.message || "Could not create deal.", "error");
        }
      } catch (error) {
        showMessage(errorText(error, "Could not create deal."), "error");
      } finally {
        setIsSubmitting(false);
      }
    },
  });

  return (
    <Box sx={{ p: 3 }}>
      <Paper sx={{ p: 3, maxWidth: 640 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          New Deal
        </Typography>
        <form onSubmit={formik.handleSubmit}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Title"
                name="title"
                value={formik.values.title}
                onChange={formik.handleChange}
                error={Boolean(formik.touched.title && formik.errors.title)}
                helperText={formik.touched.title && (formik.errors.title as string)}
              />
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Value" name="value" type="number" value={formik.values.value} onChange={formik.handleChange} />
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Currency" name="currency" value={formik.values.currency} onChange={formik.handleChange} />
            </Grid>
            <Grid item xs={12}>
              <TextField
                select
                fullWidth
                label="Stage"
                name="stage_id"
                value={formik.values.stage_id}
                onChange={formik.handleChange}
                error={Boolean(formik.touched.stage_id && formik.errors.stage_id)}
                helperText={formik.touched.stage_id && (formik.errors.stage_id as string)}
              >
                {stages.map((s) => (
                  <MenuItem key={s.stage_id} value={s.stage_id}>
                    {s.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Assigned To" name="assigned_to_name" value={formik.values.assigned_to_name} onChange={formik.handleChange} />
            </Grid>
          </Grid>
          <Box sx={{ mt: 3, display: "flex", gap: 2 }}>
            <Button type="submit" variant="contained" disabled={isSubmitting} sx={{ bgcolor: "primary.main !important" }}>
              Create
            </Button>
            <Button variant="outlined" onClick={() => router.push("/crm/deals")} disabled={isSubmitting}>
              Cancel
            </Button>
          </Box>
        </form>
      </Paper>
    </Box>
  );
};

export default CreateDealPage;
