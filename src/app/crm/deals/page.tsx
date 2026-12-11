"use client";
import React, { useEffect, useMemo, useState } from "react";
import { Box, Button, Chip, Paper, Toolbar, Typography } from "@mui/material";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import { DragDropContext, Draggable, Droppable, DropResult } from "@hello-pangea/dnd";
import { useRouter } from "next/navigation";
import { dealApi, pipelineStageApi, currentOrgId, errorText, Deal, PipelineStage } from "../../../services/crmApi";
import { useSnackbar } from "../../../components/SnackbarProvider";
import DotLoader from "../../../components/DotLoader";

const DealsBoard = () => {
  const router = useRouter();
  const { showMessage } = useSnackbar();
  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const org = currentOrgId();
      const [stageRes, dealRes] = await Promise.all([pipelineStageApi.list(org), dealApi.list(org)]);
      setStages(stageRes.data || []);
      setDeals(dealRes.data || []);
    } catch (error) {
      showMessage(errorText(error, "Could not load the pipeline."), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dealsByStage = useMemo(() => {
    const map: Record<string, Deal[]> = {};
    for (const stage of stages) map[stage.stage_id] = [];
    for (const deal of deals) {
      if (!map[deal.stage_id]) map[deal.stage_id] = [];
      map[deal.stage_id].push(deal);
    }
    return map;
  }, [stages, deals]);

  const handleDragEnd = async (result: DropResult) => {
    const { source, destination, draggableId } = result;
    if (!destination || destination.droppableId === source.droppableId) return;

    const dealId = draggableId;
    const newStageId = destination.droppableId;
    setDeals((prev) => prev.map((d) => (d.deal_id === dealId ? { ...d, stage_id: newStageId } : d)));

    try {
      const org = currentOrgId();
      await dealApi.updateStage(org, dealId, newStageId);
    } catch (error) {
      showMessage(errorText(error, "Could not move the deal."), "error");
      load();
    }
  };

  if (loading) return <DotLoader />;

  return (
    <Box sx={{ p: 3 }}>
      <Toolbar sx={{ display: "flex", justifyContent: "space-between", px: 0 }}>
        <Typography variant="h6">Deals Pipeline</Typography>
        <Button
          startIcon={<AddOutlinedIcon />}
          variant="contained"
          sx={{ bgcolor: "primary.main !important" }}
          onClick={() => router.push("/crm/deals/create")}
        >
          New Deal
        </Button>
      </Toolbar>

      <DragDropContext onDragEnd={handleDragEnd}>
        <Box sx={{ display: "flex", gap: 2, overflowX: "auto", pb: 2 }}>
          {stages.map((stage) => {
            const stageDeals = dealsByStage[stage.stage_id] || [];
            const total = stageDeals.reduce((sum, d) => sum + (d.value || 0), 0);
            return (
              <Droppable droppableId={stage.stage_id} key={stage.stage_id}>
                {(provided) => (
                  <Paper
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    sx={{ minWidth: 260, width: 260, p: 1.5, bgcolor: "background.default", flexShrink: 0 }}
                  >
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                      <Typography variant="subtitle2">{stage.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {stageDeals.length}
                      </Typography>
                    </Box>
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
                      {total.toLocaleString()} total
                    </Typography>
                    {stageDeals.map((deal, index) => (
                      <Draggable draggableId={deal.deal_id} index={index} key={deal.deal_id}>
                        {(dragProvided) => (
                          <Paper
                            ref={dragProvided.innerRef}
                            {...dragProvided.draggableProps}
                            {...dragProvided.dragHandleProps}
                            sx={{ p: 1.5, mb: 1, cursor: "pointer" }}
                            onClick={() => router.push(`/crm/deals/${deal.deal_id}`)}
                          >
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {deal.title}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {deal.currency} {deal.value?.toLocaleString()}
                            </Typography>
                            {deal.assigned_to_name && <Chip size="small" label={deal.assigned_to_name} sx={{ mt: 0.5 }} />}
                          </Paper>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </Paper>
                )}
              </Droppable>
            );
          })}
        </Box>
      </DragDropContext>
    </Box>
  );
};

export default DealsBoard;
