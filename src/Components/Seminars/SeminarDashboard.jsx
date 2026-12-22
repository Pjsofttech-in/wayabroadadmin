import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Box, Button, Chip, Paper, Skeleton, Stack, Typography } from "@mui/material";
import {
  CheckCircleOutlineRounded, EventAvailableRounded, EventNoteRounded, GroupsRounded,
  CurrencyRupeeRounded, MoneyOffRounded, PaymentsRounded,
} from "@mui/icons-material";
import { getJobSettings } from "../Jobs/JobService";
import { getSeminarRegistrations, getSeminars } from "./SeminarService";
import { OverviewCard } from "./SeminarUi";
import { overviewGridWideSx } from "./seminarStyles";
import {
  asArray, compareSeminars, errorMessage, formatAmount, formatCount, formatDate, formatRevenue, formatTime,
  getTotalRegistrations, getTotalRevenue, isPaid, isUpcoming, resolveLocation, sumKnown,
} from "./seminarUtils";

const SEMINARS_BASE = "/wayabroadadmin/admin/seminars";

function Panel({ title, actionLabel, onAction, children }) {
  return (
    <Paper elevation={0} sx={{ border: "1px solid #e2e8f0", borderRadius: 2, p: 1.25, minWidth: 0 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 0.75 }}>
        <Typography variant="subtitle2" fontWeight={750}>{title}</Typography>
        {actionLabel && (
          <Button size="small" onClick={onAction} sx={{ textTransform: "none", minWidth: 0 }}>{actionLabel}</Button>
        )}
      </Stack>
      {children}
    </Paper>
  );
}

const EmptyText = ({ children }) => (
  <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>{children}</Typography>
);

