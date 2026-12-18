"use client";
import React, { useState } from "react";
import { Alert, Box, Button, Checkbox, Dialog, DialogContent, FormControlLabel, Link as MuiLink, Tab, Tabs, TextField, Typography } from "@mui/material";
import apiService from "../../services/axiosService";
import f from "./freeInvoice.module.css";
import { ApiFailure, Usage, freeLogin, freeSignup, setFreeToken } from "../../services/freeInvoiceApi";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Sign up or sign in to a free account (email and password only). Separate from BizBooks sign-in.
export default function AuthDialog({ open, onClose, onSignedIn, onBizBooksSignedIn }: { open: boolean; onClose: () => void; onSignedIn: (me: Usage) => void; onBizBooksSignedIn: () => void }) {
  const [tab, setTab] = useState<"up" | "in" | "biz">("up");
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
    localStorage.setItem("user_name", data.user?.comp_name || data.user?.email || "");
    localStorage.setItem("token", data.token);
    if (data.ORG_ID) localStorage.setItem("organization_id", data.ORG_ID);
    else localStorage.removeItem("organization_id");
    setPassword("");
    setCode("");
    setOtp(null);
    onBizBooksSignedIn();
  };
  const bizSubmit = async () => {
    const id = email.trim();
    if (!id) return setError("Enter your BizBooks email or mobile number.");
    if (!password) return setError("Enter your password.");
    setBusy(true);
    try {
      // A leftover expired token would make a wrong password look like an ended session.
      localStorage.removeItem("token");
      if (otp) {
        const r = await apiService({ method: "POST", url: "/api/v1/user/verify-login-otp", data: { otp_session: otp.session, otp: code } });
        finishBiz(r.data);
      } else {
        const r = await apiService({ method: "POST", url: "/api/v1/user/user-login", data: { email: id, password } });
        if (r.data?.otp_required) {
          setOtp({ session: r.data.otp_session, text: r.data.message || `Enter the 6-digit code sent ${r.data.sent_to ? `to ${r.data.sent_to}` : "to you"}.` });
          setCode("");
        } else finishBiz(r.data);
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
    if (tab === "biz") return bizSubmit();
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
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs" PaperProps={{ className: f.root }}>
      <DialogContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        <Typography component="h2" className={f.heading} sx={{ fontSize: 24, fontWeight: 700 }}>Sign in to preview &amp; download</Typography>
        <Typography sx={{ fontSize: 13, color: "text.secondary", mt: 0.5 }}>
          Filling in the invoice is free without an account. Your invoice stays on this page while you sign in.
        </Typography>
        <Tabs value={tab} onChange={(_, v) => { setTab(v); setError(""); setOtp(null); setCode(""); }} variant="fullWidth" sx={{ mt: 2, mb: 1 }}>
          <Tab value="up" label="New free account" sx={{ fontSize: 12, minWidth: 0, px: 1 }} />
          <Tab value="in" label="Free sign in" sx={{ fontSize: 12, minWidth: 0, px: 1 }} />
          <Tab value="biz" label="BizBooks login" sx={{ fontSize: 12, minWidth: 0, px: 1 }} />
        </Tabs>
        <Box component="form" onSubmit={submit} noValidate sx={{ display: "grid", gap: 1.5, mt: 1 }}>
          <TextField label={tab === "biz" ? "BizBooks email or mobile" : "Email"} type={tab === "biz" ? "text" : "email"} size="small" autoComplete={tab === "biz" ? "username" : "email"} value={email} onChange={(e) => setEmail(e.target.value)} inputProps={{ maxLength: 254 }} disabled={!!otp} fullWidth />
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
          {tab === "biz" && otp && (
            <>
              <Alert severity="info" sx={{ py: 0 }}>{otp.text}</Alert>
              <TextField label="6-digit code" size="small" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputProps={{ inputMode: "numeric", maxLength: 6 }} fullWidth />
            </>
          )}
          {error && <Alert severity="error" sx={{ py: 0 }}>{error}</Alert>}
          <Button type="submit" variant="contained" disabled={busy || (tab === "biz" && !!otp && code.length !== 6)} fullWidth>{busy ? "Please wait…" : tab === "up" ? "Create account & continue" : tab === "biz" && otp ? "Verify & continue" : "Sign in & continue"}</Button>
        </Box>
        <Typography sx={{ fontSize: 12, color: "text.secondary", mt: 2 }}>
          {tab === "biz"
            ? "Use your BizBooks sign-in: there is no invoice limit, and nothing here is saved to your books."
            : "A free account can create and download 3 invoices. It is separate from the full BizBooks app. Already use BizBooks? Choose “BizBooks login” above for no limit."}
        </Typography>
        <Box sx={{ textAlign: "center", mt: 1 }}>
          <Button size="small" onClick={onClose} disabled={busy}>Cancel</Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
