import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, Link, Stack, Typography, useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { message } from "antd";
import { updateSeminar } from "./SeminarService";
import SeminarFormFields from "./SeminarFormFields";
import useSeminarImage from "./useSeminarImage";
import { Field } from "./SeminarUi";
import { detailGridSx, fullRow } from "./seminarStyles";
import {
  buildSeminarPayload, errorMessage, formFromSeminar, formatAmount, formatCount, formatDate, formatRevenue,
  getTotalRevenue,
  formatTime, isPaid, isWebLink, validateSeminarForm,
} from "./seminarUtils";

const SEMINARS_BASE = "/wayabroadadmin/admin/seminars";
const show = (value) =>
  value === null || value === undefined || value === "" ? "-" : value;

/**
 * Popup opened from a Seminar List row.
 * View mode shows the seminar; admins with edit rights can switch to edit mode and
 * update it in place (same fields, validation and payload as the Create Seminar page).
 */
export default function SeminarDetailDialog({
  open, seminar, canEdit = false, onClose, onUpdated,
}) {
  const theme = useTheme();
  const navigate = useNavigate();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));

  const [mode, setMode] = useState("view");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const image = useSeminarImage();
  const savingRef = useRef(false);

  const seminarId = seminar?.id;

  // The list response contains the complete seminar response, so viewing a row
  // does not need a second GET for that same seminar.
  useEffect(() => {
    if (!open || seminarId == null) return;
    setMode("view");
    setError("");
    setForm(null);
    setShowErrors(false);
  }, [open, seminarId]);

  const startEdit = () => {
    setError("");
    const record = seminar;
    setForm(formFromSeminar(record));
    image.reset(record?.imageS3Url || "");
    setShowErrors(false);
    setMode("edit");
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
    if (savingRef.current) return;
    setError("");
    setShowErrors(true);
    const errors = validateSeminarForm(form);
    if (Object.keys(errors).length > 0) {
      setError("Please fix the highlighted fields.");
      return;
    }
    savingRef.current = true;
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
      savingRef.current = false;
      setSaving(false);
    }
  };

  const data = seminar || {};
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
        <Field label="Total Registrations">{formatCount(seminar?.registrationCount)}</Field>
        {canEdit && <Field label="Total Revenue">{formatRevenue(getTotalRevenue(data))}</Field>}
        <Field label="Location">{show(data.location)}</Field>
        <Field label="Google Maps Link" sx={fullRow}>
          {isWebLink(data.gmapLink) ? (
            <Link href={data.gmapLink.trim()} target="_blank" rel="noopener noreferrer" sx={{ wordBreak: "break-all" }}>
              Open in Google Maps
            </Link>
          ) : show(data.gmapLink)}
        </Field>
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
            <Button
              onClick={() => {
                handleClose();
                navigate(`${SEMINARS_BASE}/registrations?seminarId=${encodeURIComponent(seminarId)}`);
              }}
              sx={{ textTransform: "none" }}
            >
              View registrations
            </Button>
            {canEdit && (
              <Button
                variant="contained"
                onClick={startEdit}
                disabled={saving}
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
