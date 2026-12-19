import React, { useMemo, useState } from "react";
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel,
  InputAdornment, MenuItem, Stack, Switch, TextField, Typography,
} from "@mui/material";
import { DeleteOutlineRounded, ImageOutlined, UploadFileRounded } from "@mui/icons-material";
import { message } from "antd";
import { createJobSetting, getJobSettings } from "../Jobs/JobService";
import CountrySettingDialog from "../Jobs/CountrySettingDialog";
import {
  ADDRESS_MAX, SEMINAR_TYPE_OPTIONS, TITLE_MAX, asArray, errorMessage, getCountryId,
  getName, idString, isActive,
} from "./seminarUtils";

// Layout: each field gets a fixed width sized to its content (full width on mobile)
// and wraps onto the next line when the row is full (same approach as the Job Form).
const rowSx = { display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: { xs: 0.75, md: 1 } };
const fieldBox = (width) => ({ width: { xs: "100%", sm: width }, maxWidth: "100%", flex: "0 0 auto", minWidth: 0 });
const sectionSx = {
  p: { xs: 0.75, md: 1 },
  border: "1px solid #e6ebf2",
  borderRadius: 2,
  bgcolor: "#ffffff",
  boxShadow: "0 1px 3px rgba(15, 23, 42, 0.035)",
  minWidth: 0,
  "& .MuiFormHelperText-root": { mt: 0.35, mx: 0.25, lineHeight: 1.25 },
};
const fieldSx = {
  "& .MuiInputBase-root": { minWidth: 0 },
  "& .MuiInputLabel-root": { maxWidth: "calc(100% - 28px)" },
  "& .MuiInputLabel-asterisk": { color: "#f44336" },
};
const addButtonSx = { flexShrink: 0, whiteSpace: "nowrap", textTransform: "none", minHeight: 40 };

/**
 * Seminar form body shared by the Create Seminar page and the edit popup.
 * `settings` is { country: [], location: [] } from Job Settings (owned by the parent
 * so a country/location added here is visible everywhere).
 */
