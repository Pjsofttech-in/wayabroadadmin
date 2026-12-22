import React, { useCallback, useEffect, useState } from "react";
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography,
} from "@mui/material";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { DeleteOutlineRounded, ImageOutlined, UploadFileRounded } from "@mui/icons-material";
import { Popconfirm, Table, message } from "antd";
import {
  createJobCompany, deleteJobCompany, getJobCompanies, updateJobCompany,
} from "./JobService";
import useImageUpload from "../Common/useImageUpload";
import {
  COMPANY_LINK_MAX, COMPANY_NAME_MAX, EMPTY_COMPANY_FORM, buildCompanyPayload, companyFormFrom,
  validateCompanyForm,
} from "./jobCompanyUtils";

const errorText = (error, fallback) =>
  error?.response?.data?.message || error?.response?.data?.error || error?.message || fallback;

// "Company" tab of Job Settings. Companies are optional on a job (Job Form / Job popup).
export default function JobCompanySettings() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_COMPANY_FORM);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const logo = useImageUpload();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getJobCompanies();
      setCompanies(Array.isArray(data) ? data : []);
    } catch (loadError) {
      console.error("Failed to load companies:", loadError);
      setCompanies([]);
      setError(errorText(loadError, "Failed to load companies."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openDialog = (company = null) => {
    setEditing(company);
    setForm(companyFormFrom(company));
    logo.reset(company?.companyLogoImg || "");
    setShowErrors(false);
    setDialogOpen(true);
  };

  const closeDialog = () => {
    if (!saving) setDialogOpen(false);
  };

  const errors = validateCompanyForm(form);

  // Not a <form onSubmit>, so Enter in a text box cannot submit half-filled data.
  const save = async () => {
    setShowErrors(true);
    if (Object.keys(errors).length > 0) return;
    setSaving(true);
    try {
      const payload = buildCompanyPayload(form, editing ? logo.keepUrl : "");
      if (editing) await updateJobCompany(editing.id, payload, logo.file);
      else await createJobCompany(payload, logo.file);
      message.success(`Company ${editing ? "updated" : "created"} successfully.`);
      setDialogOpen(false);
      await load();
    } catch (saveError) {
      console.error("Failed to save company:", saveError);
      message.error(errorText(saveError, "Could not save company."));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (company) => {
    try {
      await deleteJobCompany(company.id);
      message.success("Company deleted successfully.");
      await load();
    } catch (deleteError) {
      console.error("Failed to delete company:", deleteError);
      message.error(`${errorText(deleteError, "Could not delete company.")} It may be used by existing jobs.`);
    }
  };

  const text = (value) => value || "-";
  const columns = [
    { title: "ID", dataIndex: "id", key: "id", width: 80 },
    {
      title: "Logo", dataIndex: "companyLogoImg", key: "logo", width: 70,
      render: (url) => url
        ? <Box component="img" src={url} alt="" sx={{ width: 40, height: 28, objectFit: "contain", display: "block" }} />
        : null,
    },
    { title: "Name", dataIndex: "name", key: "name", render: text },
    {
      title: "Website", dataIndex: "officialWebsiteLink", key: "officialWebsiteLink", ellipsis: true,
      render: (value) => value
        ? <a href={value} target="_blank" rel="noopener noreferrer">{value}</a>
        : "-",
    },
    { title: "Information", dataIndex: "information", key: "information", ellipsis: true, render: text },
    {
      title: "Actions", key: "actions", width: 120,
      render: (_, record) => (
        <Stack direction="row" spacing={0.5}>
          <Button size="small" aria-label={`Edit ${record.name}`} onClick={() => openDialog(record)}><EditOutlined /></Button>
          <Popconfirm
            title={`Delete ${record.name}?`}
            description="Existing jobs may depend on this company."
            onConfirm={() => remove(record)}
            okText="Delete"
            cancelText="Cancel"
          >
            <Button size="small" color="error" aria-label={`Delete ${record.name}`}><DeleteOutlined /></Button>
          </Popconfirm>
        </Stack>
      ),
    },
  ];

  return (
    <>
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>{error}</Alert>}
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between" spacing={1.5} sx={{ mb: 2 }}>
        <Typography variant="h6" fontWeight={600}>Company</Typography>
        <Button variant="contained" startIcon={<PlusOutlined />} onClick={() => openDialog()}>Add Company</Button>
      </Stack>
      <Box sx={{ "& .ant-table": { fontSize: 13 }, "& .ant-table-thead > tr > th": { fontWeight: 600, whiteSpace: "nowrap" } }}>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={companies}
          loading={loading}
          size="middle"
          scroll={{ x: "max-content" }}
          pagination={{
            defaultPageSize: 20,
            showSizeChanger: true,
            pageSizeOptions: ["20", "50", "100", "150", "200"],
            showTotal: (total) => `${total} company records`,
          }}
        />
      </Box>

      <Dialog open={dialogOpen} onClose={closeDialog} fullWidth maxWidth="sm">
        <DialogTitle>{editing ? "Edit" : "Add"} Company</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              autoFocus fullWidth required label="Company Name" value={form.name} disabled={saving}
              onChange={(event) => setForm((previous) => ({ ...previous, name: event.target.value }))}
              inputProps={{ maxLength: COMPANY_NAME_MAX }}
              error={showErrors && Boolean(errors.name)}
              helperText={(showErrors && errors.name) || `${form.name.length}/${COMPANY_NAME_MAX}`}
            />
            <TextField
              fullWidth label="Official Website" value={form.officialWebsiteLink} disabled={saving}
              onChange={(event) => setForm((previous) => ({ ...previous, officialWebsiteLink: event.target.value }))}
              inputProps={{ maxLength: COMPANY_LINK_MAX }}
              placeholder="https://example.com"
              error={showErrors && Boolean(errors.officialWebsiteLink)}
              helperText={showErrors && errors.officialWebsiteLink}
            />
            <TextField
              fullWidth multiline minRows={3} maxRows={8} label="Information" value={form.information} disabled={saving}
              onChange={(event) => setForm((previous) => ({ ...previous, information: event.target.value }))}
            />
            <Stack direction="row" spacing={1.5} alignItems="flex-start">
              <Box
                sx={{
                  width: 110, height: 72, flex: "0 0 110px", borderRadius: 1.5, overflow: "hidden",
                  border: "1px dashed #cbd5e1", bgcolor: "#f8fafc", display: "grid", placeItems: "center", color: "#94a3b8",
                }}
              >
                {logo.shownUrl
                  ? <Box component="img" src={logo.shownUrl} alt="Company logo" sx={{ width: "100%", height: "100%", objectFit: "contain" }} />
                  : <ImageOutlined />}
              </Box>
              <Stack spacing={0.5} alignItems="flex-start">
                <Button component="label" variant="outlined" size="small" disabled={saving} startIcon={<UploadFileRounded />} sx={{ textTransform: "none" }}>
                  {logo.shownUrl ? "Replace logo" : "Upload logo"}
                  <input
                    hidden type="file" accept="image/*"
                    onChange={(event) => {
                      const selected = event.target.files?.[0];
                      event.target.value = "";
                      if (selected) logo.pick(selected);
                    }}
                  />
                </Button>
                {logo.shownUrl && (
                  <Button size="small" color="error" disabled={saving} startIcon={<DeleteOutlineRounded />} onClick={logo.remove} sx={{ textTransform: "none" }}>
                    Remove logo
                  </Button>
                )}
                <Typography variant="caption" color={logo.error ? "error" : "text.secondary"}>
                  {logo.error || "Optional. JPG, PNG or WebP, up to 5 MB."}
                </Typography>
              </Stack>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeDialog} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={saving}>
            {saving ? "Saving..." : editing ? "Update" : "Create"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
