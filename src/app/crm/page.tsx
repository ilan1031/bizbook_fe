"use client";
import React, { useEffect, useState } from "react";
import { Box, Button, Grid, Paper, Typography } from "@mui/material";
import { useRouter } from "next/navigation";
import { leadApi, dealApi, pipelineStageApi, currentOrgId, errorText, PipelineStage } from "../../services/crmApi";
import { useSnackbar } from "../../components/SnackbarProvider";
import DotLoader from "../../components/DotLoader";
import { usePermissions } from "../../services/PermissionProvider";

const CrmHomePage = () => {
  const router = useRouter();
  const { showMessage } = useSnackbar();
  const [loading, setLoading] = useState(true);
  const [leadCount, setLeadCount] = useState(0);
  const [openDealCount, setOpenDealCount] = useState(0);
  const [openDealValue, setOpenDealValue] = useState(0);
  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [stageCounts, setStageCounts] = useState<Record<string, number>>({});
  const perms = usePermissions();
  const canDeals = Boolean(perms?.can("deals", "view"));

  useEffect(() => {
    const load = async () => {
      try {
        const org = currentOrgId();
        // Someone may have leads but not deals: each part loads only if allowed.
        const [leadsRes, dealsRes, stagesRes] = await Promise.all([
          leadApi.list(org, { limit: 1 }),
          canDeals ? dealApi.list(org, { status: "open", limit: 500 }) : Promise.resolve({ data: [] as never[] }),
          pipelineStageApi.list(org),
        ]);
        setLeadCount(leadsRes.total || 0);
        const openDeals = dealsRes.data || [];
        setOpenDealCount(openDeals.length);
        setOpenDealValue(openDeals.reduce((sum, d) => sum + (d.value || 0), 0));
        setStages(stagesRes.data || []);
        const counts: Record<string, number> = {};
        for (const d of openDeals) counts[d.stage_id] = (counts[d.stage_id] || 0) + 1;
        setStageCounts(counts);
      } catch (error) {
        showMessage(errorText(error, "Could not load the CRM overview."), "error");
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <DotLoader />;

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        CRM Overview
      </Typography>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={4}>
          <Paper sx={{ p: 3, cursor: "pointer" }} onClick={() => router.push("/crm/leads")}>
            <Typography variant="overline" color="text.secondary">
              Leads
            </Typography>
            <Typography variant="h4">{leadCount}</Typography>
          </Paper>
        </Grid>
        {canDeals && (
          <>
        <Grid item xs={12} sm={4}>
          <Paper sx={{ p: 3, cursor: "pointer" }} onClick={() => router.push("/crm/deals")}>
            <Typography variant="overline" color="text.secondary">
              Open Deals
            </Typography>
            <Typography variant="h4">{openDealCount}</Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="overline" color="text.secondary">
              Open Pipeline Value
            </Typography>
            <Typography variant="h4">₹{openDealValue.toLocaleString("en-IN")}</Typography>
          </Paper>
        </Grid>
          </>
        )}
      </Grid>

      {canDeals && (
        <>
      <Typography variant="subtitle1" sx={{ mt: 4, mb: 1 }}>
        Pipeline by Stage
      </Typography>
      <Grid container spacing={2}>
        {stages.map((stage) => (
          <Grid item xs={6} sm={3} key={stage.stage_id}>
            <Paper sx={{ p: 2, cursor: "pointer" }} onClick={() => router.push("/crm/deals")}>
              <Typography variant="body2" color="text.secondary">
                {stage.name}
              </Typography>
              <Typography variant="h6">{stageCounts[stage.stage_id] || 0}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

        </>
      )}

      <Box sx={{ mt: 4, display: "flex", gap: 2 }}>
        <Button variant="contained" sx={{ bgcolor: "primary.main !important" }} onClick={() => router.push("/crm/leads/create")}>
          New Lead
        </Button>
        {canDeals && (
          <Button variant="outlined" onClick={() => router.push("/crm/deals/create")}>
            New Deal
          </Button>
        )}
      </Box>
    </Box>
  );
};

export default CrmHomePage;
