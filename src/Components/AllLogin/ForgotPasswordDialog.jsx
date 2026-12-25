import React, { useState } from "react";
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Button, CircularProgress,
} from "@mui/material";
import { message } from "antd";
import { sendOTPSuperAdmin, resetPasswordSuperAdmin } from "./LoginService";

// The auth backend uses the same OTP endpoints for Admin, Branch and Staff.
const ForgotPasswordDialog = ({ open, onClose }) => {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setEmail("");
    setOtp("");
    setPassword("");
    setConfirm("");
    setOtpSent(false);
    onClose();
  };

  const sendOtp = async () => {
    setBusy(true);
    try {
      await sendOTPSuperAdmin(email.trim());
      message.success("OTP sent to your email address");
      setOtpSent(true);
    } catch {
      message.error("Failed to send OTP. Please check your email address.");
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (password.length < 8) return message.error("Password must be at least 8 characters");
    if (password !== confirm) return message.error("Passwords do not match");
    setBusy(true);
    try {
      await resetPasswordSuperAdmin(email.trim(), otp.trim(), password);
      message.success("Password reset. Please login with your new password.");
      close();
    } catch {
      message.error("Failed to reset password. Please check your OTP and try again.");
    } finally {
      setBusy(false);
    }
  };

  const field = { fullWidth: true, margin: "normal", disabled: busy };

  return (
    <Dialog open={open} onClose={close} maxWidth="xs" fullWidth>
      <DialogTitle>{otpSent ? "Reset Password" : "Forgot Password"}</DialogTitle>
      <DialogContent>
        {!otpSent ? (
          <TextField {...field} label="Registered Email" type="email" value={email}
            onChange={(e) => setEmail(e.target.value)} />
        ) : (
          <>
            <TextField {...field} label="4-digit OTP" value={otp} inputProps={{ maxLength: 4 }}
              onChange={(e) => setOtp(e.target.value)} />
            <TextField {...field} label="New Password" type="password" value={password}
              onChange={(e) => setPassword(e.target.value)} />
            <TextField {...field} label="Confirm Password" type="password" value={confirm}
              onChange={(e) => setConfirm(e.target.value)} />
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={close} disabled={busy}>Cancel</Button>
        <Button
          variant="contained"
          onClick={otpSent ? reset : sendOtp}
          disabled={busy || (otpSent ? !otp || !password || !confirm : !email)}
          startIcon={busy ? <CircularProgress size={18} /> : null}
        >
          {otpSent ? "Reset Password" : "Send OTP"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ForgotPasswordDialog;
