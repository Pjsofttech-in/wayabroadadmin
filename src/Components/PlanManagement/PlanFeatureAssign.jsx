import React, { useEffect, useRef, useState } from "react";
import {
  Alert, Box, Button, Checkbox, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, FormControlLabel, List, ListItem, Switch, Typography,
} from "@mui/material";
import { message } from "antd";
import { getAllFeatures, syncPlanFeatures } from "./featureService";
import { getApiError } from "./paidPlanUtils";

// Choose which features a plan includes and whether each is enabled.
// `assigned` is the plan's feature list ([{ addFeatureId, enabled, ... }]).
export default function PlanFeatureAssign({ open, plan, assigned, onClose, onSaved }) {
  const [features, setFeatures] = useState([]);
  const [selection, setSelection] = useState({}); // featureId -> { checked, enabled }
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);

  // Read through a ref so the dialog loads once per open, not on every parent render.
  const assignedRef = useRef(assigned);
  assignedRef.current = assigned;

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError("");
      try {
        const data = await getAllFeatures();
        if (cancelled) return;
        const list = Array.isArray(data) ? data : [];
        setFeatures(list);
        const byId = {};
        (assignedRef.current || []).forEach((f) => { byId[String(f.addFeatureId)] = f; });
        const initial = {};
        list.forEach((f) => {
          const existing = byId[String(f.id)];
          initial[String(f.id)] = { checked: Boolean(existing), enabled: existing ? Boolean(existing.enabled) : true };
        });
        setSelection(initial);
      } catch (e) {
        console.error("Failed to load features:", e);
        if (!cancelled) setLoadError(getApiError(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [open]);

  const update = (featureId, patch) =>
    setSelection((previous) => ({ ...previous, [featureId]: { ...previous[featureId], ...patch } }));

  const save = async () => {
    const featureEnableMap = {};
    Object.entries(selection).forEach(([featureId, state]) => {
      if (state.checked) featureEnableMap[featureId] = state.enabled;
    });
    setSaving(true);
    try {
      await syncPlanFeatures(plan.id, featureEnableMap);
      message.success("Plan features updated");
      onSaved?.();
    } catch (e) {
      console.error("Failed to save plan features:", e);
      message.error(getApiError(e, { forbidden: "You do not have permission to change plan features." }));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Assign Features{plan?.planName ? ` — ${plan.planName}` : ""}</DialogTitle>
      <DialogContent dividers>
        {loadError && <Alert severity="error" sx={{ mb: 1 }}>{loadError}</Alert>}
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}><CircularProgress size={28} /></Box>
        ) : features.length === 0 && !loadError ? (
          <Typography color="text.secondary">No features exist yet. Add some under the Features tab first.</Typography>
        ) : (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Tick the features this plan includes, then switch each one on or off. Unticking a feature removes it from the plan.
            </Typography>
            <List dense disablePadding>
              {features.map((f) => {
                const state = selection[String(f.id)] || { checked: false, enabled: true };
                return (
                  <ListItem key={f.id} disableGutters sx={{ display: "flex", justifyContent: "space-between" }}>
                    <FormControlLabel
                      control={<Checkbox checked={state.checked} onChange={(e) => update(String(f.id), { checked: e.target.checked })} />}
                      label={f.name}
                    />
                    <FormControlLabel
                      labelPlacement="start"
                      disabled={!state.checked}
                      control={<Switch size="small" checked={state.enabled} onChange={(e) => update(String(f.id), { enabled: e.target.checked })} />}
                      label={state.enabled ? "Enabled" : "Disabled"}
                    />
                  </ListItem>
                );
              })}
            </List>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>Cancel</Button>
        <Button variant="contained" onClick={save} disabled={saving || loading || Boolean(loadError)}>
          {saving ? "Saving..." : "Save"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
