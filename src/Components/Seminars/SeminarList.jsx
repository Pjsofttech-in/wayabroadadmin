import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Box, Button, MenuItem, Stack, TextField } from "@mui/material";
import { Input, Popconfirm, Switch, Table, Tag, message } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import {
  CheckCircleOutlineRounded, CurrencyRupeeRounded, EventAvailableRounded, EventNoteRounded, FilterAltOffRounded,
  FilterAltRounded, GroupsRounded, FilterListRounded, PauseCircleOutlineRounded, PaymentsRounded,
} from "@mui/icons-material";
import { deleteSeminar, getSeminarRegistrations, getSeminars, updateSeminarStatus } from "./SeminarService";
import SeminarDetailDialog from "./SeminarDetailDialog";
import { OverviewCard } from "./SeminarUi";
import { filterPanelSx, overviewGridWideSx, tableSx } from "./seminarStyles";
import {
  asArray, compareSeminars, errorMessage, formatAmount, formatCount, formatDate, formatRevenue, formatTime,
  countRegistrations, getTotalRevenue, sumKnown, isPaid, isUpcoming, normalizeDate,
} from "./seminarUtils";

const SEMINARS_BASE = "/wayabroadadmin/admin/seminars";

// Wide screens: all 8 overview cards on one line, with tighter spacing and wrapping titles.
const oneLineCardsSx = {
  ...overviewGridWideSx,
  gridTemplateColumns: { ...overviewGridWideSx.gridTemplateColumns, lg: "repeat(8, minmax(0, 1fr))" },
  "& .MuiCardContent-root": { px: { lg: 0.75 } },
  "& .MuiCardContent-root > .MuiStack-root": { gap: { lg: 0.75 } },
  "& .MuiCardContent-root > .MuiStack-root > *": { ml: { lg: "0 !important" } },
  "& .MuiCardContent-root > .MuiStack-root > :first-of-type": {
    width: { lg: 28 }, height: { lg: 28 }, flexBasis: { lg: 28 },
  },
  "& .MuiTypography-overline": {
    whiteSpace: { lg: "normal" }, letterSpacing: { lg: 0 }, fontSize: { lg: 9 }, minHeight: { lg: "2.6em" },
  },
};

// Type, Status, When, Date from and Date to on one line from tablet width up.
const oneLineFiltersSx = (open) => {
  const base = filterPanelSx(open);
  return {
    ...base,
    boxSizing: "border-box",
    gridTemplateColumns: {
      ...base.gridTemplateColumns,
      md: "repeat(5, minmax(0, 1fr))",
      lg: "repeat(5, minmax(0, 1fr))",
    },
  };
};

const EMPTY_FILTERS = {
  keyword: "",
  seminarType: "",
  active: "",
  timeline: "",
  dateFrom: "",
  dateTo: "",
};

