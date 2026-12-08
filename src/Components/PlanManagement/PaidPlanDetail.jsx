import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, Box, Button, CircularProgress, Grid, Paper, Stack, Typography } from "@mui/material";
import { Popconfirm, Switch, Table, message } from "antd";
import { DeleteOutlined } from "@ant-design/icons";
import { deletePlan, getPlanById } from "./planService";
import { getFeaturesByPlanId, syncPlanFeatures } from "./featureService";
import { PAID_PLAN_BASE, SUBSCRIPTION_CREATE_PATH } from "./paidPlanConfig";
import { buildFeatureMap, formatINR, formatPlain, getApiError } from "./paidPlanUtils";
import { FeatureBadge, PageHeader } from "./PaidPlanUi";
import PlanFeatureAssign from "./PlanFeatureAssign";

function InfoItem({ label, value }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="body1" sx={{ fontWeight: 600 }}>{value}</Typography>
    </Box>
  );
}

export default function PaidPlanDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [plan, setPlan] = useState(null);
  const [features, setFeatures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [assignOpen, setAssignOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // The plan and its features come from two endpoints: the plan DTO only lists feature names
  // (no ids), while the per-plan feature endpoint returns ids needed for editing.
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [planData, featureData] = await Promise.all([getPlanById(id), getFeaturesByPlanId(id)]);
      setPlan(planData);
      setFeatures(Array.isArray(featureData) ? featureData : []);
    } catch (e) {
      console.error("Failed to load plan:", e);
      setError(getApiError(e, { forbidden: "You do not have permission to view this plan." }));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Every feature change goes through the same sync call used by the Assign dialog.
  const changeFeatures = async (options, successText) => {
    setBusy(true);
    try {
      await syncPlanFeatures(plan.id, buildFeatureMap(features, options));
      const fresh = await getFeaturesByPlanId(plan.id);
      setFeatures(Array.isArray(fresh) ? fresh : []);
      message.success(successText);
    } catch (e) {
      console.error("Failed to update plan features:", e);
      message.error(getApiError(e, { forbidden: "You do not have permission to change plan features." }));
    } finally {
      setBusy(false);
    }
  };

  const removePlan = async () => {
    try {
      await deletePlan(plan.id);
      message.success("Plan deleted successfully");
      navigate(PAID_PLAN_BASE);
    } catch (e) {
      console.error("Failed to delete plan:", e);
      message.error(getApiError(e, { forbidden: "You do not have permission to delete plans.", fallback: "Could not delete the plan. It may be in use." }));
    }
  };

  const columns = [
    { title: "Feature", dataIndex: "addFeatureName", key: "addFeatureName" },
    { title: "Status", key: "status", width: 120, render: (_, f) => <FeatureBadge enabled={Boolean(f.enabled)} /> },
    {
      title: "Actions", key: "action", width: 170,
      render: (_, f) => (
        <Stack direction="row" spacing={1} alignItems="center">
          <Switch
            checked={Boolean(f.enabled)}
            disabled={busy}
            checkedChildren="On" unCheckedChildren="Off"
            onChange={(checked) => changeFeatures({ setId: f.addFeatureId, setEnabled: checked }, `${f.addFeatureName} ${checked ? "enabled" : "disabled"}`)}
            aria-label={`Toggle ${f.addFeatureName}`}
          />
          <Popconfirm title="Remove this feature from the plan?" onConfirm={() => changeFeatures({ removeId: f.addFeatureId }, "Feature removed from plan")} okText="Remove" cancelText="Cancel">
            <Button size="small" color="error" disabled={busy} aria-label={`Remove ${f.addFeatureName}`}><DeleteOutlined /></Button>
          </Popconfirm>
        </Stack>
      ),
    },
  ];

  if (loading && !plan) return <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}><CircularProgress /></Box>;
  if (error || !plan) {
    return (
      <Paper sx={{ p: 2, borderRadius: 2 }}>
        <Alert severity="error" sx={{ mb: 2 }}>{error || "Plan not found."}</Alert>
        <Button variant="outlined" onClick={() => navigate(PAID_PLAN_BASE)}>Back to Plans</Button>
      </Paper>
    );
  }

  return (
    <Stack spacing={2}>
      <Paper sx={{ p: 2, borderRadius: 2 }}>
        <PageHeader
          title={plan.planName}
          subtitle="Plan details and features"
          actions={(
            <>
              <Button variant="outlined" onClick={() => navigate(PAID_PLAN_BASE)}>Back to Plans</Button>
              <Button variant="outlined" onClick={() => navigate(`${PAID_PLAN_BASE}/edit/${plan.id}`)}>Edit</Button>
              <Button variant="contained" onClick={() => navigate(`${SUBSCRIPTION_CREATE_PATH}?planId=${plan.id}`)}>New Subscription</Button>
              <Popconfirm title={`Delete ${plan.planName}?`} description="This permanently deletes the plan and its feature assignments." onConfirm={removePlan} okText="Delete" cancelText="Cancel">
                <Button variant="outlined" color="error">Delete</Button>
              </Popconfirm>
            </>
          )}
        />
        <Grid container spacing={2}>
          <Grid item xs={6} md={3}><InfoItem label="MRP" value={formatINR(plan.mrp)} /></Grid>
          <Grid item xs={6} md={3}><InfoItem label="Price" value={formatINR(plan.price)} /></Grid>
          <Grid item xs={6} md={3}><InfoItem label="Discount" value={formatPlain(plan.discount, "%")} /></Grid>
          <Grid item xs={6} md={3}><InfoItem label="Validity" value={plan.validity === null || plan.validity === undefined ? "—" : `${plan.validity} month(s)`} /></Grid>
        </Grid>
      </Paper>

      <Paper sx={{ p: 2, borderRadius: 2 }}>
        <PageHeader
          title="Features in this plan"
          subtitle="Switch a feature off to keep it listed but unavailable to subscribers."
          actions={<Button variant="contained" onClick={() => setAssignOpen(true)} disabled={busy}>Assign Features</Button>}
        />
        <Table
          rowKey="addFeatureId"
          columns={columns}
          dataSource={features}
          loading={busy}
          locale={{ emptyText: "No features assigned yet. Click “Assign Features” to add some." }}
          pagination={false}
          size="small"
        />
      </Paper>

      <PlanFeatureAssign
        open={assignOpen}
        plan={plan}
        assigned={features}
        onClose={() => setAssignOpen(false)}
        onSaved={() => { setAssignOpen(false); load(); }}
      />
    </Stack>
  );
}
