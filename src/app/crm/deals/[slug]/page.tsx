"use client";
import React, { useEffect, useState } from "react";
import { Avatar, Box, Button, Chip, Divider, Grid, MenuItem, Paper, TextField, Typography } from "@mui/material";
import { useParams } from "next/navigation";
import {
  dealApi,
  pipelineStageApi,
  crmActivityApi,
  currentOrgId,
  errorText,
  Deal,
  PipelineStage,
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
  if (item.type === "ai_agent_action") return "AI agent";
  return "Note";
};

const DealDetailPage = () => {
  const slug = useParams<{ slug: string }>()?.slug;
  const { showMessage } = useSnackbar();
  const [deal, setDeal] = useState<Deal | null>(null);
  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [posting, setPosting] = useState(false);

  const load = async (dealSlug: string) => {
    setLoading(true);
    try {
      const org = currentOrgId();
      const [dealRes, stageRes, timelineRes] = await Promise.all([
        dealApi.get(org, dealSlug),
        pipelineStageApi.list(org),
        crmActivityApi.timeline(org, "deal", dealSlug),
      ]);
      if (dealRes.status && dealRes.data) setDeal(dealRes.data);
      setStages(stageRes.data || []);
      setTimeline(timelineRes.data || []);
    } catch (error) {
      showMessage(errorText(error, "Could not load deal."), "error");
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

  const handleStageChange = async (stageId: string) => {
    if (!deal) return;
    try {
      const org = currentOrgId();
      const res = await dealApi.updateStage(org, deal.deal_id, stageId);
      if (res.status && res.data) setDeal(res.data);
      load(slug);
    } catch (error) {
      showMessage(errorText(error, "Could not update stage."), "error");
    }
  };

  const handleAddNote = async () => {
    if (!note.trim() || !deal) return;
    setPosting(true);
    try {
      const org = currentOrgId();
      await crmActivityApi.create(org, { entity_type: "deal", entity_id: deal.deal_id, type: "note", body: note.trim() });
      setNote("");
      load(slug);
    } catch (error) {
      showMessage(errorText(error, "Could not add note."), "error");
    } finally {
      setPosting(false);
    }
  };

  if (loading) return <DotLoader />;
  if (!deal) return null;

  return (
    <Box sx={{ p: 3 }}>
      <Grid container spacing={3}>
        <Grid item xs={12} md={5}>
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <Typography variant="h6">{deal.title}</Typography>
              <Chip label={deal.status} size="small" color={deal.status === "won" ? "success" : deal.status === "lost" ? "error" : "default"} />
            </Box>
            <Divider sx={{ my: 2 }} />
            <Typography variant="body2">
              Value: {deal.currency} {deal.value?.toLocaleString()}
            </Typography>
            <Typography variant="body2">Assigned to: {deal.assigned_to_name || "-"}</Typography>
            <Box sx={{ mt: 2 }}>
              <TextField select fullWidth size="small" label="Stage" value={deal.stage_id} onChange={(e) => handleStageChange(e.target.value)}>
                {stages.map((s) => (
                  <MenuItem key={s.stage_id} value={s.stage_id}>
                    {s.name}
                  </MenuItem>
                ))}
              </TextField>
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
                    {item.body || item.subject || ""}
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

export default DealDetailPage;