export default function SeminarList() {
  const navigate = useNavigate();
  const canEdit = (sessionStorage.getItem("role") || "") === "superAdmin";

  const [seminars, setSeminars] = useState([]);
  const [counts, setCounts] = useState(null); // null = not available
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailSeminar, setDetailSeminar] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  // IDs of seminars whose Active/Inactive toggle is currently being saved.
  const [statusUpdatingIds, setStatusUpdatingIds] = useState([]);

  const loadSeminars = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setSeminars(asArray(await getSeminars()));
    } catch (loadError) {
      console.error("Failed to load seminars:", loadError);
      setError(errorMessage(loadError, "Failed to load seminars."));
    }
    setLoading(false);
  }, []);

  const loadRegistrations = useCallback(async () => {
    setWarning("");
    try {
      setCounts(countRegistrations(asArray(await getSeminarRegistrations())));
    } catch (loadError) {
      console.error("Failed to load seminar registrations:", loadError);
      setCounts(null);
      setWarning(errorMessage(loadError, "Registration counts could not be loaded."));
    }
  }, []);

  const load = useCallback(
    () => Promise.all([loadSeminars(), loadRegistrations()]),
    [loadSeminars, loadRegistrations]
  );

  useEffect(() => { load(); }, [load]);

  // Earliest seminar first.
  const rows = useMemo(
    () => seminars
      .map((item) => ({ ...item, registrationCount: counts ? counts.get(String(item.id)) || 0 : null }))
      .sort(compareSeminars),
    [seminars, counts]
  );

  const filteredRows = useMemo(() => {
    const keyword = filters.keyword.trim().toLowerCase();
    const now = new Date();
    return rows.filter((item) => {
      if (keyword) {
        const haystack = [item.seminarTitle, item.location, item.address, item.information]
          .filter(Boolean).join(" ").toLowerCase();
        if (!haystack.includes(keyword)) return false;
      }
      if (filters.seminarType && (isPaid(item) ? "PAID" : "FREE") !== filters.seminarType) return false;
      if (filters.active !== "" && (item.active !== false) !== (filters.active === "true")) return false;
      if (filters.timeline === "upcoming" && !isUpcoming(item, now)) return false;
      if (filters.timeline === "past" && isUpcoming(item, now)) return false;
      const date = normalizeDate(item.seminarDate);
      if (filters.dateFrom && (!date || date < filters.dateFrom)) return false;
      if (filters.dateTo && (!date || date > filters.dateTo)) return false;
      return true;
    });
  }, [rows, filters]);

  const overview = useMemo(() => {
    const now = new Date();
    return {
      total: rows.length,
      active: rows.filter((item) => item.active !== false).length,
      inactive: rows.filter((item) => item.active === false).length,
      upcoming: rows.filter((item) => isUpcoming(item, now)).length,
      paid: rows.filter(isPaid).length,
      // Backend-provided per-seminar figures, added up for the header cards.
      registrations: sumKnown(rows, (row) => row.registrationCount),
      revenue: sumKnown(rows, getTotalRevenue),
    };
  }, [rows]);

  const changeFilter = (name, value) => {
    setPage(1);
    setFilters((previous) => ({ ...previous, [name]: value }));
  };

  const toggleFilter = (name, value) => changeFilter(name, filters[name] === value ? "" : value);

  const clearFilters = () => {
    setFilters({ ...EMPTY_FILTERS });
    setPage(1);
  };

  const activeFilterCount = [
    filters.keyword.trim(), filters.seminarType,
    filters.active, filters.timeline, filters.dateFrom, filters.dateTo,
  ].filter((value) => value !== "").length;

  const handleDelete = async (id) => {
    try {
      await deleteSeminar(id);
      message.success("Seminar deleted successfully.");
      setSeminars((previous) => previous.filter((item) => String(item.id) !== String(id)));
    } catch (requestError) {
      console.error("Failed to delete seminar:", requestError);
      message.error(
        `${errorMessage(requestError, "Failed to delete seminar.")} ` +
        "If this seminar already has registrations, set it to Inactive instead."
      );
    }
  };

  // The switch only changes after the backend confirms: the list is reloaded and
  // `checked` is read from the fresh row data.
  const handleStatusToggle = async (record, checked) => {
    const id = record.id;
    setStatusUpdatingIds((previous) => [...previous, id]);
    try {
      await updateSeminarStatus(record, checked);
      message.success(`Seminar ${checked ? "activated" : "deactivated"}.`);
      setSeminars((previous) => previous.map((item) =>
        String(item.id) === String(id) ? { ...item, active: checked } : item
      ));
    } catch (requestError) {
      console.error("Failed to update seminar status:", requestError);
      message.error(errorMessage(requestError, "Failed to update seminar status."));
    } finally {
      setStatusUpdatingIds((previous) => previous.filter((value) => value !== id));
    }
  };

  const text = (value) => value || "-";
  const columns = [
    { title: "Sr. No.", key: "serial", width: 72, responsive: ["md"], render: (_, __, index) => (page - 1) * pageSize + index + 1 },
    {
      title: "", dataIndex: "imageS3Url", key: "image", width: 52, responsive: ["lg"],
      render: (url) => url
        ? <Box component="img" src={url} alt="" sx={{ width: 40, height: 28, objectFit: "cover", borderRadius: 0.75, display: "block" }} />
        : null,
    },
    { title: "Seminar Title", dataIndex: "seminarTitle", key: "seminarTitle", ellipsis: true, render: text },
    { title: "Seminar Date", dataIndex: "seminarDate", key: "seminarDate", width: 110, render: (value) => formatDate(value) },
    { title: "Time", dataIndex: "seminarTime", key: "seminarTime", width: 85, responsive: ["sm"], render: (value) => formatTime(value) },
    {
      title: "Type", key: "seminarType", width: 70, responsive: ["sm"],
      render: (_, record) => (
        <Tag color={isPaid(record) ? "gold" : "blue"} style={{ marginInlineEnd: 0 }}>
          {isPaid(record) ? "Paid" : "Free"}
        </Tag>
      ),
    },
    { title: "Fee", key: "amount", width: 90, ellipsis: true, responsive: ["md"], render: (_, record) => formatAmount(record) },
    {
      title: "Total Reg.", key: "totalRegistrations", width: 80, align: "right", responsive: ["md"],
      render: (_, record) => formatCount(record.registrationCount),
    },
    ...(canEdit ? [{
      title: "Revenue", key: "totalRevenue", width: 100, align: "right", ellipsis: true, responsive: ["md"],
      render: (_, record) => formatRevenue(getTotalRevenue(record)),
    }] : []),
    {
      title: "Status", dataIndex: "active", key: "active", width: 110,
      render: (active, record) => {
        const updating = statusUpdatingIds.includes(record.id);
        return (
          // stopPropagation so toggling does not open the detail dialog.
          <span onClick={(event) => event.stopPropagation()}>
            <Switch
              size="small"
              checked={active !== false}
              checkedChildren="Active"
              unCheckedChildren="Inactive"
              loading={updating}
              disabled={!canEdit || updating}
              onChange={(checked) => handleStatusToggle(record, checked)}
            />
          </span>
        );
      },
    },
    ...(canEdit
      ? [{
          title: "", key: "actions", width: 48, align: "center",
          render: (_, record) => (
            <span onClick={(event) => event.stopPropagation()}>
              <Popconfirm
                title={`Delete "${record.seminarTitle || `seminar #${record.id}`}"?`}
                description={`This action cannot be undone. ${formatCount(record.registrationCount)} registrations are currently recorded.`}
                onConfirm={() => handleDelete(record.id)}
                okText="Delete"
                cancelText="Cancel"
              >
                <Button size="small" color="error" sx={{ minWidth: 0, p: 0.5 }} aria-label={`Delete seminar ${record.id}`}>
                  <DeleteOutlined />
                </Button>
              </Popconfirm>
            </span>
          ),
        }]
      : []),
  ];

  const selectFilter = (name, label, options, disabled = false) => (
    <TextField
      select size="small" label={label} value={filters[name]}
      onChange={(event) => changeFilter(name, event.target.value)}
      fullWidth sx={{ minWidth: 0, width: "100%" }} disabled={disabled}
    >
      <MenuItem value="">All</MenuItem>
      {options.map((item) => (
        <MenuItem key={item.value} value={item.value}>{item.label}</MenuItem>
      ))}
    </TextField>
  );

  const overviewCards = [
    { title: "Total Seminars", value: overview.total, icon: <EventNoteRounded />, color: "#2878C8", onClick: clearFilters },
    { title: "Active", value: overview.active, icon: <CheckCircleOutlineRounded />, color: "#29965A", onClick: () => toggleFilter("active", "true"), selected: filters.active === "true" },
    { title: "Inactive", value: overview.inactive, icon: <PauseCircleOutlineRounded />, color: "#7B8794", onClick: () => toggleFilter("active", "false"), selected: filters.active === "false" },
    { title: "Upcoming", value: overview.upcoming, icon: <EventAvailableRounded />, color: "#7654B8", onClick: () => toggleFilter("timeline", "upcoming"), selected: filters.timeline === "upcoming" },
    { title: "Paid Seminars", value: overview.paid, icon: <PaymentsRounded />, color: "#17A2B8", onClick: () => toggleFilter("seminarType", "PAID"), selected: filters.seminarType === "PAID" },
    { title: "Matching Filters", value: filteredRows.length, icon: <FilterAltRounded />, color: "#D49A16" },
    { title: "Total Registrations", value: overview.registrations, icon: <GroupsRounded />, color: "#E0674F" },
    { title: "Total Revenue", value: overview.revenue, prefix: "₹", icon: <CurrencyRupeeRounded />, color: "#29965A" },
  ];

  return (
    <Box sx={{ width: "100%", minWidth: 0, pb: 1 }}>
      {error && (
        <Alert
          severity="error" sx={{ mb: 1, py: 0 }} onClose={() => setError("")}
          action={<Button color="inherit" size="small" onClick={loadSeminars}>Retry</Button>}
        >
          {error}
        </Alert>
      )}
      {warning && (
        <Alert
          severity="warning" sx={{ mb: 1, py: 0 }} onClose={() => setWarning("")}
          action={<Button color="inherit" size="small" onClick={loadRegistrations}>Retry</Button>}
        >
          {warning}
        </Alert>
      )}

      <Box sx={oneLineCardsSx}>
        {overviewCards.filter((card) => canEdit || card.title !== "Total Revenue").map((card) => <OverviewCard key={card.title} loading={loading} {...card} />)}
      </Box>

      <Stack direction="row" alignItems="center" flexWrap="wrap" useFlexGap spacing={1} sx={{ mb: 1 }}>
        <Box sx={{ flex: "1 1 220px", minWidth: 0 }}>
          <Input.Search
            placeholder="Search seminars"
            allowClear
            value={filters.keyword}
            onChange={(event) => changeFilter("keyword", event.target.value)}
            style={{ width: "100%" }}
          />
        </Box>
        <Button
          size="small"
          startIcon={<FilterListRounded />}
          onClick={() => setFiltersOpen((open) => !open)}
          sx={{ display: { xs: "inline-flex", md: "none" }, textTransform: "none", whiteSpace: "nowrap" }}
        >
          Filters
        </Button>
        <Button
          size="small"
          startIcon={<FilterAltOffRounded />}
          onClick={clearFilters}
          disabled={activeFilterCount === 0}
          sx={{ textTransform: "none", whiteSpace: "nowrap" }}
        >
          {activeFilterCount > 0 ? `Clear (${activeFilterCount})` : "Clear"}
        </Button>
        {canEdit && (
          <Button
            size="small"
            variant="contained"
            startIcon={<PlusOutlined />}
            onClick={() => navigate(`${SEMINARS_BASE}/create`)}
            sx={{ textTransform: "none", whiteSpace: "nowrap", boxShadow: "none" }}
          >
            Create Seminar
          </Button>
        )}
      </Stack>

      <Box sx={oneLineFiltersSx(filtersOpen)}>
        {selectFilter("seminarType", "Type", [{ value: "FREE", label: "Free" }, { value: "PAID", label: "Paid" }])}
        {selectFilter("active", "Status", [{ value: "true", label: "Active" }, { value: "false", label: "Inactive" }])}
        {selectFilter("timeline", "When", [{ value: "upcoming", label: "Upcoming" }, { value: "past", label: "Past" }])}
        <TextField
          type="date" size="small" label="Date from" value={filters.dateFrom}
          onChange={(event) => changeFilter("dateFrom", event.target.value)}
          InputLabelProps={{ shrink: true }} inputProps={{ max: filters.dateTo || undefined }}
        />
        <TextField
          type="date" size="small" label="Date to" value={filters.dateTo}
          onChange={(event) => changeFilter("dateTo", event.target.value)}
          InputLabelProps={{ shrink: true }} inputProps={{ min: filters.dateFrom || undefined }}
        />
      </Box>

      <Box sx={tableSx}>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={filteredRows}
          loading={loading}
          size="small"
          onRow={(record) => ({
            onClick: () => {
              setDetailSeminar(record);
              setDetailOpen(true);
            },
          })}
          pagination={{
            current: page,
            pageSize,
            size: "small",
            showLessItems: true,
            showSizeChanger: true,
            pageSizeOptions: ["10", "20", "50", "100"],
            showTotal: (count, range) => `${range[0]}-${range[1]} of ${count}`,
            onChange: (current, size) => { setPage(current); setPageSize(size); },
          }}
          locale={{
            emptyText: error ? "Seminars could not be loaded." : activeFilterCount > 0
              ? "No seminars match these filters." : "No seminars yet. Use Create Seminar to add one.",
          }}
        />
      </Box>

      <SeminarDetailDialog
        open={detailOpen}
        seminar={detailSeminar}
        canEdit={canEdit}
        onClose={() => setDetailOpen(false)}
        onUpdated={loadSeminars}
      />
    </Box>
  );
}
