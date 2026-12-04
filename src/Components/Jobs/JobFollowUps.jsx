import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { Tag, message } from "antd";
import { AddCircleOutlineRounded } from "@mui/icons-material";
import { addJobFollowUp, getJobFollowUps } from "./JobService";

// Follow-up status options — mirrors the Job Inquiry STATUSES so the admin
// uses the same vocabulary they already know. The backend stores the status of a
// follow-up as plain text (max 30 characters), so these values are sent as they are.
const FOLLOWUP_STATUS_OPTIONS = [
  { value: "PENDING",      label: "Pending",         tag: "gold"       },
  { value: "INTERESTED",   label: "Interested",       tag: "cyan"       },
  { value: "SHORTLISTED",  label: "Not Interested",   tag: "blue"       },
  { value: "APPLY_LATER",  label: "Apply Later",      tag: "orange"     },
  { value: "PROCESS_2",    label: "DND",              tag: "purple"     },
  { value: "PROCESS_1",    label: "In Process",       tag: "processing" },
  { value: "SELECTED",     label: "Selected",         tag: "green"      },
  { value: "RINGING",      label: "Ringing",          tag: "lime"       },
  { value: "SWITCH_OFF",   label: "Switch Off",       tag: "default"    },
];

const CALL_COUNT_OPTIONS = [
  "Call 1", "Call 2", "Call 3", "Call 4", "Call 5", "Call 6",
];

// Styles — same approach as LeadFollowUps.jsx
const styles = {
  th: {
    padding: "10px 12px",
    textAlign: "left",
    fontWeight: 600,
    color: "#495057",
    backgroundColor: "#f1f3f5",
    borderBottom: "2px solid #dee2e6",
    whiteSpace: "nowrap",
    fontSize: 13,
  },
  td: {
    padding: "10px 12px",
    borderBottom: "1px solid #eee",
    verticalAlign: "top",
    wordBreak: "break-word",
    fontSize: 13,
  },
  tdCenter: {
    padding: "10px 12px",
    borderBottom: "1px solid #eee",
    textAlign: "center",
    verticalAlign: "middle",
    fontSize: 13,
  },
  noData: {
    textAlign: "center",
    padding: "24px",
    color: "#6c757d",
    fontStyle: "italic",
    fontSize: 13,
  },
};

// Helper: format a date/datetime string to readable locale string
const formatFollowUpDate = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

// Helper: get Tag color for a status value
const getFollowUpTagColor = (statusValue) =>
  FOLLOWUP_STATUS_OPTIONS.find((o) => o.value === statusValue)?.tag || "default";

const getFollowUpStatusLabel = (statusValue) =>
  FOLLOWUP_STATUS_OPTIONS.find((o) => o.value === statusValue)?.label || statusValue || "-";

// The backend reports some errors (validation, "not found") as HTTP 500 with a
// technical message such as:   400 BAD_REQUEST "Remark is required"
// or a long "Validation failed ... default message [Remark is required]" text.
// This pulls the readable part out so the admin sees a clear message.
const getFollowUpError = (error, fallback) => {
  if (!error?.response) return "Cannot reach the server. Check your connection and try again.";
  if (error.response.status === 403) {
    return "You do not have permission to perform this follow-up action.";
  }
  const raw = String(error.response.data?.message || "");
  const fieldMessages = [...raw.matchAll(/default message \[([^\]]+)\]/g)].map((m) => m[1]);
  if (fieldMessages.length) return fieldMessages[fieldMessages.length - 1];
  const reason = raw.match(/^\d{3}\s+[A-Z_]+\s+"(.+)"$/);
  if (reason) return reason[1];
  return raw && raw.length <= 160 && !raw.startsWith("Validation failed") ? raw : fallback;
};

