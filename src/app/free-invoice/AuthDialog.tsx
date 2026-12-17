"use client";
import React, { useState } from "react";
import { Alert, Box, Button, Checkbox, Dialog, DialogContent, FormControlLabel, Link as MuiLink, Tab, Tabs, TextField, Typography } from "@mui/material";
import { ApiFailure, Usage, freeLogin, freeSignup, setFreeToken } from "../../services/freeInvoiceApi";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Sign up or sign in to a free account (email and password only). Separate from BizBooks sign-in.
export default function AuthDialog({ open, onClose, onSignedIn }: { open: boolean; onClose: () => void; onSignedIn: (me: Usage) => void }) {
  const [tab, setTab] = useState<"up" | "in">("up");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!EMAIL_RE.test(email.trim())) return setError("Enter a valid email address.");
    if (tab === "up") {
      if (password.length < 10) return setError("Choose a password of at least 10 characters.");
      if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return setError("The password needs at least one letter and one number.");
      if (password !== confirm) return setError("The two passwords don't match.");
      if (!agree) return setError("Please accept the Terms and the Privacy Policy to continue.");
    } else if (!password) {
      return setError("Enter your password.");
    }
    setBusy(true);
    try {
      const res = tab === "up" ? await freeSignup(email.trim(), password, agree) : await freeLogin(email.trim(), password);
      setFreeToken(res.token);
      setPassword("");
      setConfirm("");
      onSignedIn(res.me);
    } catch (err) {
      setError((err as ApiFailure).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs">
      <DialogContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        <Typography component="h2" sx={{ fontSize: 22, fontWeight: 700 }}>Sign in to preview &amp; download</Typography>
        <Typography sx={{ fontSize: 13, color: "text.secondary", mt: 0.5 }}>
          Filling in the invoice is free without an account. Your invoice stays on this page while you sign in.
        </Typography>
        <Tabs value={tab} onChange={(_, v) => { setTab(v); setError(""); }} variant="fullWidth" sx={{ mt: 2, mb: 1 }}>
          <Tab value="up" label="Create free account" />
          <Tab value="in" label="Sign in" />
        </Tabs>
        <Box component="form" onSubmit={submit} noValidate sx={{ display: "grid", gap: 1.5, mt: 1 }}>
          <TextField label="Email" type="email" size="small" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} inputProps={{ maxLength: 254 }} fullWidth />
          <TextField label="Password" type="password" size="small" autoComplete={tab === "up" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} inputProps={{ maxLength: 128 }} helperText={tab === "up" ? "At least 10 characters, with a letter and a number" : undefined} fullWidth />
          {tab === "up" && (
            <>
              <TextField label="Confirm password" type="password" size="small" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} inputProps={{ maxLength: 128 }} fullWidth />
              <FormControlLabel
                control={<Checkbox size="small" checked={agree} onChange={(e) => setAgree(e.target.checked)} />}
                label={
                  <Typography sx={{ fontSize: 13 }}>
                    I agree to the <MuiLink href="/legal/terms" target="_blank" rel="noopener">Terms</MuiLink> and the <MuiLink href="/legal/privacy" target="_blank" rel="noopener">Privacy Policy</MuiLink>
                  </Typography>
                }
              />
            </>
          )}
          {error && <Alert severity="error" sx={{ py: 0 }}>{error}</Alert>}
          <Button type="submit" variant="contained" disabled={busy} fullWidth>{busy ? "Please wait…" : tab === "up" ? "Create account & continue" : "Sign in & continue"}</Button>
        </Box>
        <Typography sx={{ fontSize: 12, color: "text.secondary", mt: 2 }}>
          A free account can create and download 3 invoices. It is separate from the full BizBooks app. Already use BizBooks?{" "}
          <MuiLink href="/organisation/login">Sign in to BizBooks</MuiLink>, then open this page again, for no limit.
        </Typography>
        <Box sx={{ textAlign: "center", mt: 1 }}>
          <Button size="small" onClick={onClose} disabled={busy}>Cancel</Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
