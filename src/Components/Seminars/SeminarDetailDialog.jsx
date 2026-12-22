import React, { useEffect, useState } from "react";
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, LinearProgress, Stack, Typography, useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { message } from "antd";
import { getJobSettings } from "../Jobs/JobService";
import { getSeminarById, updateSeminar } from "./SeminarService";
import SeminarFormFields from "./SeminarFormFields";
import useSeminarImage from "./useSeminarImage";
import { Field } from "./SeminarUi";
import { detailGridSx, fullRow } from "./seminarStyles";
import {
  asArray, buildSeminarPayload, errorMessage, formFromSeminar, formatAmount, formatCount, formatDate, formatRevenue,
  getTotalRegistrations, getTotalRevenue,
  formatTime, isPaid, resolveLocation, validateSeminarForm,
} from "./seminarUtils";

const show = (value) =>
  value === null || value === undefined || value === "" ? "-" : value;

/**
 * Popup opened from a Seminar List row.
 * View mode shows the seminar; admins with edit rights can switch to edit mode and
 * update it in place (same fields, validation and payload as the Create Seminar page).
 */
export default function SeminarDetailDialog({
  open, seminar, canEdit = false, settings, onSettingsChange, onClose, onUpdated,
}) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("view");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const image = useSeminarImage();

  const seminarId = seminar?.id;

  // Open: show the row immediately, then load the full record.
  useEffect(() => {
    if (!open || seminarId == null) return undefined;
    let mounted = true;
    setMode("view");
    setError("");
    setForm(null);
    setShowErrors(false);
    setDetails(seminar);
    setLoading(true);

    getSeminarById(seminarId)
      .then((record) => {
        if (mounted && record && typeof record === "object") {
          setDetails((previous) => ({ ...previous, ...record }));
        }
      })
      .catch((loadError) => {
        console.error("Failed to load seminar details:", loadError);
        if (mounted) setError(errorMessage(loadError, "Could not load the latest seminar details."));
      })
      .finally(() => { if (mounted) setLoading(false); });

    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, seminarId]);

  const startEdit = async () => {
    setError("");
    setPreparing(true);
    let current = settings;
    try {
      // The list normally has these already; reload only if they are missing.
      if (asArray(current?.country).length === 0 || asArray(current?.location).length === 0) {
        const [country, location] = await Promise.all([getJobSettings("country"), getJobSettings("location")]);
        current = { country: asArray(country), location: asArray(location) };
        onSettingsChange?.(current);
      }
    } catch (settingsError) {
      console.error("Failed to load countries and locations:", settingsError);
      setError(errorMessage(settingsError, "Unable to load countries and locations."));
      setPreparing(false);
      return;
    }
    const record = details || seminar;
    setForm(formFromSeminar(record, asArray(current?.location)));
    image.reset(record?.imageS3Url || "");
    setShowErrors(false);
    setMode("edit");
    setPreparing(false);
  };

  const cancelEdit = () => {
    if (saving) return;
    setMode("view");
    setForm(null);
    setError("");
  };

  const handleClose = () => {
    if (!saving) onClose?.();
  };

  // Not a <form onSubmit>: dialogs inside the fields also submit forms and React
  // would forward those events to this one.
  const handleSave = async () => {
    setError("");
    setShowErrors(true);
    const errors = validateSeminarForm(form);
    if (Object.keys(errors).length > 0) {
      setError("Please fix the highlighted fields.");
      return;
    }
    setSaving(true);
    try {
      await updateSeminar(seminarId, buildSeminarPayload(form, image.keepUrl), image.file);
      message.success("Seminar updated.");
      await onUpdated?.();
      onClose?.();
    } catch (saveError) {
      console.error("Seminar update failed:", saveError);
      const text = errorMessage(saveError, "Unable to update seminar.");
      setError(text);
      message.error(text);
    } finally {
      setSaving(false);
    }
  };

  const data = details || seminar || {};
  const place = resolveLocation(data.locationId, settings?.location);
  const countryName = data.countryName || place.countryName;
  const locationName = data.locationName || place.locationName;
  const isEditing = mode === "edit";
  const errors = form ? validateSeminarForm(form) : {};

  const renderView = () => (
    <Stack spacing={1.25}>
      {data.imageS3Url && (
        <Box
          component="img"
          src={data.imageS3Url}
          alt={data.seminarTitle || "Seminar"}
          sx={{ width: "100%", maxHeight: 220, objectFit: "cover", borderRadius: 2, border: "1px solid #e2e8f0" }}
        />
      )}
      <Box sx={detailGridSx}>
        <Field label="Date">{formatDate(data.seminarDate)}</Field>
        <Field label="Time">{formatTime(data.seminarTime)}</Field>
        <Field label="Fee">{formatAmount(data)}</Field>
        <Field label="Paid Registrations">{formatCount(getTotalRegistrations(data))}</Field>
        <Field label="Total Revenue">{formatRevenue(getTotalRevenue(data))}</Field>
        <Field label="Country">{show(countryName)}</Field>
        <Field label="Location">{show(locationName)}</Field>
        <Field label="Venue Address" sx={fullRow}>
          <Box component="span" sx={{ whiteSpace: "pre-wrap" }}>{show(data.address)}</Box>
        </Field>
        <Field label="Information" sx={fullRow}>
          <Box component="span" sx={{ whiteSpace: "pre-wrap" }}>{show(data.information)}</Box>
        </Field>
      </Box>
    </Stack>
  );

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="md" fullScreen={fullScreen} scroll="paper">
      <DialogTitle sx={{ py: 1.25, pr: 2 }}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
          <Typography component="span" sx={{ fontSize: 17, fontWeight: 700, minWidth: 0, flex: 1, wordBreak: "break-word" }}>
            {isEditing ? "Edit seminar" : show(data.seminarTitle)}
          </Typography>
          {!isEditing && (
            <>
              <Chip size="small" variant="outlined" color={isPaid(data) ? "warning" : "info"} label={isPaid(data) ? "Paid" : "Free"} />
              <Chip
                size="small" variant="outlined"
                color={data.active === false ? "default" : "success"}
                label={data.active === false ? "Inactive" : "Active"}
              />
            </>
          )}
        </Stack>
      </DialogTitle>
      {loading && <LinearProgress sx={{ height: 2 }} />}
      <DialogContent dividers sx={{ py: 1.5 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 1.5, py: 0 }} onClose={() => setError("")}>
            {error}
          </Alert>
        )}
        {isEditing && form ? (
          <SeminarFormFields
            form={form}
            setForm={setForm}
            errors={errors}
            showErrors={showErrors}
            disabled={saving}
            settings={settings}
            onSettingsChange={onSettingsChange}
            image={image}
          />
        ) : renderView()}
      </DialogContent>
      <DialogActions sx={{ px: 2, py: 1 }}>
        {isEditing ? (
          <>
            <Button onClick={cancelEdit} disabled={saving} sx={{ textTransform: "none" }}>Cancel</Button>
            <Button
              variant="contained"
              onClick={handleSave}
              disabled={saving}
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
              <Button
                variant="contained"
                onClick={startEdit}
                disabled={preparing || loading}
                startIcon={preparing ? <CircularProgress size={16} color="inherit" /> : null}
                sx={{ textTransform: "none", boxShadow: "none" }}
              >
                Edit
              </Button>
            )}
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}
