import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Box, Button, CircularProgress, Paper, Stack } from "@mui/material";
import { message } from "antd";
import { getJobSettings } from "../Jobs/JobService";
import { createSeminar } from "./SeminarService";
import SeminarFormFields from "./SeminarFormFields";
import useSeminarImage from "./useSeminarImage";
import {
  EMPTY_SEMINAR_FORM, asArray, buildSeminarPayload, errorMessage, validateSeminarForm,
} from "./seminarUtils";

const SEMINARS_BASE = "/wayabroadadmin/admin/seminars";

// Create Seminar page. Editing happens in the popup opened from the Seminar List.
export default function SeminarForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_SEMINAR_FORM);
  const [settings, setSettings] = useState({ country: [], location: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const image = useSeminarImage();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [country, location] = await Promise.all([
          getJobSettings("country"),
          getJobSettings("location"),
        ]);
        if (mounted) setSettings({ country: asArray(country), location: asArray(location) });
      } catch (loadError) {
        console.error("Failed to load countries and locations:", loadError);
        if (mounted) setError(errorMessage(loadError, "Unable to load countries and locations."));
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const errors = useMemo(() => validateSeminarForm(form), [form]);

  // Not a <form onSubmit>: the country dialog inside the fields also submits a form,
  // and React would forward that event to this one.
  const handleSubmit = async () => {
    setError("");
    setShowErrors(true);
    if (Object.keys(errors).length > 0) {
      setError("Please fix the highlighted fields.");
      return;
    }
    setSaving(true);
    try {
      await createSeminar(buildSeminarPayload(form, ""), image.file);
      message.success("Seminar created successfully.");
      navigate(`${SEMINARS_BASE}/list`);
    } catch (saveError) {
      console.error("Seminar save failed:", saveError);
      const text = errorMessage(saveError, "Unable to save seminar.");
      setError(text);
      message.error(text);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 1120, mx: "auto", minWidth: 0, pb: 2 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 1.25, py: 0 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Paper sx={{ display: "flex", justifyContent: "center", p: 3, borderRadius: 2, border: "1px solid #e6ebf2" }}>
          <CircularProgress />
        </Paper>
      ) : (
        <Stack spacing={0.75}>
          <SeminarFormFields
            form={form}
            setForm={setForm}
            errors={errors}
            showErrors={showErrors}
            disabled={saving}
            settings={settings}
            onSettingsChange={setSettings}
            image={image}
          />
          <Stack
            direction={{ xs: "column-reverse", sm: "row" }}
            spacing={0.75}
            justifyContent={{ xs: "stretch", sm: "flex-end" }}
          >
            <Button
              variant="outlined"
              onClick={() => navigate(`${SEMINARS_BASE}/list`)}
              disabled={saving}
              sx={{ width: { xs: "100%", sm: "auto" }, minWidth: { sm: 100 }, borderRadius: 1.5, textTransform: "none", fontWeight: 700, py: 0.65 }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleSubmit}
              disabled={saving}
              startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}
              sx={{ width: { xs: "100%", sm: "auto" }, minWidth: { sm: 135 }, borderRadius: 1.5, textTransform: "none", fontWeight: 700, boxShadow: "none", py: 0.65 }}
            >
              {saving ? "Saving..." : "Create Seminar"}
            </Button>
          </Stack>
        </Stack>
      )}
    </Box>
  );
}
