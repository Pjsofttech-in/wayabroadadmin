import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, Box, Button, CircularProgress, Grid, Paper, TextField } from "@mui/material";
import { message } from "antd";
import { createPlan, getPlanById, updatePlan } from "./planService";
import { PAID_PLAN_BASE } from "./paidPlanConfig";
import { findUnsavedPlanFields, formatINR, getApiError, isBlank, priceAfterDiscount, toNumberOrNull, validatePlan } from "./paidPlanUtils";
import { PageHeader } from "./PaidPlanUi";

const EMPTY = { planName: "", mrp: "", price: "", discount: "", validity: "" };

// Shared by Create (mode="create") and Edit (mode="edit", route :id). Every field behaves
// the same in both modes.
export default function PaidPlanForm({ mode = "create" }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = mode === "edit";

  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return undefined;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError("");
      try {
        const plan = await getPlanById(id);
        if (cancelled) return;
        setValues({
          planName: plan?.planName ?? "",
          mrp: plan?.mrp ?? "",
          price: plan?.price ?? "",
          discount: plan?.discount ?? "",
          validity: plan?.validity ?? "",
        });
      } catch (e) {
        console.error("Failed to load plan:", e);
        if (!cancelled) setLoadError(getApiError(e, { forbidden: "You do not have permission to view this plan." }));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id, isEdit]);

  const setField = (field) => (event) => {
    setValues((previous) => ({ ...previous, [field]: event.target.value }));
    if (errors[field]) setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = validatePlan(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    // Optional fields are always sent (null when blank) so clearing a value on Edit works.
    const payload = {
      planName: values.planName.trim(),
      mrp: Number(values.mrp),
      price: isBlank(values.price) ? null : toNumberOrNull(values.price),
      discount: isBlank(values.discount) ? null : toNumberOrNull(values.discount),
      validity: isBlank(values.validity) ? null : toNumberOrNull(values.validity),
    };

    setSaving(true);
    try {
      const result = isEdit ? await updatePlan(id, payload) : await createPlan(payload);
      const unsaved = findUnsavedPlanFields(payload, result);
      if (unsaved.length) {
        // The server accepted the plan but did not store these optional fields (backend update pending).
        message.warning(`Plan saved, but the server did not store: ${unsaved.join(", ")}. This needs the pending backend update.`, 6);
      }
      if (isEdit) {
        message.success("Plan updated successfully");
        navigate(`${PAID_PLAN_BASE}/${id}`);
      } else {
        message.success("Plan created. Now assign its features.");
        navigate(result?.id ? `${PAID_PLAN_BASE}/${result.id}` : PAID_PLAN_BASE);
      }
    } catch (e) {
      console.error("Failed to save plan:", e);
      message.error(getApiError(e, {
        forbidden: isEdit ? "You do not have permission to update plans." : "You do not have permission to create plans.",
      }));
    } finally {
      setSaving(false);
    }
  };

  const disabled = saving || Boolean(loadError);
  const suggested = priceAfterDiscount(values.mrp, values.discount);

  return (
    <Paper sx={{ p: 2, borderRadius: 2, maxWidth: 800 }}>
      <PageHeader title={isEdit ? "Edit Plan" : "Create Plan"} subtitle="Fields marked * are required." />
      {loadError && <Alert severity="error" sx={{ mb: 2 }}>{loadError}</Alert>}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>
      ) : (
        <form onSubmit={submit} noValidate>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth size="small" required label="Plan Name" value={values.planName}
                onChange={setField("planName")} disabled={disabled}
                error={Boolean(errors.planName)} helperText={errors.planName} inputProps={{ maxLength: 100 }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth size="small" required type="number" label="MRP (₹)" value={values.mrp}
                onChange={setField("mrp")} disabled={disabled}
                error={Boolean(errors.mrp)} helperText={errors.mrp || "Maximum retail price"}
                inputProps={{ min: 0, step: "any" }}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth size="small" type="number" label="Price (₹)" value={values.price}
                onChange={setField("price")} disabled={disabled}
                error={Boolean(errors.price)} helperText={errors.price || "Optional. Selling price, not above MRP"}
                inputProps={{ min: 0, step: "any" }}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth size="small" type="number" label="Discount (%)" value={values.discount}
                onChange={setField("discount")} disabled={disabled}
                error={Boolean(errors.discount)}
                helperText={errors.discount || (suggested !== null ? `Optional. MRP after discount: ${formatINR(suggested)}` : "Optional. 0 to 100")}
                inputProps={{ min: 0, max: 100, step: "any" }}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth size="small" type="number" label="Validity (Months)" value={values.validity}
                onChange={setField("validity")} disabled={disabled}
                error={Boolean(errors.validity)} helperText={errors.validity || "Optional. Whole months"}
                inputProps={{ min: 1, step: 1 }}
              />
            </Grid>
          </Grid>
          <Box sx={{ display: "flex", gap: 1, mt: 3 }}>
            <Button type="submit" variant="contained" disabled={disabled}>{saving ? "Saving..." : "Save Plan"}</Button>
            <Button variant="outlined" disabled={saving} onClick={() => navigate(isEdit ? `${PAID_PLAN_BASE}/${id}` : PAID_PLAN_BASE)}>Cancel</Button>
          </Box>
        </form>
      )}
    </Paper>
  );
}
