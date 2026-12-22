import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Box, Button, MenuItem, Stack, TextField } from "@mui/material";
import { Input, Popconfirm, Switch, Table, Tag, message } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import {
  CheckCircleOutlineRounded, CurrencyRupeeRounded, EventAvailableRounded, EventNoteRounded, FilterAltOffRounded,
  FilterAltRounded, GroupsRounded, FilterListRounded, PauseCircleOutlineRounded, PaymentsRounded,
} from "@mui/icons-material";
import { getJobSettings } from "../Jobs/JobService";
import { deleteSeminar, getSeminars, updateSeminarStatus } from "./SeminarService";
import SeminarDetailDialog from "./SeminarDetailDialog";
import { OverviewCard } from "./SeminarUi";
import { filterPanelSx, overviewGridWideSx, tableSx } from "./seminarStyles";
import {
  asArray, compareSeminars, errorMessage, formatAmount, formatCount, formatDate, formatRevenue, formatTime, getCountryId,
  getTotalRegistrations, getTotalRevenue, sumKnown,
  getName, isPaid, isUpcoming, normalizeDate, resolveLocation,
} from "./seminarUtils";

const SEMINARS_BASE = "/wayabroadadmin/admin/seminars";

const EMPTY_FILTERS = {
  keyword: "",
  countryId: "",
  locationId: "",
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
  const [settings, setSettings] = useState({ country: [], location: [] });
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

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setWarning("");
    const [seminarResult, countryResult, locationResult] = await Promise.allSettled([
      getSeminars(),
      getJobSettings("country"),
      getJobSettings("location"),
    ]);
    if (seminarResult.status === "fulfilled") {
      setSeminars(asArray(seminarResult.value));
    } else {
      console.error("Failed to load seminars:", seminarResult.reason);
      setSeminars([]);
      setError(errorMessage(seminarResult.reason, "Failed to load seminars."));
    }
    setSettings({
      country: countryResult.status === "fulfilled" ? asArray(countryResult.value) : [],
      location: locationResult.status === "fulfilled" ? asArray(locationResult.value) : [],
    });
    if (countryResult.status === "rejected" || locationResult.status === "rejected") {
      setWarning("Country and location names could not be loaded.");
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  // Add location / country names to each seminar. Earliest seminar first.
  const rows = useMemo(
    () => seminars
      .map((item) => ({ ...item, ...resolveLocation(item.locationId, settings.location) }))
      .sort(compareSeminars),
    [seminars, settings.location]
  );

  const filteredRows = useMemo(() => {
    const keyword = filters.keyword.trim().toLowerCase();
    const now = new Date();
    return rows.filter((item) => {
      if (keyword) {
        const haystack = [item.seminarTitle, item.address, item.locationName, item.countryName, item.information]
          .filter(Boolean).join(" ").toLowerCase();
        if (!haystack.includes(keyword)) return false;
      }
      if (filters.countryId && String(item.countryId) !== filters.countryId) return false;
      if (filters.locationId && String(item.locationId) !== filters.locationId) return false;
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
      paidRegistrations: sumKnown(rows, getTotalRegistrations),
      revenue: sumKnown(rows, getTotalRevenue),
    };
  }, [rows]);

  const changeFilter = (name, value) => {
    setPage(1);
    setFilters((previous) => {
      const next = { ...previous, [name]: value };
      if (name === "countryId") next.locationId = "";
      return next;
    });
  };

  const toggleFilter = (name, value) => changeFilter(name, filters[name] === value ? "" : value);

  const clearFilters = () => {
    setFilters({ ...EMPTY_FILTERS });
    setPage(1);
  };

  const activeFilterCount = [
    filters.keyword.trim(), filters.countryId, filters.locationId, filters.seminarType,
    filters.active, filters.timeline, filters.dateFrom, filters.dateTo,
  ].filter((value) => value !== "").length;

  const countryOptions = useMemo(
    () => settings.country.slice().sort((a, b) => getName(a).localeCompare(getName(b), undefined, { sensitivity: "base" })),
    [settings.country]
  );
  const locationOptions = useMemo(
    () => settings.location
      .filter((item) => !filters.countryId || String(getCountryId(item)) === filters.countryId)
      .sort((a, b) => getName(a).localeCompare(getName(b), undefined, { sensitivity: "base" })),
    [settings.location, filters.countryId]
  );

  const handleDelete = async (id) => {
    try {
      await deleteSeminar(id);
      message.success("Seminar deleted successfully.");
      await load();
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
      await updateSeminarStatus(id, checked);
      message.success(`Seminar ${checked ? "activated" : "deactivated"}.`);
      await load();
    } catch (requestError) {
      console.error("Failed to update seminar status:", requestError);
      message.error(errorMessage(requestError, "Failed to update seminar status."));
    } finally {
      setStatusUpdatingIds((previous) => previous.filter((value) => value !== id));
    }
  };

  const text = (value) => value || "-";
  const columns = [
    { title: "ID", dataIndex: "id", key: "id", width: 56, responsive: ["md"] },
    {
      title: "", dataIndex: "imageS3Url", key: "image", width: 52, responsive: ["lg"],
      render: (url) => url
        ? <Box component="img" src={url} alt="" sx={{ width: 40, height: 28, objectFit: "cover", borderRadius: 0.75, display: "block" }} />
        : null,
    },
    { title: "Seminar Title", dataIndex: "seminarTitle", key: "seminarTitle", ellipsis: true, render: text },
    { title: "Date", dataIndex: "seminarDate", key: "seminarDate", width: 110, render: (value) => formatDate(value) },
    { title: "Time", dataIndex: "seminarTime", key: "seminarTime", width: 85, responsive: ["sm"], render: (value) => formatTime(value) },
    { title: "Country", dataIndex: "countryName", key: "countryName", width: 110, ellipsis: true, responsive: ["lg"], render: text },
    { title: "Location", dataIndex: "locationName", key: "locationName", width: 120, ellipsis: true, responsive: ["md"], render: text },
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
      title: "Paid Reg.", key: "totalRegistrations", width: 80, align: "right", responsive: ["md"],
      render: (_, record) => formatCount(getTotalRegistrations(record)),
    },
    {
      title: "Revenue", key: "totalRevenue", width: 100, align: "right", ellipsis: true, responsive: ["md"],
      render: (_, record) => formatRevenue(getTotalRevenue(record)),
    },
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
                description="This action cannot be undone."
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
    { title: "Paid Registrations", value: overview.paidRegistrations, icon: <GroupsRounded />, color: "#E0674F" },
    { title: "Total Revenue", value: overview.revenue, prefix: "₹", icon: <CurrencyRupeeRounded />, color: "#29965A" },
  ];

  return (
    <Box sx={{ width: "100%", minWidth: 0, pb: 1 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 1, py: 0 }} onClose={() => setError("")}>{error}</Alert>
      )}
      {warning && (
        <Alert severity="warning" sx={{ mb: 1, py: 0 }} onClose={() => setWarning("")}>{warning}</Alert>
      )}

      <Box sx={overviewGridWideSx}>
        {overviewCards.map((card) => <OverviewCard key={card.title} loading={loading} {...card} />)}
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

      <Box sx={filterPanelSx(filtersOpen)}>
        {selectFilter("countryId", "Country", countryOptions.map((item) => ({ value: String(item.id), label: getName(item) || `#${item.id}` })))}
        {selectFilter("locationId", "Location", locationOptions.map((item) => ({ value: String(item.id), label: getName(item) || `#${item.id}` })))}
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
          locale={{ emptyText: activeFilterCount > 0 ? "No seminars match these filters." : "No seminars yet. Use Create Seminar to add one." }}
        />
      </Box>

      <SeminarDetailDialog
        open={detailOpen}
        seminar={detailSeminar}
        canEdit={canEdit}
        settings={settings}
        onSettingsChange={setSettings}
        onClose={() => setDetailOpen(false)}
        onUpdated={load}
      />
    </Box>
  );
}
