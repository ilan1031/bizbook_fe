"use client";
import React, { useState } from "react";
import { Alert, Box, Button, Checkbox, Dialog, DialogContent, FormControlLabel, Link as MuiLink, Tab, Tabs, TextField, Typography } from "@mui/material";
import f from "./freeInvoice.module.css";
import { ApiFailure, Usage, bizLogin, bizVerifyOtp, freeLogin, freeSignup, setBizToken, setFreeToken } from "../../services/freeInvoiceApi";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Create a free account (email and password only) or sign in with a free account or a BizBooks account.
export default function AuthDialog({ open, onClose, onSignedIn, onBizBooksSignedIn }: { open: boolean; onClose: () => void; onSignedIn: (me: Usage) => void; onBizBooksSignedIn: () => void }) {
  const [tab, setTab] = useState<"up" | "in">("up");
  const [otp, setOtp] = useState<{ session: string; text: string } | null>(null);
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Sign in with a BizBooks account (same service as the BizBooks sign-in page, including its code step).
  const finishBiz = (data: any) => {
    // Kept apart from the BizBooks app's own sign-in: this page has its own session.
    setBizToken(data.token);
    setFreeToken(null);
    setPassword("");
    setCode("");
    setOtp(null);
    onBizBooksSignedIn();
  };
  // Called with the BizBooks service's own refusal; true when the message is specific enough to show.
  const specific = (err: any) => ["ACCOUNT_PENDING", "ACCOUNT_INACTIVE", "IP_NOT_ALLOWED", "MEMBER_DISABLED", "OTP_EXPIRED", "OTP_INVALID", "IP_LIMIT_REACHED"].includes(err?.code) || err?.status === 429;

  // One sign-in form for everyone: a free account first, then a BizBooks account (no sign-up needed).
  const signIn = async () => {
    const id = email.trim();
    if (!id) return setError("Enter your email or mobile number.");
    if (!otp && !password) return setError("Enter your password.");
    setBusy(true);
    try {
      if (otp) {
        const r = await bizVerifyOtp(otp.session, code);
        return finishBiz(r);
      }
      let freeError = "Email or password is not right.";
      if (EMAIL_RE.test(id)) {
        try {
          const res = await freeLogin(id, password);
          setFreeToken(res.token);
          setPassword("");
          setConfirm("");
          return onSignedIn(res.me);
        } catch (err) {
          const e = err as ApiFailure;
          if (e.status === 429 || (e.status && e.status >= 500)) return setError(e.message);
          freeError = e.message || freeError;
        }
      }
      // Not a free account: try the BizBooks account.
      try {
        const r = await bizLogin(id, password);
        if (r?.otp_required) {
          setOtp({ session: r.otp_session, text: r.message || `Enter the 6-digit code sent ${r.sent_to ? `to ${r.sent_to}` : "to you"}.` });
          setCode("");
        } else finishBiz(r);
      } catch (err: any) {
        if (["OTP_EXPIRED", "OTP_INVALID", "IP_LIMIT_REACHED"].includes(err?.code)) setOtp(null);
        setError(specific(err) ? err.message : freeError);
      }
    } catch (err: any) {
      if (["OTP_EXPIRED", "OTP_INVALID", "IP_LIMIT_REACHED"].includes(err?.code)) setOtp(null);
      setError(err?.message || "Couldn't sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (tab === "in") return signIn();
    if (!EMAIL_RE.test(email.trim())) return setError("Enter a valid email address.");
    if (password.length < 10) return setError("Choose a password of at least 10 characters.");
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return setError("The password needs at least one letter and one number.");
    if (password !== confirm) return setError("The two passwords don't match.");
    if (!agree) return setError("Please accept the Terms and the Privacy Policy to continue.");
    setBusy(true);
    try {
      const res = await freeSignup(email.trim(), password, agree);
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
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs" PaperProps={{ className: f.root }}>
      <DialogContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        <Typography component="h2" className={f.heading} sx={{ fontSize: 24, fontWeight: 700 }}>Sign in to preview &amp; download</Typography>
        <Typography sx={{ fontSize: 13, color: "text.secondary", mt: 0.5 }}>
          Filling in the invoice is free without an account. Your invoice stays on this page while you sign in.
        </Typography>
        <Tabs value={tab} onChange={(_, v) => { setTab(v); setError(""); setOtp(null); setCode(""); }} variant="fullWidth" sx={{ mt: 2, mb: 1 }}>
          <Tab value="up" label="Create free account" />
          <Tab value="in" label="Sign in" />
        </Tabs>
        <Box component="form" onSubmit={submit} noValidate sx={{ display: "grid", gap: 1.5, mt: 1 }}>
          <TextField label={tab === "in" ? "Email or mobile" : "Email"} type={tab === "in" ? "text" : "email"} size="small" autoComplete={tab === "in" ? "username" : "email"} value={email} onChange={(e) => setEmail(e.target.value)} inputProps={{ maxLength: 254 }} disabled={!!otp} fullWidth />
          <TextField label="Password" type="password" size="small" autoComplete={tab === "up" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} disabled={!!otp} inputProps={{ maxLength: 128 }} helperText={tab === "up" ? "At least 10 characters, with a letter and a number" : undefined} fullWidth />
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
          {tab === "in" && otp && (
            <>
              <Alert severity="info" sx={{ py: 0 }}>{otp.text}</Alert>
              <TextField label="6-digit code" size="small" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputProps={{ inputMode: "numeric", maxLength: 6 }} fullWidth />
            </>
          )}
          {error && <Alert severity="error" sx={{ py: 0 }}>{error}</Alert>}
          <Button type="submit" variant="contained" disabled={busy || (tab === "in" && !!otp && code.length !== 6)} fullWidth>{busy ? "Please wait…" : tab === "up" ? "Create account & continue" : tab === "in" && otp ? "Verify & continue" : "Sign in & continue"}</Button>
        </Box>
        <Typography sx={{ fontSize: 12, color: "text.secondary", mt: 2 }}>
          {tab === "in"
            ? "Already use BizBooks? Sign in with the same email or mobile and password: no sign-up needed and no invoice limit. This page keeps its own sign-in, separate from the BizBooks app, and nothing here is saved to your books."
            : "A free account can create and download 3 invoices. Already use BizBooks? Use the Sign in tab with your BizBooks login: no sign-up and no limit."}
        </Typography>
        <Box sx={{ textAlign: "center", mt: 1 }}>
          <Button size="small" onClick={onClose} disabled={busy}>Cancel</Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