export default function SeminarFormFields({
  form, setForm, errors = {}, showErrors = false, disabled = false,
  settings, onSettingsChange, image,
}) {
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [newLocationName, setNewLocationName] = useState("");
  const [locationSaving, setLocationSaving] = useState(false);
  const [countryDialogOpen, setCountryDialogOpen] = useState(false);

  const setField = (field, value) => setForm((previous) => ({ ...previous, [field]: value }));
  const fieldError = (field) => (showErrors ? errors[field] : undefined);

  const countries = useMemo(
    () => asArray(settings?.country).slice().sort((a, b) =>
      getName(a).localeCompare(getName(b), undefined, { sensitivity: "base" })),
    [settings?.country]
  );
  const locations = useMemo(
    () => asArray(settings?.location)
      .filter((item) => !form.countryId || String(getCountryId(item)) === String(form.countryId))
      .sort((a, b) => getName(a).localeCompare(getName(b), undefined, { sensitivity: "base" })),
    [settings?.location, form.countryId]
  );

  const countryValue = countries.some((item) => String(item.id) === form.countryId) ? form.countryId : "";
  const locationValue = locations.some((item) => String(item.id) === form.locationId) ? form.locationId : "";
  const isPaidSeminar = form.seminarType === "PAID";

  const handleTypeChange = (value) =>
    setForm((previous) => ({ ...previous, seminarType: value, amount: value === "FREE" ? "" : previous.amount }));

  const handleCountryChange = (countryId) =>
    setForm((previous) => ({ ...previous, countryId, locationId: "" }));

  const handleCountrySaved = (refreshedCountries, created) => {
    const record = created?.data?.data ?? created?.data ?? created;
    const createdId = record?.id ?? record?.countryId;
    const createdName = getName(record).trim().toLowerCase();
    const match = refreshedCountries.find((item) =>
      (createdId != null && String(item.id) === String(createdId)) ||
      (createdName && getName(item).trim().toLowerCase() === createdName));
    onSettingsChange?.({ ...settings, country: refreshedCountries });
    if (match && isActive(match)) {
      setForm((previous) => ({ ...previous, countryId: idString(match.id), locationId: "" }));
    }
  };

  const handleAddLocation = async (event) => {
    event.preventDefault();
    // React forwards submit events from a dialog to ancestor forms; keep this one local.
    event.stopPropagation();
    const name = newLocationName.trim();
    if (!name) {
      message.error("Location name is required.");
      return;
    }
    if (!form.countryId) {
      message.error("Select a country first.");
      return;
    }
    setLocationSaving(true);
    try {
      // Same payload Job Settings uses for a location.
      const created = await createJobSetting("location", {
        location: name,
        countryId: Number(form.countryId),
        active: true,
      });
      const refreshed = asArray(await getJobSettings("location"));
      onSettingsChange?.({ ...settings, location: refreshed });
      const record = created?.data?.data ?? created?.data ?? created;
      const match = refreshed.find((item) =>
        (record?.id != null && String(item.id) === String(record.id)) ||
        (String(getCountryId(item)) === String(form.countryId) &&
          getName(item).trim().toLowerCase() === name.toLowerCase()));
      if (match) setField("locationId", idString(match.id));
      message.success("Location created.");
      setLocationDialogOpen(false);
      setNewLocationName("");
    } catch (error) {
      console.error("Failed to create location:", error);
      message.error(errorMessage(error, "Could not save location."));
    } finally {
      setLocationSaving(false);
    }
  };

  const handleFile = (event) => {
    const selected = event.target.files?.[0];
    event.target.value = ""; // allow choosing the same file again
    if (selected) image.pick(selected);
  };

  return (
    <Stack spacing={0.75}>
      <Box sx={sectionSx}>
        <Typography variant="subtitle2" fontWeight={750} sx={{ mb: 0.75 }}>Seminar Details</Typography>
        <Box sx={rowSx}>
          <Box sx={fieldBox(420)}>
            <TextField
              size="small" sx={fieldSx} fullWidth required label="Seminar Title"
              value={form.seminarTitle} disabled={disabled}
              onChange={(event) => setField("seminarTitle", event.target.value)}
              inputProps={{ maxLength: TITLE_MAX }}
              placeholder="e.g. Study in Germany: Free Counselling"
              error={Boolean(fieldError("seminarTitle"))}
              helperText={fieldError("seminarTitle") || `${form.seminarTitle.length}/${TITLE_MAX}`}
            />
          </Box>
          <Box sx={fieldBox(150)}>
            <TextField
              select size="small" sx={fieldSx} fullWidth required label="Seminar Type"
              value={form.seminarType} disabled={disabled}
              onChange={(event) => handleTypeChange(event.target.value)}
              error={Boolean(fieldError("seminarType"))}
              helperText={fieldError("seminarType")}
            >
              {SEMINAR_TYPE_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
              ))}
            </TextField>
          </Box>
          <Box sx={fieldBox(170)}>
            <TextField
              size="small" sx={fieldSx} fullWidth required={isPaidSeminar} label="Fee"
              value={form.amount} disabled={disabled || !isPaidSeminar}
              onChange={(event) => setField("amount", event.target.value)}
              inputProps={{ inputMode: "decimal", maxLength: 11 }}
              InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }}
              placeholder={isPaidSeminar ? "e.g. 500" : "Free"}
              error={Boolean(fieldError("amount"))}
              helperText={fieldError("amount") || (isPaidSeminar ? "Fee per person." : "No fee for free seminars.")}
            />
          </Box>
        </Box>
      </Box>

      <Box sx={sectionSx}>
        <Typography variant="subtitle2" fontWeight={750} sx={{ mb: 0.75 }}>Date & Venue</Typography>
        <Box sx={rowSx}>
          <Box sx={fieldBox(180)}>
            <TextField
              type="date" size="small" sx={fieldSx} fullWidth required label="Seminar Date"
              value={form.seminarDate} disabled={disabled}
              onChange={(event) => setField("seminarDate", event.target.value)}
              InputLabelProps={{ shrink: true }}
              inputProps={{ min: "1900-01-01", max: "9999-12-31" }}
              error={Boolean(fieldError("seminarDate"))}
              helperText={fieldError("seminarDate")}
            />
          </Box>
          <Box sx={fieldBox(150)}>
            <TextField
              type="time" size="small" sx={fieldSx} fullWidth required label="Seminar Time"
              value={form.seminarTime} disabled={disabled}
              onChange={(event) => setField("seminarTime", event.target.value)}
              InputLabelProps={{ shrink: true }}
              error={Boolean(fieldError("seminarTime"))}
              helperText={fieldError("seminarTime")}
            />
          </Box>
          <Box sx={fieldBox(390)}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={0.75} alignItems={{ xs: "stretch", sm: "flex-start" }} sx={{ minWidth: 0, width: "100%" }}>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <TextField
                  select size="small" sx={fieldSx} fullWidth required label="Country"
                  value={countryValue} disabled={disabled}
                  onChange={(event) => handleCountryChange(event.target.value)}
                  error={Boolean(fieldError("countryId"))}
                  helperText={fieldError("countryId")}
                >
                  <MenuItem value="">Select Country</MenuItem>
                  {countries.map((item) => (
                    <MenuItem key={item.id} value={idString(item.id)} disabled={!isActive(item)}>
                      {getName(item) || `#${item.id}`}{!isActive(item) ? " (Inactive)" : ""}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
              <Button variant="outlined" size="small" onClick={() => setCountryDialogOpen(true)} disabled={disabled} sx={addButtonSx}>
                Add Country
              </Button>
            </Stack>
          </Box>
          <Box sx={fieldBox(390)}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={0.75} alignItems={{ xs: "stretch", sm: "flex-start" }} sx={{ minWidth: 0, width: "100%" }}>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <TextField
                  select size="small" sx={fieldSx} fullWidth required label="Location"
                  value={locationValue} disabled={disabled || !form.countryId}
                  onChange={(event) => setField("locationId", event.target.value)}
                  error={Boolean(fieldError("locationId"))}
                  helperText={
                    fieldError("locationId") ||
                    (form.countryId && locations.length === 0 ? "No location for this country yet. Use Add Location." : undefined)
                  }
                >
                  <MenuItem value="">Select Location</MenuItem>
                  {locations.map((item) => (
                    <MenuItem key={item.id} value={idString(item.id)} disabled={!isActive(item)}>
                      {getName(item) || `#${item.id}`}{!isActive(item) ? " (Inactive)" : ""}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
              <Button
                variant="outlined" size="small" sx={addButtonSx}
                onClick={() => { setNewLocationName(""); setLocationDialogOpen(true); }}
                disabled={disabled || locationSaving || !form.countryId}
              >
                Add Location
              </Button>
            </Stack>
          </Box>
          <Box sx={{ width: "100%", maxWidth: 800 }}>
            <TextField
              size="small" sx={fieldSx} fullWidth multiline minRows={2} maxRows={5} label="Venue Address"
              value={form.address} disabled={disabled}
              onChange={(event) => setField("address", event.target.value)}
              inputProps={{ maxLength: ADDRESS_MAX }}
              placeholder="Venue name, street, city"
              error={Boolean(fieldError("address"))}
              helperText={fieldError("address") || `${form.address.length}/${ADDRESS_MAX}`}
            />
          </Box>
        </Box>
      </Box>

      <Box sx={sectionSx}>
        <Typography variant="subtitle2" fontWeight={750} sx={{ mb: 0.75 }}>Description & Image</Typography>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1} alignItems="flex-start">
          <Box sx={{ flex: 1, minWidth: 0, width: "100%" }}>
            <TextField
              size="small" sx={fieldSx} fullWidth multiline minRows={4} maxRows={10} label="Seminar Information"
              value={form.information} disabled={disabled}
              onChange={(event) => setField("information", event.target.value)}
              placeholder="Agenda, speakers, who should attend and what to bring"
            />
          </Box>
          <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ flex: "0 0 auto", maxWidth: "100%" }}>
            <Box
              sx={{
                width: 150, height: 100, flex: "0 0 150px", borderRadius: 1.5, overflow: "hidden",
                border: "1px dashed #cbd5e1", bgcolor: "#f8fafc", display: "grid", placeItems: "center", color: "#94a3b8",
              }}
            >
              {image.shownUrl ? (
                <Box component="img" src={image.shownUrl} alt="Seminar" sx={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <ImageOutlined />
              )}
            </Box>
            <Stack spacing={0.5} alignItems="flex-start">
              <Button component="label" variant="outlined" size="small" disabled={disabled} startIcon={<UploadFileRounded />} sx={{ textTransform: "none" }}>
                {image.shownUrl ? "Replace image" : "Upload image"}
                <input hidden type="file" accept="image/*" onChange={handleFile} />
              </Button>
              {image.shownUrl && (
                <Button size="small" color="error" disabled={disabled} startIcon={<DeleteOutlineRounded />} onClick={image.remove} sx={{ textTransform: "none" }}>
                  Remove image
                </Button>
              )}
              <Typography variant="caption" color={image.error ? "error" : "text.secondary"} sx={{ maxWidth: 190, lineHeight: 1.3 }}>
                {image.error || "Optional. JPG, PNG or WebP, up to 5 MB."}
              </Typography>
            </Stack>
          </Stack>
        </Stack>
      </Box>

      <Box sx={{ ...sectionSx, py: { xs: 0.5, md: 0.65 } }}>
        <FormControlLabel
          sx={{ m: 0, alignItems: "center" }}
          control={
            <Switch size="small" color="primary" checked={Boolean(form.active)} disabled={disabled}
              onChange={(event) => setField("active", event.target.checked)} />
          }
          label={
            <Box>
              <Typography variant="body2" fontWeight={700} lineHeight={1.25}>
                {form.active ? "Active" : "Inactive"}
              </Typography>
              <Typography variant="caption" color="text.secondary" lineHeight={1.25}>
                Inactive seminars are not open for new registrations.
              </Typography>
            </Box>
          }
        />
      </Box>

      <CountrySettingDialog
        open={countryDialogOpen}
        onClose={() => setCountryDialogOpen(false)}
        onSaved={handleCountrySaved}
      />

      <Dialog open={locationDialogOpen} onClose={() => !locationSaving && setLocationDialogOpen(false)} fullWidth maxWidth="xs">
        <Box component="form" onSubmit={handleAddLocation}>
          <DialogTitle>Add Location</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus fullWidth required margin="dense" label="Location Name"
              value={newLocationName}
              onChange={(event) => setNewLocationName(event.target.value)}
              inputProps={{ maxLength: 255 }}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setLocationDialogOpen(false)} disabled={locationSaving}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={locationSaving}>
              {locationSaving ? "Saving..." : "Create"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