// ─────────────────────────────────────────────────────────────────────────────
// JobFollowUps
//
// Props:
//   applicationId  — the job application ID (Long)
//   isBranch       — boolean; branch users cannot add follow-ups
//
// Backend (JobFollowUpController, role + email are sent by JobService):
//   • Fetch : GET  /job-applications/admin/{applicationId}/followups   (newest first)
//   • Add   : POST /job-applications/admin/{applicationId}/followups
//             body: { status, callCount, remark }   (status and remark are required)
//             response: { id, status, callCount, remark, createdAt, createdByEmail, createdByRole }
// ─────────────────────────────────────────────────────────────────────────────
const JobFollowUps = ({ applicationId, isBranch }) => {
  const [followUps, setFollowUps] = useState([]);
  const [loading, setLoading]     = useState(false);
  const [loadError, setLoadError] = useState("");

  // ── form state ────────────────────────────────────────────────────────────
  const [status, setStatus]       = useState("PENDING");
  const [callCount, setCallCount] = useState("Call 1");
  const [remark, setRemark]       = useState("");
  const [remarkError, setRemarkError] = useState("");
  const [saving, setSaving]       = useState(false);

  // ── load the saved follow-ups ─────────────────────────────────────────────
  const loadFollowUps = useCallback(async (isCurrent = () => true) => {
    if (!applicationId) {
      setFollowUps([]);
      return;
    }
    setLoading(true);
    setLoadError("");
    try {
      const data = await getJobFollowUps(applicationId);
      if (!isCurrent()) return;
      setFollowUps(Array.isArray(data) ? data : []);
    } catch (e) {
      if (!isCurrent()) return;
      setFollowUps([]);
      setLoadError(getFollowUpError(e, "Could not load follow-ups."));
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    let active = true;
    loadFollowUps(() => active);
    return () => {
      active = false;
    };
  }, [loadFollowUps]);

  // ── handlers ──────────────────────────────────────────────────────────────
  const handleRemarkChange = (e) => {
    setRemark(e.target.value);
    if (e.target.value.trim()) setRemarkError("");
  };

  const handleAdd = async () => {
    if (!applicationId) return;
    if (!remark.trim()) {
      setRemarkError("Remark is required to add a follow-up.");
      return;
    }

    setSaving(true);
    try {
      const saved = await addJobFollowUp(applicationId, {
        status,
        callCount,
        remark: remark.trim(),
      });
      // The server returns the saved entry (with its real id, time and author).
      setFollowUps((prev) => [saved, ...prev]);
      setStatus("PENDING");
      setCallCount("Call 1");
      setRemark("");
      setRemarkError("");
      message.success("Follow-up added.");
    } catch (e) {
      // Keep what the admin typed so nothing is lost; they can fix it and retry.
      message.error(getFollowUpError(e, "Could not save the follow-up. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  // ── render ────────────────────────────────────────────────────────────────
  return (
    <Box>
      {/* ── Add follow-up form (admin only) ──────────────────────────────── */}
      {!isBranch && (
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 1,
            alignItems: "flex-start",
            p: 1.5,
            mb: 2,
            border: "1px solid #e2e8f0",
            borderRadius: 2,
            backgroundColor: "#fafbfc",
          }}
        >
          {/* Call count */}
          <TextField
            select
            label="Call Count"
            value={callCount}
            onChange={(e) => setCallCount(e.target.value)}
            size="small"
            sx={{ flex: "1 1 110px", minWidth: 100 }}
            disabled={saving}
          >
            {CALL_COUNT_OPTIONS.map((opt) => (
              <MenuItem key={opt} value={opt}>{opt}</MenuItem>
            ))}
          </TextField>

          {/* Status */}
          <TextField
            select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            size="small"
            sx={{ flex: "1 1 140px", minWidth: 130 }}
            disabled={saving}
          >
            {FOLLOWUP_STATUS_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </TextField>

          {/* Remark */}
          <TextField
            label="Remark"
            value={remark}
            onChange={handleRemarkChange}
            size="small"
            sx={{ flex: "3 1 220px", minWidth: 180 }}
            required
            disabled={saving}
            error={Boolean(remarkError)}
            helperText={remarkError}
            inputProps={{ maxLength: 1000 }}
          />

          {/* Add button */}
          <Button
            variant="contained"
            onClick={handleAdd}
            disabled={saving || !remark.trim() || !applicationId}
            startIcon={
              saving
                ? <CircularProgress size={16} color="inherit" />
                : <AddCircleOutlineRounded />
            }
            sx={{
              height: 40,
              textTransform: "none",
              boxShadow: "none",
              whiteSpace: "nowrap",
              alignSelf: "flex-start",
            }}
          >
            {saving ? "Adding…" : "Add Follow-up"}
          </Button>
        </Box>
      )}

      {/* ── Follow-up history table ───────────────────────────────────────── */}
      <Typography
        variant="subtitle2"
        sx={{ mb: 1, fontWeight: 600, color: "#2c3e50", fontSize: 13 }}
      >
        Follow-up History
      </Typography>

      {loadError && (
        <Alert
          severity="error"
          sx={{ mb: 1 }}
          action={
            <Button color="inherit" size="small" onClick={() => loadFollowUps()}>
              Retry
            </Button>
          }
        >
          {loadError}
        </Alert>
      )}

      <Box sx={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "separate",
            borderSpacing: 0,
            borderRadius: 8,
            overflow: "hidden",
            boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
          }}
        >
          <thead>
            <tr>
              <th style={styles.th}>#</th>
              <th style={styles.th}>Date &amp; Time</th>
              <th style={styles.th}>Call Count</th>
              <th style={styles.th}>Status</th>
              <th style={styles.th}>Remark</th>
              <th style={styles.th}>By</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={styles.noData}>
                  <CircularProgress size={16} sx={{ mr: 1, verticalAlign: "middle" }} />
                  Loading follow-ups…
                </td>
              </tr>
            ) : followUps.length === 0 ? (
              <tr>
                <td colSpan={6} style={styles.noData}>
                  {loadError ? "Follow-ups could not be loaded." : "No follow-ups recorded yet."}
                </td>
              </tr>
            ) : (
              followUps.map((entry, idx) => (
                <tr
                  key={entry.id}
                  style={{ backgroundColor: idx % 2 === 0 ? "#fff" : "#fafafa" }}
                >
                  <td style={styles.tdCenter}>{followUps.length - idx}</td>
                  <td style={{ ...styles.td, whiteSpace: "nowrap" }}>
                    {formatFollowUpDate(entry.createdAt)}
                  </td>
                  <td style={styles.tdCenter}>{entry.callCount || "-"}</td>
                  <td style={styles.td}>
                    <Tag
                      color={getFollowUpTagColor(entry.status)}
                      style={{ marginInlineEnd: 0 }}
                    >
                      {getFollowUpStatusLabel(entry.status)}
                    </Tag>
                  </td>
                  <td style={{ ...styles.td, maxWidth: 320 }}>{entry.remark}</td>
                  <td style={{ ...styles.td, whiteSpace: "nowrap" }}>
                    {entry.createdByEmail || "-"}
                    {entry.createdByRole && (
                      <Typography component="div" variant="caption" color="text.secondary">
                        {entry.createdByRole}
                      </Typography>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Box>
    </Box>
  );
};

export default JobFollowUps;
