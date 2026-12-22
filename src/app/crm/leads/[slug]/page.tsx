"use client";
import React, { useEffect, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  Grid,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import { useRouter, useParams } from "next/navigation";
import {
  leadApi,
  crmActivityApi,
  currentOrgId,
  errorText,
  Lead,
  TimelineItem,
} from "../../../../services/crmApi";
import { useSnackbar } from "../../../../components/SnackbarProvider";
import DotLoader from "../../../../components/DotLoader";

const timelineLabel = (item: TimelineItem) => {
  if (item.kind === "email") return `Email: ${item.subject || "(no subject)"}`;
  // Mail copied from the shared info@ mailbox.
  if (item.kind === "message" && item.channel === "email")
    return `${item.direction === "inbound" ? "Email received" : "Email sent"}: ${item.subject || "(no subject)"}`;
  if (item.kind === "message") return `${item.channel === "whatsapp" ? "WhatsApp" : "In-app"} message`;
  if (item.type === "stage_change") return "Stage change";
  if (item.type === "followup_task") return "Follow-up task";
  if (item.type === "ai_agent_action") return "AI agent";
  return "Note";
};

const LeadDetailPage = () => {
  const router = useRouter();
  const slug = useParams<{ slug: string }>()?.slug;
  const { showMessage } = useSnackbar();
  const [lead, setLead] = useState<Lead | null>(null);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [posting, setPosting] = useState(false);
  const [converting, setConverting] = useState(false);

  const load = async (leadSlug: string) => {
    setLoading(true);
    try {
      const org = currentOrgId();
      const [leadRes, timelineRes] = await Promise.all([
        leadApi.get(org, leadSlug),
        crmActivityApi.timeline(org, "lead", leadSlug),
      ]);
      if (leadRes.status && leadRes.data) setLead(leadRes.data);
      setTimeline(timelineRes.data || []);
    } catch (error) {
      showMessage(errorText(error, "Could not load lead."), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!slug) return;
    load(slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  if (!slug) return <DotLoader />;

  const handleAddNote = async () => {
    if (!note.trim()) return;
    setPosting(true);
    try {
      const org = currentOrgId();
      await crmActivityApi.create(org, { entity_type: "lead", entity_id: slug, type: "note", body: note.trim() });
      setNote("");
      load(slug);
    } catch (error) {
      showMessage(errorText(error, "Could not add note."), "error");
    } finally {
      setPosting(false);
    }
  };

  const handleConvert = async () => {
    setConverting(true);
    try {
      const org = currentOrgId();
      const res = await leadApi.convert(org, slug);
      if (res.status && res.data) {
        showMessage("Converted to deal.", "success");
        router.push(`/crm/deals/${res.data.deal_id}`);
      } else {
        showMessage(res.message || "Could not convert lead.", "error");
      }
    } catch (error) {
      showMessage(errorText(error, "Could not convert lead."), "error");
    } finally {
      setConverting(false);
    }
  };

  if (loading) return <DotLoader />;
  if (!lead) return null;

  return (
    <Box sx={{ p: 3 }}>
      <Grid container spacing={3}>
        <Grid item xs={12} md={5}>
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <Box>
                <Typography variant="h6">{lead.name || lead.company_name}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {lead.company_name}
                </Typography>
              </Box>
              <Chip label={lead.status} size="small" />
            </Box>
            <Divider sx={{ my: 2 }} />
            <Typography variant="body2">Email: {lead.email || "-"}</Typography>
            <Typography variant="body2">Phone: {lead.phone || "-"}</Typography>
            <Typography variant="body2">Designation: {lead.designation || "-"}</Typography>
            <Typography variant="body2">Source: {lead.source}</Typography>
            <Typography variant="body2">Score: {lead.score}</Typography>
            <Typography variant="body2">Assigned to: {lead.assigned_to_name || "-"}</Typography>
            <Box sx={{ mt: 1 }}>
              {(lead.tags || []).map((t) => (
                <Chip key={t} label={t} size="small" sx={{ mr: 0.5, mb: 0.5 }} />
              ))}
            </Box>
            {lead.notes && (
              <Typography variant="body2" sx={{ mt: 2, whiteSpace: "pre-wrap" }}>
                {lead.notes}
              </Typography>
            )}
            <Box sx={{ mt: 3, display: "flex", gap: 1 }}>
              <Button startIcon={<EditOutlinedIcon />} variant="outlined" onClick={() => router.push(`/crm/leads/edit/${lead.lead_id}`)}>
                Edit
              </Button>
              {lead.status !== "converted" && (
                <Button
                  startIcon={<TrendingUpOutlinedIcon />}
                  variant="contained"
                  sx={{ bgcolor: "primary.main !important" }}
                  disabled={converting}
                  onClick={handleConvert}
                >
                  Convert to Deal
                </Button>
              )}
              {lead.converted_to_deal_id && (
                <Button variant="text" onClick={() => router.push(`/crm/deals/${lead.converted_to_deal_id}`)}>
                  View Deal
                </Button>
              )}
            </Box>
          </Paper>
        </Grid>

        <Grid item xs={12} md={7}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Timeline
            </Typography>
            <Box sx={{ display: "flex", gap: 1, mb: 3 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Add a note..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddNote()}
              />
              <Button variant="contained" disabled={posting} onClick={handleAddNote} sx={{ bgcolor: "primary.main !important" }}>
                Add
              </Button>
            </Box>

            {timeline.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                No activity yet.
              </Typography>
            )}
            {timeline.map((item, idx) => (
              <Box key={idx} sx={{ display: "flex", gap: 2, mb: 2 }}>
                <Avatar sx={{ width: 32, height: 32, bgcolor: item.ai_generated ? "secondary.main" : "primary.main" }}>
                  {item.ai_generated ? "AI" : (item.created_by_actor_name || "?").charAt(0).toUpperCase()}
                </Avatar>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {timelineLabel(item)}
                  </Typography>
                  <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
                    {item.body || item.subject || item.to_email || ""}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {new Date(item.created_at || item.createdAt).toLocaleString()}
                    {item.created_by_actor_name ? ` · ${item.created_by_actor_name}` : ""}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default LeadDetailPage;
