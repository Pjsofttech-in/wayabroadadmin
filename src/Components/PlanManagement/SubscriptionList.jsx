import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Button, Paper, Stack } from "@mui/material";
import { PlusOutlined } from "@ant-design/icons";
import { Input, Select, Table, Tag } from "antd";
import { getAllSubscriptions } from "./subscriptionService";
import { SUBSCRIPTION_CREATE_PATH } from "./paidPlanConfig";
import { calcTotalAmount, formatDate, formatINR, formatPlain, getApiError, isBlank } from "./paidPlanUtils";
import { PageHeader, SubscriptionStatusBadge } from "./PaidPlanUi";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
];

// Subscription history: every subscription recorded for an institute, newest first.
export default function SubscriptionList() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setUnavailable(false);
    try {
      const data = await getAllSubscriptions();
      setRows(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error("Failed to load subscriptions:", e);
      // 404/405: the backend has not deployed GET /getAllSubscriptions yet.
      if ([404, 405].includes(e?.response?.status)) {
        setUnavailable(true);
        setRows([]);
        return;
      }
      setError(getApiError(e, { forbidden: "You do not have permission to view subscriptions." }));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (status !== "all" && String(r.status).toLowerCase() !== status) return false;
      if (!q) return true;
      return [r.instituteName, r.instituteEmail, r.planName, r.transactionId, r.invoiceNo]
        .some((v) => String(v ?? "").toLowerCase().includes(q));
    });
  }, [rows, search, status]);

  const activeCount = rows.filter((r) => String(r.status).toLowerCase() === "active").length;

  const columns = [
    {
      title: "Institute", key: "institute",
      render: (_, r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.instituteName || "—"}</div>
          <div style={{ fontSize: 12, color: "#667085" }}>{r.instituteEmail}</div>
        </div>
      ),
    },
    { title: "Plan", dataIndex: "planName", key: "planName", render: (v) => formatPlain(v) },
    { title: "Status", dataIndex: "status", key: "status", render: (v) => <SubscriptionStatusBadge status={v} /> },
    { title: "Start", dataIndex: "subscriptStartDate", key: "start", render: (v) => formatDate(v) },
    { title: "End", dataIndex: "subscriptEndDate", key: "end", render: (v) => formatDate(v) },
    { title: "Validity", dataIndex: "validity", key: "validity", render: (v) => (v ? `${v} mo` : "—") },
    { title: "Amount", dataIndex: "amount", key: "amount", render: (v) => formatINR(v) },
    { title: "GST", key: "gst", render: (_, r) => `${formatINR(r.gstAmount)} (${r.gstPercent ?? 0}%)` },
    {
      // Older records were saved without a total; show amount + GST for them.
      title: "Total", key: "total",
      render: (_, r) => formatINR(!isBlank(r.totalAmount) ? r.totalAmount : (isBlank(r.amount) ? null : calcTotalAmount(r.amount, r.gstPercent))),
    },
    { title: "Mode", dataIndex: "paymentMode", key: "mode", render: (v) => (v ? <Tag>{v}</Tag> : "—") },
    { title: "Transaction ID", dataIndex: "transactionId", key: "txn", render: (v) => formatPlain(v) },
    { title: "Invoice", dataIndex: "invoiceNo", key: "invoice", render: (v) => formatPlain(v) },
  ];

  return (
    <Paper sx={{ p: 2, borderRadius: 2 }}>
      <PageHeader
        title="Subscriptions"
        subtitle={rows.length ? `${rows.length} recorded · ${activeCount} active` : "Subscriptions recorded for institutes appear here."}
        actions={<Button variant="contained" startIcon={<PlusOutlined />} onClick={() => navigate(SUBSCRIPTION_CREATE_PATH)}>New Subscription</Button>}
      />
      {unavailable && (
        <Alert severity="info" sx={{ mb: 2 }}>
          The subscription list is not available yet because the backend API <code>GET /getAllSubscriptions</code> has not been deployed.
          You can still add subscriptions; they will appear here once the API is live.
        </Alert>
      )}
      {error && <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={load}>Retry</Button>}>{error}</Alert>}
      {!unavailable && (
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mb: 2 }}>
        <Input.Search
          allowClear placeholder="Search institute, plan, transaction or invoice"
          value={search} onChange={(e) => setSearch(e.target.value)} style={{ maxWidth: 380 }}
        />
        <Select value={status} onChange={setStatus} options={STATUS_OPTIONS} style={{ minWidth: 150 }} />
      </Stack>
      )}
      {!unavailable && (
      <Table
        rowKey="id"
        columns={columns}
        dataSource={filtered}
        loading={loading}
        locale={{ emptyText: rows.length ? "No subscriptions match your search." : "No subscriptions recorded yet. Click “New Subscription” to add one." }}
        pagination={{ pageSize: 10, hideOnSinglePage: true }}
        scroll={{ x: 1300 }}
      />
      )}
    </Paper>
  );
}
