import React, { useEffect, useMemo, useState } from "react";
import {
  Alert, Autocomplete, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, MenuItem, Stack, TextField, Typography, useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { message } from "antd";
import { createSeminarRegistration, updateSeminarRegistration } from "./SeminarService";
import { SEMINAR_PAYMENT_ENABLED, collectSeminarPayment } from "./SeminarPayment";
import { Field } from "./SeminarUi";
import { detailGridSx, fullRow } from "./seminarStyles";
import {
  REG_EMAIL_MAX, REG_NAME_MAX, REG_PHONE_MAX, REG_REMARK_MAX, REG_STATUS_MAX,
  errorMessage, formatAmount, formatDate, isPaid,
} from "./seminarUtils";

const show = (value) =>
  value === null || value === undefined || value === "" ? "-" : value;

const requiredStar = { "& .MuiInputLabel-asterisk": { color: "#f44336" } };

/**
 * Popup for one seminar registration. Name, email and phone are what the visitor
 * submitted; the admin can update the Status and Remark (PUT /form-submission/{id}).
 */
export function RegistrationDetailDialog({
  open, registration, canEdit = false, statusOptions = [], onClose, onUpdated,
}) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const [mode, setMode] = useState("view");
  const [status, setStatus] = useState("");
  const [remark, setRemark] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setMode("view");
    setError("");
    setStatus(registration?.status ?? "");
    setRemark(registration?.remark ?? "");
  }, [open, registration]);

  const handleClose = () => {
    if (!saving) onClose?.();
  };

  const handleSave = async () => {
    setError("");
    if (status.trim().length > REG_STATUS_MAX) {
      setError(`Status can be at most ${REG_STATUS_MAX} characters.`);
      return;
    }
    if (remark.trim().length > REG_REMARK_MAX) {
      setError(`Remark can be at most ${REG_REMARK_MAX} characters.`);
      return;
    }
    setSaving(true);
    try {
      await updateSeminarRegistration(registration.id, { status: status.trim(), remark: remark.trim() });
      message.success("Registration updated.");
      await onUpdated?.();
      onClose?.();
    } catch (saveError) {
      console.error("Registration update failed:", saveError);
      const text = errorMessage(saveError, "Unable to update registration.");
      setError(text);
      message.error(text);
    } finally {
      setSaving(false);
    }
  };

  const data = registration || {};
  const isEditing = mode === "edit";

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm" fullScreen={fullScreen} scroll="paper">
      <DialogTitle sx={{ py: 1.25 }}>
        <Typography component="span" sx={{ fontSize: 17, fontWeight: 700, wordBreak: "break-word" }}>
          {isEditing ? "Update registration" : show(data.name)}
        </Typography>
      </DialogTitle>
      <DialogContent dividers sx={{ py: 1.5 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 1.5, py: 0 }} onClose={() => setError("")}>{error}</Alert>
        )}
        <Box sx={{ ...detailGridSx, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" } }}>
          <Field label="Seminar" sx={fullRow}>{show(data.seminarTitle)}</Field>
          <Field label="Name">{show(data.name)}</Field>
          <Field label="Phone">{show(data.phoneNumber)}</Field>
          <Field label="Email">{show(data.email)}</Field>
          <Field label="Registered on">{data.enquiryDate ? formatDate(data.enquiryDate) : "-"}</Field>
          {!isEditing && <Field label="Status">{show(data.status)}</Field>}
          {!isEditing && <Field label="Branch">{show(data.branchCode)}</Field>}
          {!isEditing && <Field label="Remark" sx={fullRow}><Box component="span" sx={{ whiteSpace: "pre-wrap" }}>{show(data.remark)}</Box></Field>}
          {isEditing && (
            <>
              <Box sx={fullRow}>
                <Autocomplete
                  freeSolo size="small" options={statusOptions} value={status}
                  onInputChange={(_, value) => setStatus(value)}
                  disabled={saving}
                  renderInput={(params) => (
                    <TextField
                      {...params} label="Status" helperText={`Up to ${REG_STATUS_MAX} characters.`}
                      inputProps={{ ...params.inputProps, maxLength: REG_STATUS_MAX }}
                    />
                  )}
                />
              </Box>
              <Box sx={fullRow}>
                <TextField
                  size="small" fullWidth multiline minRows={2} maxRows={5} label="Remark"
                  value={remark} disabled={saving}
                  onChange={(event) => setRemark(event.target.value)}
                  inputProps={{ maxLength: REG_REMARK_MAX }}
                  helperText={`${remark.length}/${REG_REMARK_MAX}`}
                />
              </Box>
            </>
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 2, py: 1 }}>
        {isEditing ? (
          <>
            <Button onClick={() => setMode("view")} disabled={saving} sx={{ textTransform: "none" }}>Cancel</Button>
            <Button
              variant="contained" onClick={handleSave} disabled={saving}
              startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}
              sx={{ textTransform: "none", boxShadow: "none" }}
            >
              {saving ? "Updating..." : "Update"}
            </Button>
          </>
        ) : (
          <>
            <Button onClick={handleClose} sx={{ textTransform: "none" }}>Close</Button>
            {canEdit && (
              <Button variant="contained" onClick={() => setMode("edit")} sx={{ textTransform: "none", boxShadow: "none" }}>
                Edit
              </Button>
            )}
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}

const EMPTY_REGISTRATION = { seminarId: "", name: "", phoneNumber: "", email: "", remark: "" };

// The registration (form submission) has no payment field, so the verified payment reference is kept
// in its Remark. The payment reference is never cut; only the typed remark is shortened to fit.
const withPaymentRemark = (remark, amount, payment) => {
  const reference = `Paid Rs ${amount} online | ${payment.orderId} | ${payment.paymentId}`;
  const rest = remark ? ` | ${remark}` : "";
  return `${reference}${rest}`.slice(0, Math.max(REG_REMARK_MAX, reference.length));
};

/**
 * Adds a registration on behalf of a visitor (POST /form-submission, formType SEMINAR).
 * The backend only accepts active seminars.
 */
export function RegistrationAddDialog({ open, seminars = [], onClose, onCreated }) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const [form, setForm] = useState(EMPTY_REGISTRATION);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // Online payment for a paid seminar: idle | processing | paid (verified by the backend)
  const [paymentState, setPaymentState] = useState("idle");
  const [payment, setPayment] = useState(null);
  const [paymentNotice, setPaymentNotice] = useState(null); // { severity, text }

  const activeSeminars = useMemo(() => seminars.filter((item) => item.active !== false), [seminars]);
  const selectedSeminar = useMemo(
    () => activeSeminars.find((item) => String(item.id) === String(form.seminarId)) || null,
    [activeSeminars, form.seminarId]
  );
  const needsPayment = Boolean(selectedSeminar && isPaid(selectedSeminar));

  useEffect(() => {
    if (!open) return;
    setForm(EMPTY_REGISTRATION);
    setErrors({});
    setError("");
    setPaymentState("idle");
    setPayment(null);
    setPaymentNotice(null);
  }, [open]);

  const setField = (field, value) => setForm((previous) => ({ ...previous, [field]: value }));

  const validate = () => {
    const next = {};
    if (!form.seminarId) next.seminarId = "Select a seminar.";
    if (!form.name.trim()) next.name = "Name is required.";
    const phone = form.phoneNumber.trim();
    if (!phone) next.phoneNumber = "Phone number is required.";
    else if (!/^\+?[\d\s-]{7,15}$/.test(phone)) next.phoneNumber = "Enter a valid phone number (7–15 digits).";
    const email = form.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "Enter a valid email address.";
    return next;
  };

  const submitRegistration = async (paidInfo) => {
    await createSeminarRegistration({
      seminarId: form.seminarId,
      name: form.name.trim(),
      phoneNumber: form.phoneNumber.trim(),
      email: form.email.trim(),
      remark: paidInfo
        ? withPaymentRemark(form.remark.trim(), selectedSeminar.amount, paidInfo)
        : form.remark.trim(),
    });
  };

  // Paid seminar: create order -> Razorpay checkout -> backend verification -> then save the registration.
  const handleCollectPayment = async () => {
    setError("");
    setPaymentNotice(null);
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setSaving(true);
    setPaymentState("processing");
    let paid = null;
    try {
      paid = await collectSeminarPayment(selectedSeminar, {
        name: form.name.trim(),
        phone: form.phoneNumber.trim(),
        email: form.email.trim(),
      });
      setPayment(paid);
      setPaymentState("paid");
    } catch (paymentError) {
      console.error("Seminar payment failed:", paymentError);
      setPaymentState("idle");
      if (paymentError.status === "CANCELLED") {
        setPaymentNotice({ severity: "warning", text: "The payment window was closed. No payment was recorded." });
      } else {
        const text = paymentError.response
          ? errorMessage(paymentError, "Could not start the payment.")
          : paymentError.message || "Payment failed.";
        const ref = paymentError.orderId ? ` (order ${paymentError.orderId})` : "";
        setPaymentNotice({ severity: "error", text: `${text}${ref}` });
        message.error(text);
      }
      setSaving(false);
      return;
    }
    try {
      await submitRegistration(paid);
      message.success("Payment received and registration added.");
      await onCreated?.();
      onClose?.();
    } catch (saveError) {
      console.error("Registration create failed after payment:", saveError);
      const text = errorMessage(saveError, "Unable to add registration.");
      setError(`Payment was received (order ${paid.orderId}, payment ${paid.paymentId}) but the registration could not be saved: ${text} Click "Add registration" to save it without charging again.`);
      message.error(text);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    setError("");
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setSaving(true);
    try {
      await submitRegistration(payment);
      message.success("Registration added.");
      await onCreated?.();
      onClose?.();
    } catch (saveError) {
      console.error("Registration create failed:", saveError);
      const text = errorMessage(saveError, "Unable to add registration.");
      setError(text);
      message.error(text);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={() => !saving && onClose?.()} fullWidth maxWidth="sm" fullScreen={fullScreen} scroll="paper">
      <DialogTitle sx={{ py: 1.25, fontSize: 17, fontWeight: 700 }}>Add registration</DialogTitle>
      <DialogContent dividers sx={{ py: 1.5 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 1.5, py: 0 }} onClose={() => setError("")}>{error}</Alert>
        )}
        <Stack spacing={1.25}>
          <TextField
            select size="small" fullWidth required label="Seminar" sx={requiredStar}
            value={form.seminarId} disabled={saving || paymentState === "paid"}
            onChange={(event) => setField("seminarId", event.target.value)}
            error={Boolean(errors.seminarId)}
            helperText={errors.seminarId || (activeSeminars.length === 0 ? "There are no active seminars." : undefined)}
          >
            <MenuItem value="">Select Seminar</MenuItem>
            {activeSeminars.map((item) => (
              <MenuItem key={item.id} value={String(item.id)}>
                {item.seminarTitle} ({formatDate(item.seminarDate)})
              </MenuItem>
            ))}
          </TextField>
          <TextField
            size="small" fullWidth required label="Name" sx={requiredStar}
            value={form.name} disabled={saving}
            onChange={(event) => setField("name", event.target.value)}
            inputProps={{ maxLength: REG_NAME_MAX }}
            error={Boolean(errors.name)} helperText={errors.name}
          />
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
            <TextField
              size="small" fullWidth required label="Phone" sx={requiredStar}
              value={form.phoneNumber} disabled={saving}
              onChange={(event) => setField("phoneNumber", event.target.value)}
              inputProps={{ maxLength: REG_PHONE_MAX, inputMode: "tel" }}
              error={Boolean(errors.phoneNumber)} helperText={errors.phoneNumber}
            />
            <TextField
              size="small" fullWidth label="Email"
              value={form.email} disabled={saving}
              onChange={(event) => setField("email", event.target.value)}
              inputProps={{ maxLength: REG_EMAIL_MAX }}
              error={Boolean(errors.email)} helperText={errors.email}
            />
          </Stack>
          <TextField
            size="small" fullWidth multiline minRows={2} maxRows={4} label="Remark"
            value={form.remark} disabled={saving}
            onChange={(event) => setField("remark", event.target.value)}
            inputProps={{ maxLength: REG_REMARK_MAX }}
            helperText={`${form.remark.length}/${REG_REMARK_MAX}`}
          />
          {needsPayment && (
            <Box sx={{ p: 1.25, border: "1px dashed #b0bec5", borderRadius: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                Paid seminar · {formatAmount(selectedSeminar)} per person
              </Typography>
              {paymentState === "paid" && payment ? (
                <Alert severity="success" sx={{ mt: 1, py: 0 }}>
                  Payment verified. Order {payment.orderId}, payment {payment.paymentId}. It is saved with the registration.
                </Alert>
              ) : SEMINAR_PAYMENT_ENABLED ? (
                <>
                  <Typography variant="caption" color="text.secondary" component="div" sx={{ my: 0.75 }}>
                    Collect the fee online (Razorpay). The registration is saved automatically once the payment is verified.
                    “Add registration” alone saves the registration without a payment, so it is not counted in Paid Registrations or Revenue.
                  </Typography>
                  <Button
                    variant="contained" color="success" size="small" onClick={handleCollectPayment}
                    disabled={saving} sx={{ textTransform: "none", boxShadow: "none" }}
                    startIcon={paymentState === "processing" ? <CircularProgress size={14} color="inherit" /> : null}
                  >
                    {paymentState === "processing" ? "Processing payment..." : `Collect ${formatAmount(selectedSeminar)} online`}
                  </Button>
                </>
              ) : (
                <Alert severity="info" sx={{ mt: 1, py: 0 }}>
                  Online payment is not set up (<code>VITE_RAZORPAY_KEY_ID</code> is empty). The registration can still be added without a payment.
                </Alert>
              )}
              {paymentNotice && (
                <Alert severity={paymentNotice.severity} sx={{ mt: 1, py: 0 }} onClose={() => setPaymentNotice(null)}>
                  {paymentNotice.text}
                </Alert>
              )}
            </Box>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 2, py: 1 }}>
        <Button onClick={() => onClose?.()} disabled={saving} sx={{ textTransform: "none" }}>Cancel</Button>
        <Button
          variant="contained" onClick={handleSave} disabled={saving || activeSeminars.length === 0}
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}
          sx={{ textTransform: "none", boxShadow: "none" }}
        >
          {saving ? "Adding..." : "Add registration"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
