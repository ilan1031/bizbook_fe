"use client";
import { yupField } from "../../../../../utils/yupField";
import React, { useEffect, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  Box,
  Divider,
  Button,
  Container,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Tab,
  Tabs,
  TextField,
  Typography,
  Tooltip,
  Toolbar,
  FormControlLabel,
  FormControl,
  InputLabel,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import EmailIcon from "@mui/icons-material/Email";
import PhoneIcon from "@mui/icons-material/Phone";
import MobileIcon from "@mui/icons-material/PhoneIphoneOutlined";
import AddressFormClient from "../../../../common/address/Address";
import OtherDetailsCustomer from "../../../../common/otherdetailscustomer/OtherDetailsCustomer";
import ContactPersonTable from "../../../../common/contactperson/ContactPersonTable";
import { styled } from "@mui/system";
import { useParams, useRouter } from "next/navigation";
import apiService from "../../../../../../src/services/axiosService";
import { useSnackbar } from "../../../../../../src/components/SnackbarProvider";

// TabPanel component for handling tab content
function TabPanel(props) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`tabpanel-${index}`}
      aria-labelledby={`tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 2 }}>{children}</Box>}
    </div>
  );
}

const defaultContactPerson = {
  salutation: "",
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  phone_formatted: "",
  mobile: "",
  mobile_formatted: "",
  mobile_country_code: "",
  mobile_code_formatted: "",
  department: "",
  designation: "",
  skype: "",
  fax: "",
  zcrm_contact_id: "",
  is_from_crm: false,
  is_portal_mfa_enabled: false,
  is_added_in_portal: false,
  can_invite: false,
  is_primary_contact: false,
  portal_access: false,
  is_portal_invitation_accepted: false,
  is_sms_enabled_for_cp: false,
  photo_url: "",
  communication_preference: {
    is_email_enabled: false,
  },
};

const CustomerForm = (_props?: any) => {
  const [tabValue, setTabValue] = useState<number>(0);
  const [displayNameOptions, setDisplayNameOptions] = useState<any>([]);
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [contactData, setContactData] = useState<any>(null);
  const params = useParams()!;
  const uniqueId = params.slug;

  // Initialize default values for the contact persons array
  const organization_id = localStorage.getItem("organization_id");

  // Update display name options dynamically
  const updateDisplayNameOptions = () => {
    const { first_name, last_name, contact_salutation, company_name } =
      formik.values;
    let options: any[] = [];
    if (contact_salutation && first_name && last_name) {
      options.push(`${contact_salutation} ${first_name} ${last_name}`);
    }
    if (first_name && last_name) {
      options.push(`${first_name} ${last_name}`);
    }
    if (first_name) {
      options.push(first_name);
    }
    if (last_name) {
      options.push(last_name);
    }
    if (company_name) {
      options.push(company_name);
    }
    setDisplayNameOptions([...new Set(options)]); // Remove duplicates
  };

  // Form validation schema
  const fieldVisibility = {
    "Registered Business - Regular": [
      "gst_no",
      "business_legal_name",
      "business_trade_name",
      "place_of_contact",
    ],
    "Registered Business - Composition": [
      "gst_no",
      "business_legal_name",
      "business_trade_name",
      "place_of_contact",
    ],
    "Unregistered Business": ["place_of_contact"],
    Consumer: ["place_of_contact"],
    Overseas: [] as any[],
    "Special Economic Zone": [
      "gst_no",
      "business_legal_name",
      "business_trade_name",
      "place_of_contact",
    ],
    "Deemed Export": [
      "gst_no",
      "business_legal_name",
      "business_trade_name",
      "place_of_contact",
    ],
    "Tax Deductor": [
      "gst_no",
      "business_legal_name",
      "business_trade_name",
      "place_of_contact",
    ],
    "SEZ Developer": [
      "gst_no",
      "business_legal_name",
      "business_trade_name",
      "place_of_contact",
    ],
  };

  // Form validation schema
  const validationSchema = Yup.object({
    contact_name: Yup.string().required("Display name is required"),
    email: Yup.string().email("Invalid email address"),
    phone: Yup.string().matches(
      /^\d{10}$/,
      "Phone number must be exactly 10 digits"
    ),
    mobile: Yup.string().matches(
      /^\d{10}$/,
      "Mobile number must be exactly 10 digits"
    ),
    pan_no: Yup.string().matches(
      /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/,
      "Invalid PAN format (e.g., ABCDE1234F)"
    ),
    gst_treatment: Yup.string().required("GST Treatment is required"),

    gst_no: Yup.string().when("gst_treatment", (gst_treatment, schema) => {
      if (
        fieldVisibility[gst_treatment as any]?.includes("gst_no") &&
        formik.values.gst_treatment !== ""
      ) {
        return schema
          .required("GST number is required")
          .test("gstin", "Invalid GSTIN", yupField("gstin"));
      }
      return schema.notRequired();
    }),

    legal_name: Yup.string().when("gst_treatment", (gst_treatment, schema) => {
      if (formik.values.gst_treatment !== "") {
        return fieldVisibility[gst_treatment as any]?.includes("business_legal_name")
          ? schema.required("Business legal name is required")
          : schema.notRequired();
      }
      return schema.notRequired();
    }),

    trader_name: Yup.string().when("gst_treatment", (gst_treatment, schema) => {
      if (formik.values.gst_treatment !== "") {
        return fieldVisibility[gst_treatment as any]?.includes("business_trade_name")
          ? schema.required("Business trade name is required")
          : schema.notRequired();
      }
      return schema.notRequired();
    }),

    place_of_contact: Yup.string().when(
      "gst_treatment",
      (gst_treatment, schema) => {
        if (formik.values.gst_treatment !== "") {
          return fieldVisibility[gst_treatment as any]?.includes("place_of_contact")
            ? schema.required("Place of supply is required")
            : schema.notRequired();
        }
        return schema.notRequired();
      }
    ),
  });

  const { showMessage } = useSnackbar();

  // Initialize formik
  const formik = useFormik<any>({
    initialValues: {
      // Primary details
      admin_id: "",
      contact_name: "",
      gst_treatment: "",
      profile_image: null,
      company_name: "",
      is_bulk_export_exist: false,
      contact_tax_information: "",
      first_name: "",
      last_name: "",
      designation: "",
      department: "",
      website: "",
      is_bcy_only_contact: false,
      is_credit_limit_migration_completed: false,
      language_code: "",
      language_code_formatted: "",
      contact_salutation: "",
      email: "",
      phone: "",
      mobile: "",
      invited_by: "",
      portal_status: "",
      portal_status_formatted: "",
      is_client_review_asked: false,
      has_transaction: false,
      contact_type: "Customer", // Setting default as vendor
      customer_sub_type: "Business",
      customer_sub_type_formatted: "",
      owner_id: "",
      owner_name: "",
      source: "",
      source_formatted: "",
      twitter: "",
      facebook: "",
      is_crm_customer: false,
      is_linked_with_zohocrm: false,
      is_gapps_customer: false,
      primary_contact_id: "",
      zcrm_account_id: "",
      zcrm_contact_id: "",
      crm_owner_id: "",
      payment_terms: 0, // Changed to number type
      payment_terms_label: "",
      payment_terms_id: "",
      credit_limit_exceeded_amount: 0,
      credit_limit_exceeded_amount_formatted: "",
      currency_id: "",
      currency_code: "INR- Indian Rupee",
      currency_symbol: "",
      price_precision: 0,
      exchange_rate: 1.0,
      can_show_customer_ob: true,
      opening_balance_amount: 0,
      opening_balance_amount_formatted: "",
      outstanding_receivable_amount: 0,
      outstanding_payable_amount: 0,
      unused_credits_receivable_amount: 0,
      unused_retainer_payments: 0,
      status: "active",
      status_formatted: "Active",
      payment_reminder_enabled: false,
      is_sms_enabled: false,
      is_portal_enabled: false,
      is_consent_agreed: false,
      consent_date: "",
      is_client_review_settings_enabled: false,
      is_taxable: true,
      tax_exemption_code: "",
      tax_id: "",
      tds_tax_id: "",
      tax_name: "",
      tax_name_formatted: "",
      tax_percentage: "",
      country_code: "",
      country_code_formatted: "",
      place_of_contact: "",
      place_of_contact_formatted: "",
      gst_no: "",
      pan_no: "",
      trader_name: "",
      legal_name: "",
      vat_reg_no: "",
      tax_treatment: "",
      contact_category: "",
      sales_channel: "",
      portal_receipt_count: 0,
      notes: "",
      created_time: "",
      created_by_name: "",
      deleted_at: null,
      billing_address: {} as any,
      shipping_address: {} as any,
      // Contact persons tab
      contact_persons: [],
      // Remarks tab
      remarks: "",
    },
    validationSchema,
    onSubmit: async (values) => {
      try {
        setIsSubmitting(true);
        // Format the current date for updated_time
        const currentDate = new Date().toISOString();

        // Prepare formatted data for submission
        let paymentTermsValue = 0;
        switch (values.payment_terms) {
          case "Due On Receipt":
            paymentTermsValue = 0;
            break;
          case "Net 15":
            paymentTermsValue = 15;
            break;
          case "Net 30":
            paymentTermsValue = 30;
            break;
          case "Net 45":
            paymentTermsValue = 45;
            break;
          case "Net 60":
            paymentTermsValue = 60;
            break;
          default:
            paymentTermsValue = 0;
        }

        const formattedData = {
          ...values,
          contact_type: "Customer",
          updated_time: currentDate,
          portal_status: formik.values.is_portal_enabled
            ? "enabled"
            : "disabled",
          portal_status_formatted: formik.values.is_portal_enabled
            ? "Enabled"
            : "Disabled",
          organization_id: organization_id,
          payment_terms: paymentTermsValue,
          contact_persons: Array.isArray(values.contact_persons)
            ? values.contact_persons
            : [],
          billing_address: Object.keys(values.billing_address).length
            ? values.billing_address
            : {},
          shipping_address: Object.keys(values.shipping_address).length
            ? values.shipping_address
            : {},
        };

        // The fetched contact carries the business's own details; they aren't
        // part of the customer, and a bad value there would block this save.
        delete (formattedData as any).organization;

        // Make API call
        const response = await apiService({
          method: "PUT", // Use PUT for updates, POST for creation
          url: `/api/v1/contact?organization_id=${organization_id}&contact_id=${uniqueId}`,
          data: JSON.stringify(formattedData),
        });
        const data = response.data.data;
        if (data?.contact_id) {
          showMessage("Customer updated successfully", "success");
          router.push(`/sales/customer/${data.contact_id}`);
        } else {
          console.error("Invalid contact_id:", data);
          showMessage("Failed to retrieve customer ID", "error");
        }
      } catch (error) {
        console.error("Error saving Customer details:", error);
        showMessage((error as any)?.message || "Something went wrong", "error");
      } finally {
        setIsSubmitting(false);
      }
    },
  });

  useEffect(() => {
      if (
        formik.values.first_name ||
        formik.values.last_name ||
        formik.values.email ||
        formik.values.phone
      ) {
        // Make a copy of the contact_persons array to avoid mutation issues
        const updatedContactPersons = [
          ...(Array.isArray(formik.values.contact_persons)
            ? formik.values.contact_persons
            : [defaultContactPerson]),
        ];
  
        // If there's no first contact person, create one
        if (updatedContactPersons.length === 0) {
          updatedContactPersons.push({ ...defaultContactPerson });
        }
  
        // Update the first contact person with primary contact info
        updatedContactPersons[0] = {
          ...updatedContactPersons[0],
          salutation:
            formik.values.contact_salutation ||
            updatedContactPersons[0].salutation,
          first_name:
            formik.values.first_name || updatedContactPersons[0].first_name,
          last_name:
            formik.values.last_name || updatedContactPersons[0].last_name,
          email: formik.values.email || updatedContactPersons[0].email,
          phone: formik.values.phone || updatedContactPersons[0].phone,
          mobile: formik.values.mobile || updatedContactPersons[0].mobile,
          is_primary_contact: true,
          can_invite: formik.values.is_portal_enabled ? true : false,
          is_added_in_portal: formik.values.is_portal_enabled ? true : false,
          portal_access: false,
        };
  
        // Update the contact_persons array
        formik.setFieldValue("contact_persons", updatedContactPersons);
      }
    }, [
      formik.values.contact_salutation,
      formik.values.first_name,
      formik.values.last_name,
      formik.values.email,
      formik.values.phone,
      formik.values.mobile,
    ]);

  // Handle tab change
  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  // Get customer data in edit mode
  useEffect(() => {
    if (uniqueId) {
      getCustomerData(uniqueId);
    }
  }, [uniqueId]);

  const getCustomerData = async (uniqueId) => {
    if (!uniqueId) return; // Early exit if uniqueId is missing
    try {
      const response = await apiService({
        method: "GET",
        url: `/api/v1/contact/${uniqueId}`,
        params: {
          organization_id: organization_id,
        },
        file: false,
      });
      const { data } = response.data;
      setContactData(data);

      // Populate Formik values with fetched data
      formik.setValues({
        ...formik.initialValues,
        ...data,
        contact_persons: data.contact_persons || [],
        bank_details: data.bank_details || [],
      });
    } catch (error) {
      console.error("Failed to fetch customer data:", error);
    }
  };

  // Dynamically update display name options
  useEffect(() => {
    updateDisplayNameOptions();
  }, [
    formik.values.first_name,
    formik.values.last_name,
    formik.values.contact_salutation,
    formik.values.company_name,
  ]);

  const handleCancel = () => {
    router.push(`/sales/customer/${uniqueId}`);
  };

  return (
    <>
      <Toolbar
        sx={{
          display: "flex" as const,
          justifyContent: "space-between" as const,
          padding: "0px",
        }}
      >
        <Box>
          <Typography variant="h6" component="h1">
            Edit Customer
          </Typography>
          <Typography variant={"bottom" as any}>
            
          </Typography>
        </Box>
        <Box>
          <IconButton aria-label="Help" onClick={() => window.dispatchEvent(new Event("bizbooks:help"))}
            sx={{
              backgroundColor: "#ff9800",
              color: "white",
              borderRadius: 1,
              "&:hover": { backgroundColor: "#e68900" },
              fontSize: "13px",
              width: "31px",
              fontWeight: 800,
            }}
          >
            ?
          </IconButton>
        </Box>
      </Toolbar>
      <Divider />
      <form onSubmit={formik.handleSubmit}>
        <Container maxWidth="md" sx={{ mt: 2, px: 2, ml: 1, width: "auto" /* 100% plus ml was 8px too wide */ }}>
          <Grid container spacing={2}>
            {/* Customer Type */}
            <Grid item xs={12}>
              <Grid container spacing={1} alignItems="center">
                {/* Label */}
                <Grid item xs={3}>
                  <Typography variant="subtitle2">Customer Type</Typography>
                </Grid>

                {/* Combined Input + Search */}
                <Grid
                  item
                  sx={{
                    display: "flex" as const,
                  }}
                >
                  <RadioGroup
                    row
                    name="customer_sub_type"
                    value={formik.values.customer_sub_type}
                    onChange={formik.handleChange}
                  >
                    <FormControlLabel
                      value="Business"
                      control={
                        <Radio
                          sx={{ "& .MuiSvgIcon-root": { fontSize: 20 } }}
                        />
                      }
                      label={
                        <Typography sx={{ fontSize: "14px" }}>
                          Business
                        </Typography>
                      }
                    />
                    <FormControlLabel
                      value="Individual"
                      control={
                        <Radio
                          sx={{ "& .MuiSvgIcon-root": { fontSize: 20 } }}
                        />
                      }
                      label={
                        <Typography sx={{ fontSize: "14px" }}>
                          Individual
                        </Typography>
                      }
                    />
                  </RadioGroup>
                </Grid>
              </Grid>
            </Grid>

            {/* Primary Contact Section */}
            <Grid item xs={12}>
              <Grid container spacing={1} alignItems="center">
                <Grid item xs={3}>
                  <Box sx={{ display: "flex" as const, alignItems: "center" as const }}>
                    <Typography variant="body1" sx={{ fontSize: "13px" }}>
                      Primary Contact
                    </Typography>
                    <Tooltip title="Primary contact information">
                      <InfoOutlinedIcon
                        fontSize="small"
                        sx={{
                          ml: 0.5,
                          color: "text.secondary",
                          fontSize: "16px",
                        }}
                      />
                    </Tooltip>
                  </Box>
                </Grid>
                <Grid item xs={9}>
                  <Box sx={{ display: "flex" as const, gap: 1 }}>
                    <FormControl size="small" sx={{ width: "110px" }}>
                      <InputLabel
                        id="salutation-label"
                        sx={{ fontSize: "13px" }}
                      >
                        Salutation
                      </InputLabel>
                      <Select
                        labelId="salutation-label"
                        id="contact_salutation"
                        name="contact_salutation"
                        value={formik.values.contact_salutation}
                        onChange={(e) => {
                          formik.handleChange(e);
                        }}
                        error={
                          formik.touched.contact_salutation &&
                          Boolean((formik.errors.contact_salutation as any))
                        }
                        label="Salutation"
                        sx={{ fontSize: "13px" }}
                      >
                        <MenuItem value="Mr.">Mr.</MenuItem>
                        <MenuItem value="Mrs.">Mrs.</MenuItem>
                        <MenuItem value="Ms.">Ms.</MenuItem>
                        <MenuItem value="Dr.">Dr.</MenuItem>
                      </Select>
                    </FormControl>
                    <TextField
                      size="small"
                      id="first_name"
                      name="first_name"
                      label="First Name"
                      value={formik.values.first_name}
                      onChange={(e) => {
                        formik.handleChange(e);
                      }}
                      error={
                        formik.touched.first_name &&
                        Boolean((formik.errors.first_name as any))
                      }
                      helperText={
                        formik.touched.first_name && (formik.errors.first_name as any)
                      }
                      InputLabelProps={{ sx: { fontSize: "13px" } }}
                      InputProps={{ sx: { fontSize: "13px" } }}
                    />
                    <TextField
                      size="small"
                      id="last_name"
                      name="last_name"
                      label="Last Name"
                      value={formik.values.last_name}
                      onChange={(e) => {
                        formik.handleChange(e);
                      }}
                      error={
                        formik.touched.last_name &&
                        Boolean((formik.errors.last_name as any))
                      }
                      helperText={
                        formik.touched.last_name && (formik.errors.last_name as any)
                      }
                      InputLabelProps={{ sx: { fontSize: "13px" } }}
                      InputProps={{ sx: { fontSize: "13px" } }}
                    />
                  </Box>
                </Grid>
              </Grid>
            </Grid>

            {/* Company Name */}
            <Grid item xs={12}>
              <Grid container spacing={1} alignItems="center">
                <Grid item xs={3}>
                  <Typography variant="body1" sx={{ fontSize: "13px" }}>
                    Company Name
                  </Typography>
                </Grid>
                <Grid item xs={5}>
                  <TextField
                    fullWidth
                    size="small"
                    id="company_name"
                    name="company_name"
                    label="Company Name"
                    value={formik.values.company_name}
                    onChange={(e) => {
                      formik.handleChange(e);
                    }}
                    error={
                      formik.touched.company_name &&
                      Boolean((formik.errors.company_name as any))
                    }
                    helperText={
                      formik.touched.company_name && (formik.errors.company_name as any)
                    }
                    InputLabelProps={{ sx: { fontSize: "13px" } }}
                    InputProps={{ sx: { fontSize: "13px" } }}
                  />
                </Grid>
              </Grid>
            </Grid>

            {/* Display Name */}
            <Grid item xs={12}>
              <Grid container spacing={1} alignItems="center">
                <Grid item xs={3}>
                  <Box sx={{ display: "flex" as const, alignItems: "center" as const }}>
                    <Typography
                      variant="body1"
                      sx={{ fontSize: "13px", color: "#d6141d" }}
                    >
                      Display Name*
                    </Typography>
                    <Tooltip title="Name displayed on documents">
                      <InfoOutlinedIcon
                        fontSize="small"
                        sx={{
                          ml: 0.5,
                          color: "text.secondary",
                          fontSize: "16px",
                        }}
                      />
                    </Tooltip>
                  </Box>
                </Grid>
                <Grid item xs={5}>
                  <FormControl fullWidth size="small">
                    <Select
                      id="contact_name"
                      name="contact_name"
                      value={formik.values.contact_name}
                      onChange={formik.handleChange}
                      error={
                        formik.touched.contact_name &&
                        Boolean((formik.errors.contact_name as any))
                      }
                      displayEmpty
                      sx={{ fontSize: "13px" }}
                      renderValue={(selected: any) => {
                        if (!selected) {
                          return (
                            <span style={{ color: "#888" }}>
                              Select or type to add
                            </span>
                          );
                        }
                        return selected;
                      }}
                      MenuProps={{
                        PaperProps: {
                          sx: {
                            "& .MuiMenuItem-root": {
                              fontSize: "13px", // ✅ Control font size for all MenuItems
                            },
                          },
                        },
                      }}
                    >
                      {/* Default Option */}
                      <MenuItem value="" disabled>
                        Select or type to add
                      </MenuItem>
                      {/* Dynamically Added Options */}
                      {displayNameOptions.map((option, index) => (
                        <MenuItem key={index} value={option}>
                          {option}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
            </Grid>

            {/* Email Address */}
            <Grid item xs={12}>
              <Grid container spacing={1} alignItems="center">
                <Grid item xs={3}>
                  <Box sx={{ display: "flex" as const, alignItems: "center" as const }}>
                    <Typography variant="body1" sx={{ fontSize: "13px" }}>
                      Email Address
                    </Typography>
                    <Tooltip title="Email for communication">
                      <InfoOutlinedIcon
                        fontSize="small"
                        sx={{
                          ml: 0.5,
                          color: "text.secondary",
                          fontSize: "16px",
                        }}
                      />
                    </Tooltip>
                  </Box>
                </Grid>
                <Grid item xs={5}>
                  <TextField
                    fullWidth
                    size="small"
                    id="email"
                    name="email"
                    value={formik.values.email}
                    onChange={formik.handleChange}
                    error={formik.touched.email && Boolean((formik.errors.email as any))}
                    helperText={formik.touched.email && (formik.errors.email as any)}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <EmailIcon
                            fontSize="small"
                            sx={{ fontSize: "18px" }}
                          />
                        </InputAdornment>
                      ),
                      sx: { fontSize: "13px" },
                    }}
                    InputLabelProps={{ sx: { fontSize: "13px" } }}
                  />
                </Grid>
              </Grid>
            </Grid>

            {/* Phone Numbers */}
            <Grid item xs={12}>
              <Grid container spacing={1} alignItems="center">
                <Grid item xs={3}>
                  <Box sx={{ display: "flex" as const, alignItems: "center" as const }}>
                    <Typography variant="body1" sx={{ fontSize: "13px" }}>
                      Phone
                    </Typography>
                    <Tooltip title="Contact phone numbers">
                      <InfoOutlinedIcon
                        fontSize="small"
                        sx={{
                          ml: 0.5,
                          color: "text.secondary",
                          fontSize: "16px",
                        }}
                      />
                    </Tooltip>
                  </Box>
                </Grid>
                <Grid item xs={5}>
                  <Box sx={{ display: "flex" as const, gap: 1 }}>
                    <TextField
                      size="small"
                      id="phone"
                      name="phone"
                      placeholder="Work Phone"
                      value={formik.values.phone}
                      onChange={formik.handleChange}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PhoneIcon
                              fontSize="small"
                              sx={{ fontSize: "18px" }}
                            />
                          </InputAdornment>
                        ),
                        sx: { fontSize: "13px" },
                      }}
                      sx={{ flex: 1 }}
                    />
                    <TextField
                      size="small"
                      id="mobile"
                      name="mobile"
                      placeholder="Mobile"
                      value={formik.values.mobile}
                      onChange={formik.handleChange}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <MobileIcon
                              fontSize="small"
                              sx={{ fontSize: "18px" }}
                            />
                          </InputAdornment>
                        ),
                        sx: { fontSize: "13px" },
                      }}
                      sx={{ flex: 1 }}
                    />
                  </Box>
                </Grid>
              </Grid>
            </Grid>
          </Grid>

          {/* Tabs Section */}
          <Box sx={{ width: "100%", mt: 5 }}>
            <Box
              sx={{
                borderBottom: "1px solid #e0e0e0",
                mb: 3,
              }}
            >
              <Tabs
                value={tabValue}
                onChange={handleTabChange}
                aria-label="customer details tabs"
                variant="scrollable" // tabs past the edge scroll instead of being cut off
                scrollButtons="auto"
                TabIndicatorProps={{
                  style: {
                    backgroundColor: "#1976d2",
                    height: "3px",
                  },
                }}
                sx={{
                  "& .MuiTab-root": {
                    fontSize: "13px",
                    fontWeight: "normal" as const,
                    textTransform: "none" as const,
                    minWidth: "auto",
                    py: 1,
                    px: 2,
                  },
                }}
              >
                <Tab
                  label="Other Details"
                  sx={{
                    fontWeight: tabValue === 0 ? "bold" : "normal",
                    borderBottom: tabValue === 0 ? "3px solid #1976d2" : "none",
                  }}
                />
                <Tab
                  label="Address"
                  sx={{
                    fontWeight: tabValue === 1 ? "bold" : "normal",
                  }}
                />
                <Tab
                  label="Contact Persons"
                  sx={{
                    fontWeight: tabValue === 2 ? "bold" : "normal",
                  }}
                />
                <Tab
                  label="Custom Fields"
                  sx={{
                    fontWeight: tabValue === 3 ? "bold" : "normal",
                  }}
                />
                <Tab
                  label="Reporting Tags"
                  sx={{
                    fontWeight: tabValue === 4 ? "bold" : "normal",
                  }}
                />
                <Tab
                  label="Remarks"
                  sx={{
                    fontWeight: tabValue === 5 ? "bold" : "normal",
                  }}
                />
              </Tabs>
            </Box>

            {/* Other Details Tab */}
            <TabPanel value={tabValue} index={0}>
              <Grid sx={{ my: -4, mx: -3 }}>{/* lines up with the fields above the tabs */}
                <OtherDetailsCustomer formik={formik} />
              </Grid>
            </TabPanel>

            {/* Address Tab */}
            <TabPanel value={tabValue} index={1}>
              <Grid sx={{ margin: -3 }}>
                <AddressFormClient formik={formik} />
              </Grid>
            </TabPanel>

            {/* Contact Persons Tab */}
            <TabPanel value={tabValue} index={2}>
              <Grid sx={{ margin: -3 }}>
                <ContactPersonTable formik={formik} />
              </Grid>
            </TabPanel>

            {/* Custom Fields Tab */}
            <TabPanel value={tabValue} index={3}>
              <Typography
                sx={{ fontSize: "13px", textAlign: "center" as const, margin: "30px" }}
              >
                Start adding custom fields for your Customers and customers by
                going to Settings Preferences Customers and customers. You can
                also refine the address format of your Customers and customers
                from there.
              </Typography>
            </TabPanel>

            {/* Reporting Tags Tab */}
            <TabPanel value={tabValue} index={4}>
              <Typography
                sx={{ fontSize: "13px", textAlign: "center" as const, margin: "30px" }}
              >
                Youve not created any Reporting Tags. Start creating reporting
                tags by going to More Settings Reporting Tags
              </Typography>
            </TabPanel>

            {/* Remarks Tab */}
            <TabPanel value={tabValue} index={5}>
              <Grid>
                <Typography component="div" sx={{ display: "flex" as const, fontSize: "13px" }}>
                  <Typography sx={{ fontWeight: 550, fontSize: "13px", mr: 1 }}>
                    Remarks
                  </Typography>
                  (For Internal Use)
                </Typography>
                {/* Input Box */}
                <Box sx={{ mt: 2 }}>
                  <TextField
                    sx={{ width: "100%", maxWidth: 700 }}
                    variant="outlined"
                    size="small"
                    multiline
                    rows={3}
                    name="remarks"
                    value={formik.values.remarks}
                    onChange={formik.handleChange}
                  />
                </Box>
              </Grid>
            </TabPanel>
          </Box>
        </Container>
        <Box
          sx={{
            position: "fixed" as const,
            bottom: 0,
            left: "var(--content-left, 0px)", // end at the window edge, not past it
            right: 0,
            backgroundColor: "#fff",
            p: 2,
            display: "flex" as const,
            gap: 2,
            boxShadow: "0 -2px 8px rgba(0, 0, 0, 0.1)",
          }}
        >
          <Button
            type="submit"
            variant="contained"
            color="primary"
            sx={{ textTransform: "none" as const }}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving..." : "Save"}
          </Button>
          <Button
            variant="outlined"
            color="primary"
            sx={{ textTransform: "none" as const }}
            onClick={() => handleCancel()}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
        </Box>
      </form>
    </>
  );
};

export default CustomerForm;
