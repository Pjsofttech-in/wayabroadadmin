import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Alert, Box, Button, MenuItem, Stack, TextField } from "@mui/material";
import { Input, Popconfirm, Table, Tag, message } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import FileDownloadOutlined from "@mui/icons-material/FileDownloadOutlined";
import {
  EventNoteRounded, FilterAltOffRounded, FilterAltRounded, FilterListRounded,
  GroupsRounded, TodayRounded, DateRangeRounded,
} from "@mui/icons-material";
import {
  deleteSeminarRegistration, getSeminarRegistrations, getSeminars,
} from "./SeminarService";
import { RegistrationAddDialog, RegistrationDetailDialog } from "./SeminarRegistrationDialogs";
import { OverviewCard } from "./SeminarUi";
import { filterPanelSx, overviewGridSx, tableSx } from "./seminarStyles";
import {
  asArray, compareSeminars, errorMessage, formatDate, normalizeDate, todayInput,
} from "./seminarUtils";

const EMPTY_FILTERS = { keyword: "", seminarId: "", status: "", dateFrom: "", dateTo: "" };

const daysAgoInput = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const downloadCsv = (rows, filename) => {
  const cell = (value) => {
    const text = String(value ?? "");
    let firstMeaningfulCharacter = 0;
    while (
      firstMeaningfulCharacter < text.length &&
      (/\s/.test(text[firstMeaningfulCharacter]) || text.charCodeAt(firstMeaningfulCharacter) === 0xFEFF)
    ) {
      firstMeaningfulCharacter += 1;
    }
    const safeText = "=+-@".includes(text[firstMeaningfulCharacter]) ? `'${text}` : text;
    return `"${safeText.replace(/"/g, '""')}"`;
  };
  const csv = `\uFEFF${rows.map((row) => row.map(cell).join(",")).join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
};

// Seminar Registrations = form submissions of type SEMINAR.
export default function SeminarRegistrations() {
  const canEdit = (sessionStorage.getItem("role") || "") === "superAdmin";

  const canAdd = ["superAdmin", "branch", "staff"].includes(sessionStorage.getItem("role"));

  const [searchParams, setSearchParams] = useSearchParams();
  const [registrations, setRegistrations] = useState([]);
  const [seminars, setSeminars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [filters, setFilters] = useState(() => ({
    ...EMPTY_FILTERS,
    seminarId: searchParams.get("seminarId") || "",
  }));
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRegistrations(asArray(await getSeminarRegistrations()));
    } catch (loadError) {
      console.error("Failed to load seminar registrations:", loadError);
      setRegistrations([]);
      setError(errorMessage(loadError, "Failed to load seminar registrations."));
    }
    setLoading(false);
  }, []);

  const loadSeminars = useCallback(async () => {
    setWarning("");
    try {
      setSeminars(asArray(await getSeminars()).sort(compareSeminars));
    } catch (loadError) {
      console.error("Failed to load seminars:", loadError);
      setSeminars([]);
      setWarning(errorMessage(loadError, "The seminar list could not be loaded."));
    }
  }, []);

  const load = useCallback(
    () => Promise.all([loadRegistrations(), loadSeminars()]),
    [loadRegistrations, loadSeminars]
  );

  useEffect(() => { load(); }, [load]);

  // Ascending by id, like the Job Inquiry list.
  const rows = useMemo(
    () => registrations.slice().sort((a, b) => Number(a.id ?? 0) - Number(b.id ?? 0)),
    [registrations]
  );

  const statusOptions = useMemo(
    () => [...new Set(rows.map((item) => (item.status || "").trim()).filter(Boolean))].sort(),
    [rows]
  );

  const filteredRows = useMemo(() => {
    const keyword = filters.keyword.trim().toLowerCase();
    return rows.filter((item) => {
      if (keyword) {
        const haystack = [item.name, item.email, item.phoneNumber, item.seminarTitle, item.remark]
          .filter(Boolean).join(" ").toLowerCase();
        if (!haystack.includes(keyword)) return false;
      }
      if (filters.seminarId && String(item.seminarId) !== filters.seminarId) return false;
      if (filters.status && (item.status || "") !== filters.status) return false;
      const date = normalizeDate(item.enquiryDate);
      if (filters.dateFrom && (!date || date < filters.dateFrom)) return false;
      if (filters.dateTo && (!date || date > filters.dateTo)) return false;
      return true;
    });
  }, [rows, filters]);

  const overview = useMemo(() => {
    const today = todayInput();
    const weekStart = daysAgoInput(6);
    return {
      total: rows.length,
      today: rows.filter((item) => normalizeDate(item.enquiryDate) === today).length,
      week: rows.filter((item) => normalizeDate(item.enquiryDate) >= weekStart).length,
      seminars: new Set(rows.map((item) => item.seminarId).filter((id) => id != null)).size,
    };
  }, [rows]);

  const changeFilter = (name, value) => {
    setPage(1);
    setFilters((previous) => ({ ...previous, [name]: value }));
    if (name === "seminarId") {
      const next = new URLSearchParams(searchParams);
      if (value) next.set("seminarId", value);
      else next.delete("seminarId");
      setSearchParams(next, { replace: true });
    }
  };
  const clearFilters = () => {
    setFilters({ ...EMPTY_FILTERS });
    setPage(1);
    setSearchParams({}, { replace: true });
  };
  const activeFilterCount = Object.values({ ...filters, keyword: filters.keyword.trim() })
    .filter((value) => value !== "").length;

  const handleDelete = async (id) => {
    try {
      await deleteSeminarRegistration(id);
      message.success("Registration deleted successfully.");
      await loadRegistrations();
    } catch (requestError) {
      console.error("Failed to delete registration:", requestError);
      message.error(errorMessage(requestError, "Failed to delete registration."));
    }
  };

  const text = (value) => value || "-";
  const columns = [
    { title: "Sr. No.", key: "serial", width: 72, responsive: ["md"], render: (_, __, index) => (page - 1) * pageSize + index + 1 },
    { title: "Name", dataIndex: "name", key: "name", ellipsis: true, render: text },
    { title: "Phone", dataIndex: "phoneNumber", key: "phoneNumber", width: 125, render: text },
    { title: "Email", dataIndex: "email", key: "email", width: 190, ellipsis: true, responsive: ["lg"], render: text },
    { title: "Seminar", dataIndex: "seminarTitle", key: "seminarTitle", width: 210, ellipsis: true, responsive: ["sm"], render: text },
    {
      title: "Registered on", dataIndex: "enquiryDate", key: "enquiryDate", width: 115, responsive: ["md"],
      render: (value) => (value ? formatDate(value) : "-"),
    },
    {
      title: "Status", dataIndex: "status", key: "status", width: 95,
      render: (value) => (value ? <Tag style={{ marginInlineEnd: 0 }}>{value}</Tag> : "-"),
    },
    { title: "Remark", dataIndex: "remark", key: "remark", width: 170, ellipsis: true, responsive: ["xl"], render: text },
    ...(canEdit
      ? [{
          title: "", key: "actions", width: 48, align: "center",
          render: (_, record) => (
            <span onClick={(event) => event.stopPropagation()}>
              <Popconfirm
                title={`Delete the registration of "${record.name || `#${record.id}`}"?`}
                description="This action cannot be undone."
                onConfirm={() => handleDelete(record.id)}
                okText="Delete"
                cancelText="Cancel"
              >
                <Button size="small" color="error" sx={{ minWidth: 0, p: 0.5 }} aria-label={`Delete registration ${record.id}`}>
                  <DeleteOutlined />
                </Button>
              </Popconfirm>
            </span>
          ),
        }]
      : []),
  ];

  const overviewCards = [
    { title: "Total Registrations", value: overview.total, icon: <GroupsRounded />, color: "#2878C8", onClick: clearFilters },
    { title: "Registered Today", value: overview.today, icon: <TodayRounded />, color: "#29965A", onClick: () => { setPage(1); setFilters({ ...EMPTY_FILTERS, dateFrom: todayInput(), dateTo: todayInput() }); } },
    { title: "Last 7 Days", value: overview.week, icon: <DateRangeRounded />, color: "#7654B8", onClick: () => { setPage(1); setFilters({ ...EMPTY_FILTERS, dateFrom: daysAgoInput(6), dateTo: todayInput() }); } },
    { title: "Seminars Covered", value: overview.seminars, icon: <EventNoteRounded />, color: "#17A2B8" },
    { title: "Matching Filters", value: filteredRows.length, icon: <FilterAltRounded />, color: "#D49A16" },
  ];

  const exportFilteredRows = () => {
    const headers = ["Name", "Phone", "Email", "Seminar", "Registered on", "Status", "Remark"];
    const data = filteredRows.map((item) => [
      item.name, item.phoneNumber, item.email, item.seminarTitle,
      item.enquiryDate ? formatDate(item.enquiryDate) : "", item.status, item.remark,
    ]);
    downloadCsv([headers, ...data], "seminar-registrations.csv");
  };

  return (
    <Box sx={{ width: "100%", minWidth: 0, pb: 1 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 1, py: 0 }} onClose={() => setError("")}
          action={<Button color="inherit" size="small" onClick={loadRegistrations}>Retry</Button>}>
          {error}
        </Alert>
      )}
      {warning && (
        <Alert severity="warning" sx={{ mb: 1, py: 0 }} onClose={() => setWarning("")}
          action={<Button color="inherit" size="small" onClick={loadSeminars}>Retry</Button>}>
          {warning}
        </Alert>
      )}

      <Box sx={{ ...overviewGridSx, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))", lg: "repeat(5, minmax(0, 1fr))" } }}>
        {overviewCards.map((card) => <OverviewCard key={card.title} loading={loading} {...card} />)}
      </Box>

      <Stack direction="row" alignItems="center" flexWrap="wrap" useFlexGap spacing={1} sx={{ mb: 1 }}>
        <Box sx={{ flex: "1 1 220px", minWidth: 0 }}>
          <Input.Search
            placeholder="Search name, phone, email or seminar"
            allowClear
            value={filters.keyword}
            onChange={(event) => changeFilter("keyword", event.target.value)}
            style={{ width: "100%" }}
          />
        </Box>
        <Button
          size="small" startIcon={<FilterListRounded />}
          onClick={() => setFiltersOpen((open) => !open)}
          sx={{ display: { xs: "inline-flex", md: "none" }, textTransform: "none", whiteSpace: "nowrap" }}
        >
          Filters
        </Button>
        <Button
          size="small" startIcon={<FilterAltOffRounded />} onClick={clearFilters}
          disabled={activeFilterCount === 0}
          sx={{ textTransform: "none", whiteSpace: "nowrap" }}
        >
          {activeFilterCount > 0 ? `Clear (${activeFilterCount})` : "Clear"}
        </Button>
        {canAdd && (
          <Button
            size="small" variant="contained" startIcon={<PlusOutlined />}
            onClick={() => setAddOpen(true)}
            disabled={loading || Boolean(error)}
            sx={{ textTransform: "none", whiteSpace: "nowrap", boxShadow: "none" }}
          >
            Add Registration
          </Button>
        )}
        {canEdit && (
          <Button
            size="small" variant="outlined" startIcon={<FileDownloadOutlined />}
            onClick={exportFilteredRows} disabled={loading || filteredRows.length === 0}
            sx={{ textTransform: "none", whiteSpace: "nowrap" }}
          >
            Export CSV
          </Button>
        )}
      </Stack>

      <Box sx={filterPanelSx(filtersOpen)}>
        <TextField
          select size="small" label="Seminar" value={filters.seminarId}
          onChange={(event) => changeFilter("seminarId", event.target.value)}
        >
          <MenuItem value="">All</MenuItem>
          {seminars.map((item) => (
            <MenuItem key={item.id} value={String(item.id)}>
              {item.seminarTitle} ({formatDate(item.seminarDate)})
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select size="small" label="Status" value={filters.status}
          onChange={(event) => changeFilter("status", event.target.value)}
        >
          <MenuItem value="">All</MenuItem>
          {statusOptions.map((status) => <MenuItem key={status} value={status}>{status}</MenuItem>)}
        </TextField>
        <TextField
          type="date" size="small" label="Registered from" value={filters.dateFrom}
          onChange={(event) => changeFilter("dateFrom", event.target.value)}
          InputLabelProps={{ shrink: true }} inputProps={{ max: filters.dateTo || undefined }}
        />
        <TextField
          type="date" size="small" label="Registered to" value={filters.dateTo}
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
              setSelected(record);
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
            emptyText: error ? "Registrations could not be loaded." : activeFilterCount > 0
              ? "No registrations match these filters." : "No seminar registrations yet.",
          }}
        />
      </Box>

      <RegistrationDetailDialog
        open={detailOpen}
        registration={selected}
        canEdit={canEdit}
        statusOptions={statusOptions}
        onClose={() => setDetailOpen(false)}
        onUpdated={loadRegistrations}
      />
      <RegistrationAddDialog
        open={addOpen}
        seminars={seminars}
        registrations={registrations}
        onClose={() => setAddOpen(false)}
        onCreated={loadRegistrations}
      />
    </Box>
  );
}
