import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Button, Paper, Stack } from "@mui/material";
import { DeleteOutlined, EditOutlined, EyeOutlined, PlusOutlined } from "@ant-design/icons";
import { Popconfirm, Table, message } from "antd";
import { deletePlan, getAllPlans } from "./planService";
import { PAID_PLAN_BASE } from "./paidPlanConfig";
import { formatINR, formatPlain, getApiError, serialNo } from "./paidPlanUtils";
import { PageHeader } from "./PaidPlanUi";

export default function PaidPlanList() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [page, setPage] = useState({ current: 1, pageSize: 10 });
  const { pageSize } = page;
  const current = Math.min(page.current, Math.max(1, Math.ceil(plans.length / pageSize)));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllPlans();
      setPlans(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error("Failed to load plans:", e);
      setError(getApiError(e, { forbidden: "You do not have permission to view plans." }));
      setPlans([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const remove = async (plan) => {
    try {
      await deletePlan(plan.id);
      setPlans((previous) => previous.filter((p) => p.id !== plan.id));
      message.success("Plan deleted successfully");
    } catch (e) {
      console.error("Failed to delete plan:", e);
      message.error(getApiError(e, { forbidden: "You do not have permission to delete plans.", fallback: "Could not delete the plan. It may be in use." }));
    }
  };

  const columns = [
    { title: "Sr No", key: "srNo", width: 80, render: (_, __, index) => serialNo(current, pageSize, index) },
    {
      title: "Plan Name", dataIndex: "planName", key: "planName",
      render: (name, plan) => (
        <Button size="small" sx={{ textTransform: "none", fontWeight: 600, p: 0 }} onClick={() => navigate(`${PAID_PLAN_BASE}/${plan.id}`)}>{name}</Button>
      ),
    },
    { title: "MRP (₹)", dataIndex: "mrp", key: "mrp", render: formatINR },
    { title: "Price (₹)", dataIndex: "price", key: "price", render: formatINR },
    { title: "Discount (%)", dataIndex: "discount", key: "discount", render: (v) => formatPlain(v, "%") },
    { title: "Validity (Months)", dataIndex: "validity", key: "validity", render: (v) => formatPlain(v) },
    {
      title: "Features", key: "features", width: 90,
      render: (_, plan) => (Array.isArray(plan.additionalFeatures) ? plan.additionalFeatures.length : 0),
    },
    {
      title: "Actions", key: "actions", width: 150,
      render: (_, plan) => (
        <Stack direction="row" spacing={0.5}>
          <Button size="small" aria-label={`View ${plan.planName}`} title="View details and features" onClick={() => navigate(`${PAID_PLAN_BASE}/${plan.id}`)}><EyeOutlined /></Button>
          <Button size="small" aria-label={`Edit ${plan.planName}`} title="Edit plan" onClick={() => navigate(`${PAID_PLAN_BASE}/edit/${plan.id}`)}><EditOutlined /></Button>
          <Popconfirm title={`Delete ${plan.planName}?`} description="This permanently deletes the plan and its feature assignments." onConfirm={() => remove(plan)} okText="Delete" cancelText="Cancel">
            <Button size="small" color="error" aria-label={`Delete ${plan.planName}`} title="Delete plan"><DeleteOutlined /></Button>
          </Popconfirm>
        </Stack>
      ),
    },
  ];

  return (
    <Paper sx={{ p: 2, borderRadius: 2 }}>
      <PageHeader
        title="Plans"
        subtitle="Create a plan, assign its features, then record subscriptions for institutes."
        actions={<Button variant="contained" startIcon={<PlusOutlined />} onClick={() => navigate(`${PAID_PLAN_BASE}/create`)}>Create Plan</Button>}
      />
      {error && <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={load}>Retry</Button>}>{error}</Alert>}
      <Table
        rowKey="id"
        columns={columns}
        dataSource={plans}
        loading={loading}
        locale={{ emptyText: "No plans yet. Click “Create Plan” to add the first one." }}
        pagination={{ current, pageSize, hideOnSinglePage: true, onChange: (c, s) => setPage({ current: c, pageSize: s }) }}
        scroll={{ x: 900 }}
      />
    </Paper>
  );
}
