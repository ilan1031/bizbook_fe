"use client";
import React from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  Box,
  Button,
  Grid,
  MenuItem,
  TextField,
  Typography,
  Paper,
} from "@mui/material";

export interface LeadFormValues {
  name: string;
  email: string;
  phone: string;
  company_name: string;
  designation: string;
  status: string;
  assigned_to_name: string;
  tags: string;
  notes: string;
}

const STATUS_OPTIONS = ["new", "contacted", "qualified", "unqualified", "converted", "lost"];

const validationSchema = Yup.object({
  name: Yup.string().when("company_name", (company_name, schema) =>
    !company_name?.[0] ? schema.required("Name or company name is required") : schema
  ),
  email: Yup.string().email("Enter a valid email"),
});

interface LeadFormProps {
  initialValues?: Partial<LeadFormValues>;
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: (values: LeadFormValues) => void;
  onCancel: () => void;
}

const DEFAULTS: LeadFormValues = {
  name: "",
  email: "",
  phone: "",
  company_name: "",
  designation: "",
  status: "new",
  assigned_to_name: "",
  tags: "",
  notes: "",
};

const LeadForm = ({ initialValues, submitLabel, isSubmitting, onSubmit, onCancel }: LeadFormProps) => {
  const formik = useFormik<LeadFormValues>({
    initialValues: { ...DEFAULTS, ...initialValues },
    validationSchema,
    enableReinitialize: true,
    onSubmit: (values) => onSubmit(values),
  });

  return (
    <Paper sx={{ p: 3, maxWidth: 720 }}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        {submitLabel === "Save" ? "Edit Lead" : "New Lead"}
      </Typography>
      <form onSubmit={formik.handleSubmit}>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Name"
              name="name"
              value={formik.values.name}
              onChange={formik.handleChange}
              error={Boolean(formik.touched.name && formik.errors.name)}
              helperText={formik.touched.name && (formik.errors.name as string)}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Company Name"
              name="company_name"
              value={formik.values.company_name}
              onChange={formik.handleChange}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Email"
              name="email"
              value={formik.values.email}
              onChange={formik.handleChange}
              error={Boolean(formik.touched.email && formik.errors.email)}
              helperText={formik.touched.email && (formik.errors.email as string)}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Phone"
              name="phone"
              value={formik.values.phone}
              onChange={formik.handleChange}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Designation"
              name="designation"
              value={formik.values.designation}
              onChange={formik.handleChange}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              select
              fullWidth
              label="Status"
              name="status"
              value={formik.values.status}
              onChange={formik.handleChange}
            >
              {STATUS_OPTIONS.map((s) => (
                <MenuItem key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Assigned To"
              name="assigned_to_name"
              value={formik.values.assigned_to_name}
              onChange={formik.handleChange}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Tags (comma separated)"
              name="tags"
              value={formik.values.tags}
              onChange={formik.handleChange}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              multiline
              minRows={3}
              label="Notes"
              name="notes"
              value={formik.values.notes}
              onChange={formik.handleChange}
            />
          </Grid>
        </Grid>
        <Box sx={{ mt: 3, display: "flex", gap: 2 }}>
          <Button type="submit" variant="contained" disabled={isSubmitting} sx={{ bgcolor: "primary.main !important" }}>
            {submitLabel}
          </Button>
          <Button variant="outlined" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        </Box>
      </form>
    </Paper>
  );
};

export default LeadForm;
