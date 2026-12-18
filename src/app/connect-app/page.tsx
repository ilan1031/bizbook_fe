"use client";

// The consent screen for AI apps (ChatGPT, Claude, Gemini...). The backend's
// /oauth/authorize sends people here; they sign in the usual way, choose one
// organisation and what the app may do, then go back to the app.
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Box, Button, CircularProgress, FormControlLabel, MenuItem, Paper, Radio, RadioGroup, Stack, TextField, Typography } from "@mui/material";
import apiService, { endSession } from "../../services/axiosService";
import { forgetAfterLogin, rememberAfterLogin } from "../../services/afterLogin";

export default function ConnectAppPage() {
  const router = useRouter();
  const [requestId, setRequestId] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState<boolean>(false);
  const [info, setInfo] = useState<any>(null);
  const [orgId, setOrgId] = useState<string>("");
  const [access, setAccess] = useState<string>("read");
  const [error, setError] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);

  // The address is only known in the browser.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("request") || "";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRequestId(id);
    setSignedIn(Boolean(localStorage.getItem("token")));
    if (id) rememberAfterLogin(`/connect-app?request=${encodeURIComponent(id)}`);
  }, []);

  useEffect(() => {
    if (!requestId || !signedIn) return;
    apiService({ method: "GET", url: `/api/v1/connect/request/${encodeURIComponent(requestId)}` })
      .then((res: any) => {
        const data = res.data?.data;
        setInfo(data);
        const current = localStorage.getItem("organization_id");
        const match = data.organisations.find((o: any) => o.organization_id === current);
        setOrgId((match || data.organisations[0])?.organization_id || "");
        if (data.can_write) setAccess("write");
      })
      .catch((e: any) => setError(e?.message || "Couldn't load this request"));
  }, [requestId, signedIn]);

  const decide = async (allow: boolean) => {
    setBusy(true);
    setError("");
    try {
      const res = await apiService({
        method: "POST",
        url: `/api/v1/connect/request/${encodeURIComponent(requestId!)}/${allow ? "approve" : "deny"}`,
        data: allow ? { organization_id: orgId, allow_drafts: access === "write" } : {},
      });
      forgetAfterLogin();
      // Back to the AI app (another site, or an app on this computer).
      window.location.assign(res.data.data.redirect_to);
    } catch (e: any) {
      setError(e?.message || "Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  const signIn = () => router.push("/organisation/login");
  const switchAccount = () => {
    endSession();
    signIn();
  };

  let body;
  if (requestId === null) {
    body = <CircularProgress size={24} />;
  } else if (!requestId) {
    body = <Alert severity="info">To connect BizBooks, start from your AI app and add BizBooks there. It will bring you back to this page.</Alert>;
  } else if (!signedIn) {
    body = (
      <>
        <Typography sx={{ fontSize: "14px", color: "#4C526C" }}>Sign in to BizBooks to choose what the app may do.</Typography>
        <Button variant="contained" onClick={signIn} sx={{ textTransform: "none", fontWeight: 600 }}>Sign in</Button>
      </>
    );
  } else if (!info) {
    body = error ? <Alert severity="error">{error}</Alert> : <CircularProgress size={24} />;
  } else {
    body = (
      <>
        <Typography sx={{ fontSize: "14px" }}>
          <b>{info.app_name}</b> wants to use your BizBooks account <b>{info.account}</b>.
        </Typography>
        <Typography sx={{ fontSize: "12px", color: "#6c718a", overflowWrap: "anywhere" }}>After you decide, you are sent to {info.sends_to}. Only continue if you started this yourself.</Typography>
        {error && <Alert severity="error">{error}</Alert>}
        {info.blocked ? (
          <Alert severity="warning">{info.blocked}</Alert>
        ) : (
          <>
            <TextField select size="small" label="Organisation" value={orgId} onChange={(e) => setOrgId(e.target.value)}>
              {info.organisations.map((o: any) => <MenuItem key={o.organization_id} value={o.organization_id}>{o.name}</MenuItem>)}
            </TextField>
            <RadioGroup value={access} onChange={(e) => setAccess(e.target.value)}>
              <FormControlLabel value="read" control={<Radio size="small" />} label={<Typography sx={{ fontSize: "14px" }}>Read only: look up customers, vendors, items and documents</Typography>} />
              {info.can_write && (
                <FormControlLabel value="write" control={<Radio size="small" />} label={<Typography sx={{ fontSize: "14px" }}>Read and create drafts: invoices, quotes, sales orders, purchase orders and bills</Typography>} />
              )}
            </RadioGroup>
            <Typography sx={{ fontSize: "12px", color: "#6c718a" }}>
              It can only do what you can do yourself. It can&apos;t send emails, take payments, delete anything or change settings. What it reads is shared with the company that runs the app. You can disconnect it at any time in Settings &gt; Connected Apps.
            </Typography>
          </>
        )}
        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <Button disabled={busy} onClick={() => decide(false)} sx={{ textTransform: "none" }}>Cancel</Button>
          {!info.blocked && <Button variant="contained" disabled={busy || !orgId} onClick={() => decide(true)} sx={{ textTransform: "none", fontWeight: 600 }}>Allow</Button>}
        </Stack>
        <Button size="small" onClick={switchAccount} sx={{ textTransform: "none", alignSelf: "flex-start" }}>Use a different account</Button>
      </>
    );
  }

  return (
    <Box sx={{ minHeight: "100%", bgcolor: "#f5f5f5", display: "flex", alignItems: "center", justifyContent: "center", p: 2 }}>
      <Paper variant="outlined" sx={{ width: "100%", maxWidth: 440, p: { xs: 2, sm: 3 }, borderRadius: "8px", display: "flex", flexDirection: "column", gap: 2 }}>
        <Typography component="h1" sx={{ fontSize: "20px", fontWeight: 600 }}>Connect an app to BizBooks</Typography>
        {body}
      </Paper>
    </Box>
  );
}
