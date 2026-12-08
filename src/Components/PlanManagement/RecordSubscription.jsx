import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Alert, Autocomplete, Box, Button, Checkbox, FormControlLabel, Grid, MenuItem, Paper, TextField, Typography,
} from "@mui/material";
import { message } from "antd";
import { getAllPlans } from "./planService";
import { getInstitutes, recordSubscription } from "./subscriptionService";
import { PAYMENT_MODES, SUBSCRIPTIONS_PATH } from "./paidPlanConfig";
import {
  calcGstAmount, calcTotalAmount, formatINR, getApiError, isBlank, toNumberOrNull, validateSubscription,
} from "./paidPlanUtils";
import { PageHeader } from "./PaidPlanUi";
import RazorpayCollect from "./RazorpayCollect";

const INITIAL = {
  instituteEmail: "", planId: "", transactionId: "", amount: "", paymentMode: "",
  validity: "", gstPercent: "", discountPer: "", createdByAdmin: true,
};

const instituteLabel = (u) => {
  const name = [u.firstName, u.lastName].filter(Boolean).join(" ").trim();
  return name ? `${name} (${u.email})` : u.email;
};

// Record a subscription for an institute. Amount, validity and discount are filled in from the
// chosen plan and can be edited before saving.
export default function RecordSubscription() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const presetPlanId = searchParams.get("planId");

  const [values, setValues] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [plans, setPlans] = useState([]);
  const [institutes, setInstitutes] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);

  const selectedInstitute = useMemo(
    () => institutes.find((u) => u.email === values.instituteEmail) || null,
    [institutes, values.instituteEmail],
  );

  const applyPlan = (previous, plan) => ({
    ...previous,
    planId: plan.id,
    amount: !isBlank(plan.price) ? plan.price : (!isBlank(plan.mrp) ? plan.mrp : previous.amount),
    // Validity always follows the selected plan (blank when the plan has none).
    validity: !isBlank(plan.validity) ? plan.validity : "",
    discountPer: !isBlank(plan.discount) ? plan.discount : previous.discountPer,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [planData, instituteData] = await Promise.all([getAllPlans(), getInstitutes()]);
        if (cancelled) return;
        const planList = Array.isArray(planData) ? planData : [];
        setPlans(planList);
        setInstitutes(Array.isArray(instituteData) ? instituteData : []);
        const preset = planList.find((p) => String(p.id) === String(presetPlanId));
        if (preset) setValues((previous) => applyPlan(previous, preset));
      } catch (e) {
        console.error("Failed to load plans or institutes:", e);
        if (!cancelled) setLoadError(getApiError(e, { forbidden: "You do not have permission to view plans or institutes." }));
      }
    })();
    return () => { cancelled = true; };
  }, [presetPlanId]);

  const selectedPlan = useMemo(
    () => plans.find((p) => String(p.id) === String(values.planId)) || null,
    [plans, values.planId],
  );
  // Validity is set by the plan. It can only be typed when the chosen plan has no validity of its own.
  const validityLocked = !isBlank(selectedPlan?.validity) || !selectedPlan;

  const gstAmount = useMemo(() => calcGstAmount(values.amount, values.gstPercent), [values.amount, values.gstPercent]);
  const totalAmount = useMemo(() => calcTotalAmount(values.amount, values.gstPercent), [values.amount, values.gstPercent]);

  const clearError = (field) => errors[field] && setErrors((previous) => ({ ...previous, [field]: undefined }));

  const setField = (field) => (event) => {
    setValues((previous) => ({ ...previous, [field]: event.target.value }));
    clearError(field);
  };

  const choosePlan = (event) => {
    const plan = plans.find((p) => String(p.id) === String(event.target.value));
    if (plan) setValues((previous) => applyPlan(previous, plan));
    clearError("planId");
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = validateSubscription(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = {
      instituteEmail: values.instituteEmail.trim(),
      planId: Number(values.planId),
      transactionId: values.transactionId.trim(),
      amount: Number(values.amount),
      paymentMode: values.paymentMode,
      validity: Number(values.validity),
      gstPercent: toNumberOrNull(values.gstPercent) ?? 0,
      gstAmount,
      discountPer: toNumberOrNull(values.discountPer) ?? 0,
      createdByAdmin: Boolean(values.createdByAdmin),
    };

    setSaving(true);
    try {
      await recordSubscription(payload);
      message.success("Subscription recorded successfully");
      navigate(SUBSCRIPTIONS_PATH);
    } catch (e) {
      console.error("Failed to record subscription:", e);
      message.error(getApiError(e, { forbidden: "You do not have permission to record subscriptions.", fallback: "Could not record the subscription." }));
    } finally {
      setSaving(false);
    }
  };

  const field = (name, label, props = {}, children = null) => (
    <TextField
      fullWidth size="small" label={label} value={values[name]} onChange={setField(name)}
      disabled={saving} error={Boolean(errors[name])} helperText={errors[name] || props.hint} {...props.input}
    >
      {children}
    </TextField>
  );

  return (
    <Paper sx={{ p: 2, borderRadius: 2, maxWidth: 900 }}>
      <PageHeader title="New Subscription" subtitle="Choose the institute and plan, confirm the payment details, then save." />
      {loadError && <Alert severity="error" sx={{ mb: 2 }}>{loadError}</Alert>}
      <form onSubmit={submit} noValidate>
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Autocomplete
              options={institutes}
              value={selectedInstitute}
              disabled={saving}
              getOptionLabel={instituteLabel}
              isOptionEqualToValue={(a, b) => a.email === b.email}
              onChange={(_, institute) => {
                setValues((previous) => ({ ...previous, instituteEmail: institute?.email ?? "" }));
                clearError("instituteEmail");
              }}
              noOptionsText="No institutes found"
              renderInput={(params) => (
                <TextField {...params} size="small" required label="Institute"
                  error={Boolean(errors.instituteEmail)} helperText={errors.instituteEmail || "Type a name or email to search"} />
              )}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            {field("planId", "Plan", { input: { select: true, required: true, onChange: choosePlan, disabled: saving || plans.length === 0 }, hint: "Amount, validity and discount are filled in from the plan" },
              plans.map((plan) => (
                <MenuItem key={plan.id} value={plan.id}>
                  {plan.planName}{!isBlank(plan.price ?? plan.mrp) ? ` — ${formatINR(plan.price ?? plan.mrp)}` : ""}{!isBlank(plan.validity) ? ` · ${plan.validity} mo` : ""}
                </MenuItem>
              )))}
          </Grid>
          <Grid item xs={12} md={4}>{field("amount", "Amount (₹)", { input: { type: "number", required: true, inputProps: { min: 0, step: "any" } }, hint: "Before GST" })}</Grid>
          <Grid item xs={12} md={4}>{field("validity", "Validity (Months)", {
            input: validityLocked
              ? { type: "number", required: true, InputProps: { readOnly: true }, InputLabelProps: { shrink: !isBlank(values.validity) } }
              : { type: "number", required: true, inputProps: { min: 1, step: 1 } },
            hint: !selectedPlan ? "Set by the selected plan" : validityLocked ? "Set by the selected plan" : "This plan has no validity set. Enter whole months",
          })}</Grid>
          <Grid item xs={12} md={4}>{field("discountPer", "Discount (%)", { input: { type: "number", inputProps: { min: 0, max: 100, step: "any" } }, hint: "Recorded for reference only" })}</Grid>
          <Grid item xs={12} md={4}>{field("gstPercent", "GST (%)", { input: { type: "number", inputProps: { min: 0, max: 28, step: 1 } }, hint: "Whole number, 0 to 28" })}</Grid>
          <Grid item xs={12} md={4}>
            <TextField fullWidth size="small" label="GST Amount (₹)" value={gstAmount} InputProps={{ readOnly: true }} helperText="Calculated automatically" />
          </Grid>
          <Grid item xs={12} md={4}>
            <TextField fullWidth size="small" label="Total Amount (₹)" value={totalAmount} InputProps={{ readOnly: true }} helperText="Amount + GST" />
          </Grid>
          <Grid item xs={12} md={6}>
            {field("paymentMode", "Payment Mode", { input: { select: true, required: true } },
              PAYMENT_MODES.map((mode) => <MenuItem key={mode} value={mode}>{mode}</MenuItem>))}
          </Grid>
          <Grid item xs={12} md={6}>{field("transactionId", "Transaction ID", { input: { required: true }, hint: "Reference of the payment received" })}</Grid>
          <Grid item xs={12}>
            <FormControlLabel
              control={<Checkbox checked={values.createdByAdmin} disabled={saving} onChange={(e) => setValues((p) => ({ ...p, createdByAdmin: e.target.checked }))} />}
              label="Recorded by admin"
            />
          </Grid>
        </Grid>
        <Typography variant="body2" sx={{ mt: 1, fontWeight: 600 }}>Total payable: {formatINR(totalAmount)}</Typography>

        <RazorpayCollect
          amountPayable={totalAmount}
          paymentMode={values.paymentMode}
          email={values.instituteEmail.trim()}
          userId={selectedInstitute?.id}
          onPaid={({ paymentId }) => { setValues((p) => ({ ...p, transactionId: paymentId })); clearError("transactionId"); }}
        />

        <Box sx={{ display: "flex", gap: 1, mt: 3 }}>
          <Button type="submit" variant="contained" disabled={saving}>{saving ? "Saving..." : "Save Subscription"}</Button>
          <Button variant="outlined" disabled={saving} onClick={() => navigate(SUBSCRIPTIONS_PATH)}>Cancel</Button>
        </Box>
      </form>
    </Paper>
  );
}
