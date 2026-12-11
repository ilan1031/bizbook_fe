"use client";
import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  Chip,
  IconButton,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Toolbar,
  Typography,
  Tooltip,
} from "@mui/material";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import ContactsOutlinedIcon from "@mui/icons-material/ContactsOutlined";
import { useRouter } from "next/navigation";
import { leadApi, currentOrgId, errorText, Lead, LeadStatus } from "../../../services/crmApi";
import { useSnackbar } from "../../../components/SnackbarProvider";
import DotLoader from "../../../components/DotLoader";

const STATUS_COLOR: Record<LeadStatus, "default" | "primary" | "success" | "warning" | "error"> = {
  new: "default",
  contacted: "primary",
  qualified: "warning",
  unqualified: "error",
  converted: "success",
  lost: "error",
};

const LeadsPage = () => {
  const router = useRouter();
  const { showMessage } = useSnackbar();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const org = currentOrgId();
      const res = await leadApi.list(org, { search: search || undefined, status: status || undefined });
      setLeads(res.data || []);
    } catch (error) {
      showMessage(errorText(error, "Could not load leads."), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleImportContacts = async () => {
    try {
      const org = currentOrgId();
      const res = await leadApi.importFromContacts(org);
      showMessage(res.message || "Imported.", "success");
      fetchLeads();
    } catch (error) {
      showMessage(errorText(error, "Could not import contacts."), "error");
    }
  };

  const handleCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const org = currentOrgId();
      const res = await leadApi.importCsv(org, file);
      showMessage(res.message || "Imported.", "success");
      fetchLeads();
    } catch (error) {
      showMessage(errorText(error, "Could not import CSV."), "error");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Toolbar sx={{ display: "flex", justifyContent: "space-between", px: 0 }}>
        <Typography variant="h6">Leads</Typography>
        <Box sx={{ display: "flex", gap: 1 }}>
          <Tooltip title="Create a lead for every existing customer/vendor contact that isn't a lead yet">
            <Button startIcon={<ContactsOutlinedIcon />} variant="outlined" onClick={handleImportContacts}>
              Mine Contacts
            </Button>
          </Tooltip>
          <Button startIcon={<UploadFileOutlinedIcon />} variant="outlined" onClick={() => fileInputRef.current?.click()}>
            Import CSV
          </Button>
          <input ref={fileInputRef} type="file" accept=".csv" hidden onChange={handleCsvFile} />
          <Button
            startIcon={<AddOutlinedIcon />}
            variant="contained"
            sx={{ bgcolor: "primary.main !important" }}
            onClick={() => router.push("/crm/leads/create")}
          >
            New Lead
          </Button>
        </Box>
      </Toolbar>

      <Box sx={{ display: "flex", gap: 2, mb: 2 }}>
        <TextField
          size="small"
          placeholder="Search name, email, company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && fetchLeads()}
          sx={{ minWidth: 280 }}
        />
        <TextField select size="small" label="Status" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ minWidth: 160 }}>
          <MenuItem value="">All</MenuItem>
          {Object.keys(STATUS_COLOR).map((s) => (
            <MenuItem key={s} value={s}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </MenuItem>
          ))}
        </TextField>
        <Button variant="outlined" onClick={fetchLeads}>
          Filter
        </Button>
      </Box>

      {loading ? (
        <DotLoader />
      ) : (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Company</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Phone</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Score</TableCell>
                <TableCell>Assigned To</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {leads.map((lead) => (
                <TableRow
                  key={lead._id}
                  hover
                  sx={{ cursor: "pointer" }}
                  onClick={() => router.push(`/crm/leads/${lead.lead_id}`)}
                >
                  <TableCell>{lead.name || "-"}</TableCell>
                  <TableCell>{lead.company_name || "-"}</TableCell>
                  <TableCell>{lead.email || "-"}</TableCell>
                  <TableCell>{lead.phone || "-"}</TableCell>
                  <TableCell>
                    <Chip size="small" label={lead.status} color={STATUS_COLOR[lead.status]} />
                  </TableCell>
                  <TableCell>{lead.score}</TableCell>
                  <TableCell>{lead.assigned_to_name || "-"}</TableCell>
                </TableRow>
              ))}
              {leads.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    No leads yet. Create one, mine your existing contacts, or import a CSV.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};

export default LeadsPage;
