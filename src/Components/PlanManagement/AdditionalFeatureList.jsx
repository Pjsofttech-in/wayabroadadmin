import React, { useCallback, useEffect, useState } from "react";
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack, TextField,
} from "@mui/material";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { Popconfirm, Table, message } from "antd";
import { createFeature, deleteFeature, getAllFeatures, updateFeature } from "./featureService";
import { getApiError, serialNo, validateFeatureName } from "./paidPlanUtils";
import { PageHeader } from "./PaidPlanUi";

// Catalogue of features that can be added to plans (create / rename / delete).
export default function AdditionalFeatureList() {
  const [features, setFeatures] = useState([]);
  const [page, setPage] = useState({ current: 1, pageSize: 10 });
  const { pageSize } = page;
  const current = Math.min(page.current, Math.max(1, Math.ceil(features.length / pageSize)));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllFeatures();
      setFeatures(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error("Failed to load features:", e);
      setError(getApiError(e));
      setFeatures([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openDialog = (feature = null) => {
    setEditing(feature);
    setName(feature?.name ?? "");
    setNameError("");
    setDialogOpen(true);
  };

  const save = async (event) => {
    event.preventDefault();
    const validation = validateFeatureName(name);
    if (validation) { setNameError(validation); return; }
    const duplicate = features.some((f) => f.id !== editing?.id && (f.name || "").trim().toLowerCase() === name.trim().toLowerCase());
    if (duplicate) { setNameError("A feature with this name already exists"); return; }

    setSaving(true);
    try {
      if (editing) await updateFeature(editing.id, name.trim());
      else await createFeature(name.trim());
      message.success(`Feature ${editing ? "updated" : "added"} successfully`);
      setDialogOpen(false);
      await load();
    } catch (e) {
      console.error("Failed to save feature:", e);
      message.error(getApiError(e, { fallback: "Could not save feature." }));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (feature) => {
    try {
      await deleteFeature(feature.id);
      setFeatures((previous) => previous.filter((f) => f.id !== feature.id));
      message.success("Feature deleted successfully");
    } catch (e) {
      console.error("Failed to delete feature:", e);
      message.error(getApiError(e, { fallback: "Could not delete feature." }));
    }
  };

  const columns = [
    { title: "Sr No", key: "srNo", width: 90, render: (_, __, index) => serialNo(current, pageSize, index) },
    { title: "Feature Name", dataIndex: "name", key: "name" },
    {
      title: "Actions", key: "actions", width: 120,
      render: (_, feature) => (
        <Stack direction="row" spacing={0.5}>
          <Button size="small" aria-label={`Rename ${feature.name}`} title="Rename" onClick={() => openDialog(feature)}><EditOutlined /></Button>
          <Popconfirm title={`Delete ${feature.name}?`} description="A feature that is still used by a plan cannot be deleted." onConfirm={() => remove(feature)} okText="Delete" cancelText="Cancel">
            <Button size="small" color="error" aria-label={`Delete ${feature.name}`} title="Delete"><DeleteOutlined /></Button>
          </Popconfirm>
        </Stack>
      ),
    },
  ];

  return (
    <Paper sx={{ p: 2, borderRadius: 2 }}>
      <PageHeader
        title="Features"
        subtitle="Features you add here can be assigned to any plan from the plan's page."
        actions={<Button variant="contained" startIcon={<PlusOutlined />} onClick={() => openDialog()}>Add Feature</Button>}
      />
      {error && <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={load}>Retry</Button>}>{error}</Alert>}
      <Table
        rowKey="id"
        columns={columns}
        dataSource={features}
        loading={loading}
        locale={{ emptyText: "No features yet. Click “Add Feature” to create one." }}
        pagination={{ current, pageSize, hideOnSinglePage: true, onChange: (c, s) => setPage({ current: c, pageSize: s }) }}
      />
      <Dialog open={dialogOpen} onClose={saving ? undefined : () => setDialogOpen(false)} fullWidth maxWidth="xs">
        <form onSubmit={save} noValidate>
          <DialogTitle>{editing ? "Rename Feature" : "Add Feature"}</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus fullWidth required size="small" margin="dense" label="Feature Name"
              value={name} onChange={(e) => { setName(e.target.value); setNameError(""); }}
              error={Boolean(nameError)} helperText={nameError} inputProps={{ maxLength: 100 }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Paper>
  );
}