export default function SeminarDashboard() {
  const navigate = useNavigate();
  const [seminars, setSeminars] = useState([]);
  const [registrations, setRegistrations] = useState(null); // null = not available
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setWarning("");
    const [seminarResult, registrationResult, locationResult] = await Promise.allSettled([
      getSeminars(),
      getSeminarRegistrations(),
      getJobSettings("location"),
    ]);
    if (seminarResult.status === "fulfilled") {
      setSeminars(asArray(seminarResult.value));
    } else {
      console.error("Failed to load seminars:", seminarResult.reason);
      setSeminars([]);
      setError(errorMessage(seminarResult.reason, "Failed to load seminars."));
    }
    if (registrationResult.status === "fulfilled") {
      setRegistrations(asArray(registrationResult.value));
    } else {
      console.error("Failed to load registrations:", registrationResult.reason);
      setRegistrations(null);
      setWarning(errorMessage(registrationResult.reason, "Registration figures could not be loaded."));
    }
    setLocations(locationResult.status === "fulfilled" ? asArray(locationResult.value) : []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const rows = useMemo(
    () => seminars
      .map((item) => ({ ...item, ...resolveLocation(item.locationId, locations) }))
      .sort(compareSeminars),
    [seminars, locations]
  );

  const registrationCounts = useMemo(() => {
    const counts = new Map();
    (registrations || []).forEach((item) => {
      if (item.seminarId != null) counts.set(item.seminarId, (counts.get(item.seminarId) || 0) + 1);
    });
    return counts;
  }, [registrations]);

  const stats = useMemo(() => {
    const now = new Date();
    return {
      total: rows.length,
      active: rows.filter((item) => item.active !== false).length,
      upcoming: rows.filter((item) => isUpcoming(item, now)).length,
      free: rows.filter((item) => !isPaid(item)).length,
      paid: rows.filter(isPaid).length,
      // Per-seminar figures come from the backend (SUCCESS seminar orders); these are their sums.
      paidRegistrations: sumKnown(rows, getTotalRegistrations),
      revenue: sumKnown(rows, getTotalRevenue),
    };
  }, [rows]);

  const topRevenue = useMemo(
    () => rows
      .map((item) => ({ ...item, revenueValue: getTotalRevenue(item), paidCount: getTotalRegistrations(item) }))
      .filter((item) => item.revenueValue !== null && item.revenueValue > 0)
      .sort((a, b) => b.revenueValue - a.revenueValue)
      .slice(0, 6),
    [rows]
  );
  const maxRevenue = topRevenue[0]?.revenueValue || 1;

  const upcomingSeminars = useMemo(() => {
    const now = new Date();
    return rows.filter((item) => item.active !== false && isUpcoming(item, now)).slice(0, 6);
  }, [rows]);

  const topSeminars = useMemo(
    () => rows
      .map((item) => ({ ...item, count: registrationCounts.get(item.id) || 0 }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    [rows, registrationCounts]
  );
  const maxCount = topSeminars[0]?.count || 1;

  const recentRegistrations = useMemo(
    () => (registrations || []).slice().sort((a, b) => Number(b.id ?? 0) - Number(a.id ?? 0)).slice(0, 6),
    [registrations]
  );

  const goList = () => navigate(`${SEMINARS_BASE}/list`);
  const goRegistrations = () => navigate(`${SEMINARS_BASE}/registrations`);

  const cards = [
    { title: "Total Seminars", value: stats.total, icon: <EventNoteRounded />, color: "#2878C8", onClick: goList },
    { title: "Active", value: stats.active, icon: <CheckCircleOutlineRounded />, color: "#29965A", onClick: goList },
    { title: "Upcoming", value: stats.upcoming, icon: <EventAvailableRounded />, color: "#7654B8", onClick: goList },
    { title: "Free Seminars", value: stats.free, icon: <MoneyOffRounded />, color: "#17A2B8", onClick: goList },
    { title: "Paid Seminars", value: stats.paid, icon: <PaymentsRounded />, color: "#D49A16", onClick: goList },
    { title: "Registrations", value: registrations ? registrations.length : null, icon: <GroupsRounded />, color: "#E0674F", onClick: goRegistrations },
    { title: "Paid Registrations", value: stats.paidRegistrations, icon: <GroupsRounded />, color: "#478d79", onClick: goList },
    { title: "Total Revenue", value: stats.revenue, prefix: "₹", icon: <CurrencyRupeeRounded />, color: "#29965A", onClick: goList },
  ];

  return (
    <Box sx={{ width: "100%", minWidth: 0, pb: 1 }}>
      {error && <Alert severity="error" sx={{ mb: 1, py: 0 }} onClose={() => setError("")}>{error}</Alert>}
      {warning && <Alert severity="warning" sx={{ mb: 1, py: 0 }} onClose={() => setWarning("")}>{warning}</Alert>}

      <Box sx={overviewGridWideSx}>
        {cards.map((card) => <OverviewCard key={card.title} loading={loading} {...card} />)}
      </Box>

      <Box
        sx={{
          display: "grid",
          gap: 1.25,
          gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" },
          alignItems: "start",
        }}
      >
        <Panel title="Upcoming seminars" actionLabel="View all" onAction={goList}>
          {loading ? (
            <Skeleton variant="rounded" height={90} />
          ) : upcomingSeminars.length === 0 ? (
            <EmptyText>No upcoming active seminars.</EmptyText>
          ) : (
            <Stack divider={<Box sx={{ borderTop: "1px solid #eef2f7" }} />}>
              {upcomingSeminars.map((item) => (
                <Stack
                  key={item.id} direction="row" spacing={1} alignItems="center" onClick={goList}
                  sx={{ py: 0.75, cursor: "pointer", minWidth: 0 }}
                >
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" fontWeight={600} noWrap>{item.seminarTitle}</Typography>
                    <Typography variant="caption" color="text.secondary" noWrap component="div">
                      {formatDate(item.seminarDate)}, {formatTime(item.seminarTime)}
                      {item.locationName ? ` · ${item.locationName}` : ""}
                    </Typography>
                  </Box>
                  <Chip size="small" variant="outlined" color={isPaid(item) ? "warning" : "info"} label={formatAmount(item)} />
                  {registrations && (
                    <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
                      {registrationCounts.get(item.id) || 0} reg.
                    </Typography>
                  )}
                </Stack>
              ))}
            </Stack>
          )}
        </Panel>

        <Panel title="Registrations by seminar" actionLabel="View all" onAction={goRegistrations}>
          {loading ? (
            <Skeleton variant="rounded" height={90} />
          ) : !registrations ? (
            <EmptyText>Registration figures are not available.</EmptyText>
          ) : topSeminars.length === 0 ? (
            <EmptyText>No registrations yet.</EmptyText>
          ) : (
            <Stack spacing={0.9}>
              {topSeminars.map((item) => (
                <Box key={item.id} sx={{ minWidth: 0 }}>
                  <Stack direction="row" justifyContent="space-between" spacing={1}>
                    <Typography variant="body2" noWrap sx={{ minWidth: 0 }}>{item.seminarTitle}</Typography>
                    <Typography variant="body2" fontWeight={700}>{item.count}</Typography>
                  </Stack>
                  <Box sx={{ height: 6, borderRadius: 3, bgcolor: "#eef2f7", mt: 0.25 }}>
                    <Box sx={{ height: "100%", width: `${Math.max(4, (item.count / maxCount) * 100)}%`, borderRadius: 3, bgcolor: "#2980B9" }} />
                  </Box>
                </Box>
              ))}
            </Stack>
          )}
        </Panel>

        <Panel title="Revenue by seminar" actionLabel="View all" onAction={goList}>
          {loading ? (
            <Skeleton variant="rounded" height={90} />
          ) : topRevenue.length === 0 ? (
            <EmptyText>No paid registrations yet.</EmptyText>
          ) : (
            <Stack spacing={0.9}>
              {topRevenue.map((item) => (
                <Box key={item.id} sx={{ minWidth: 0 }}>
                  <Stack direction="row" justifyContent="space-between" spacing={1}>
                    <Typography variant="body2" noWrap sx={{ minWidth: 0 }}>{item.seminarTitle}</Typography>
                    <Typography variant="body2" fontWeight={700} sx={{ whiteSpace: "nowrap" }}>
                      {formatRevenue(item.revenueValue)}
                      <Typography component="span" variant="caption" color="text.secondary">
                        {` · ${formatCount(item.paidCount)} paid`}
                      </Typography>
                    </Typography>
                  </Stack>
                  <Box sx={{ height: 6, borderRadius: 3, bgcolor: "#eef2f7", mt: 0.25 }}>
                    <Box sx={{ height: "100%", width: `${Math.max(4, (item.revenueValue / maxRevenue) * 100)}%`, borderRadius: 3, bgcolor: "#29965A" }} />
                  </Box>
                </Box>
              ))}
            </Stack>
          )}
        </Panel>

        <Panel title="Recent registrations" actionLabel="View all" onAction={goRegistrations}>
          {loading ? (
            <Skeleton variant="rounded" height={90} />
          ) : !registrations ? (
            <EmptyText>Registration figures are not available.</EmptyText>
          ) : recentRegistrations.length === 0 ? (
            <EmptyText>No registrations yet.</EmptyText>
          ) : (
            <Stack divider={<Box sx={{ borderTop: "1px solid #eef2f7" }} />}>
              {recentRegistrations.map((item) => (
                <Stack key={item.id} direction="row" spacing={1} alignItems="center" onClick={goRegistrations} sx={{ py: 0.75, cursor: "pointer", minWidth: 0 }}>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" fontWeight={600} noWrap>{item.name || "-"}</Typography>
                    <Typography variant="caption" color="text.secondary" noWrap component="div">
                      {item.seminarTitle || "-"}
                    </Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
                    {item.enquiryDate ? formatDate(item.enquiryDate) : ""}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          )}
        </Panel>
      </Box>
    </Box>
  );
}
