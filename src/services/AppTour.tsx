"use client";

// A walk-through of the app that pops up on first sign-in and can be re-opened
// from the top bar. The steps are built on the server, filtered to what this
// user may open, so a step is never shown for a page the user can't see.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, LinearProgress, Link as MuiLink, Stack, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import apiService from "./axiosService";

export type TourStep = { id: string; title: string; body: string; route?: string | null };

type Ctx = {
  enabled: boolean;
  seen: boolean;
  steps: TourStep[];
  open: boolean;
  openTour: () => void;
  refresh: () => void;
};

const TourContext = createContext<Ctx>({ enabled: false, seen: true, steps: [], open: false, openTour: () => {}, refresh: () => {} });
export const useAppTour = () => useContext(TourContext);

// Public routes where the tour never auto-opens (sign-in, legal pages, portal).
const SKIP_AUTO = ["/organisation", "/organisation/login", "/team/accept-invite", "/legal", "/portal"];

export function AppTourProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const [state, setState] = useState<{ enabled: boolean; seen: boolean; steps: TourStep[] }>({ enabled: false, seen: true, steps: [] });
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);

  const fetch = useCallback(async () => {
    try {
      const res = await apiService({ method: "GET", url: "/api/v1/app-tour" });
      setState(res.data?.data || { enabled: false, seen: true, steps: [] });
    } catch {
      setState({ enabled: false, seen: true, steps: [] });
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!localStorage.getItem("token")) return;
    if (SKIP_AUTO.some((p) => pathname === p || pathname.startsWith(p + "/"))) return;
    fetch();
  }, [fetch, pathname]);

  // The popup opens on its own only the first time, when the user has the
  // feature and hasn't dismissed it yet.
  useEffect(() => {
    if (state.enabled && !state.seen && state.steps.length) setOpen(true);
  }, [state]);

  const openTour = useCallback(() => {
    setI(0);
    setOpen(true);
  }, []);

  const finish = useCallback(async () => {
    setOpen(false);
    try {
      await apiService({ method: "POST", url: "/api/v1/app-tour/seen", data: {} });
    } catch {
      // The tour is cosmetic, so ignore errors.
    }
    setState((s) => ({ ...s, seen: true }));
  }, []);

  const step = state.steps[i];
  const next = () => {
    if (i + 1 < state.steps.length) setI(i + 1);
    else finish();
  };
  const goHere = () => {
    if (step?.route) router.push(step.route);
  };

  const value = useMemo(() => ({ ...state, open, openTour, refresh: fetch }), [state, open, openTour, fetch]);

  return (
    <TourContext.Provider value={value}>
      {children}
      <Dialog open={open && Boolean(step)} onClose={finish} fullWidth maxWidth="sm">
        <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Chip size="small" label={`${i + 1} / ${state.steps.length}`} color="primary" variant="outlined" />
            <Typography sx={{ fontSize: "16px", fontWeight: 600 }}>{step?.title}</Typography>
          </Stack>
          <IconButton size="small" onClick={finish} aria-label="Close tour"><CloseIcon fontSize="small" /></IconButton>
        </DialogTitle>
        <LinearProgress variant="determinate" value={state.steps.length ? ((i + 1) / state.steps.length) * 100 : 0} />
        <DialogContent>
          <Typography sx={{ lineHeight: 1.7 }}>{step?.body}</Typography>
          {step?.route && <Typography sx={{ mt: 2, fontSize: "13px", color: "#6c718a" }}>Open: <MuiLink component="button" underline="hover" onClick={goHere}>{step.route}</MuiLink></Typography>}
          <Box sx={{ mt: 2.5, fontSize: "12px", color: "#6c718a" }}>
            Powered by <MuiLink href="https://www.abielan.in" target="_blank" rel="noopener noreferrer" underline="hover" sx={{ fontWeight: 600 }}>Abielan Tech</MuiLink>.
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={finish} sx={{ textTransform: "none" }}>Skip</Button>
          <Button disabled={i === 0} onClick={() => setI(Math.max(0, i - 1))} sx={{ textTransform: "none" }}>Back</Button>
          <Button variant="contained" onClick={next} sx={{ textTransform: "none" }}>{i + 1 === state.steps.length ? "Finish" : "Next"}</Button>
        </DialogActions>
      </Dialog>
    </TourContext.Provider>
  );
}
