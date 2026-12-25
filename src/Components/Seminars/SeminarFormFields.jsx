import React from "react";
import {
  Box, Button, FormControlLabel, IconButton, InputAdornment, MenuItem, Stack, Switch, TextField, Typography,
} from "@mui/material";
import { DeleteOutlineRounded, ImageOutlined, UploadFileRounded, OpenInNewRounded, PlaceOutlined } from "@mui/icons-material";
import {
  ADDRESS_MAX, GMAP_LINK_MAX, LOCATION_MAX, SEMINAR_TYPE_OPTIONS, TITLE_MAX, isWebLink,
  todayInput,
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

/**
 * Seminar form body shared by the Create Seminar page and the edit popup.
 */
export default function SeminarFormFields({
  form, setForm, errors = {}, showErrors = false, disabled = false,
  image, disallowPastDate = false,
}) {
  const setField = (field, value) => setForm((previous) => ({ ...previous, [field]: value }));
  const fieldError = (field) => (showErrors ? errors[field] : undefined);

  const isPaidSeminar = form.seminarType === "PAID";

  const handleTypeChange = (value) =>
    setForm((previous) => ({ ...previous, seminarType: value, amount: value === "FREE" ? "" : previous.amount }));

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
              inputProps={{ min: disallowPastDate ? todayInput() : undefined, max: "9999-12-31" }}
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
          <Box sx={fieldBox(220)}>
            <TextField
              fullWidth size="small" required label="Location" sx={fieldSx}
              value={form.location} disabled={disabled}
              onChange={(event) => setField("location", event.target.value)}
              inputProps={{ maxLength: LOCATION_MAX }}
              placeholder="e.g. Pune"
              error={Boolean(fieldError("location"))}
              helperText={fieldError("location")}
            />
          </Box>
          <Box sx={fieldBox(450)}>
            <TextField
              type="url" size="small" sx={fieldSx} fullWidth required label="Google Maps Link"
              value={form.gmapLink} disabled={disabled}
              onChange={(event) => setField("gmapLink", event.target.value)}
              inputProps={{ maxLength: GMAP_LINK_MAX }}
              placeholder="https://maps.app.goo.gl/..."
              error={Boolean(fieldError("gmapLink"))}
              helperText={fieldError("gmapLink") || "Paste the venue link from Google Maps (Share > Copy link)."}
              InputProps={{
                startAdornment: <InputAdornment position="start"><PlaceOutlined fontSize="small" /></InputAdornment>,
                endAdornment: isWebLink(form.gmapLink) ? (
                  <InputAdornment position="end">
                    <IconButton size="small" component="a" href={form.gmapLink.trim()} target="_blank" rel="noopener noreferrer" aria-label="Open map link">
                      <OpenInNewRounded fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
            />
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

    </Stack>
  );
}
