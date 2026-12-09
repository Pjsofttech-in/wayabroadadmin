import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  Container,
  Paper,
  Grid,
  Card,
  CardContent,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  LinearProgress,
  useTheme,
  alpha,
  styled,
} from '@mui/material';
import {
  Today as TodayIcon,
  CalendarViewWeek as WeekIcon,
  CalendarMonth as MonthIcon,
  CalendarToday as YearIcon,
  BarChart as StatsIcon
} from '@mui/icons-material';
import { ResponsiveBar } from '@nivo/bar';
import { ResponsivePie } from '@nivo/pie';
import ModuleOverview from './ModuleOverview';
import {
  getSessionUser,
  inquiryStatusMeta,
  loadBranches,
  loadEnquiryList,
  loadInquiryCounts,
  loadInquiryStatusCounts,
  periodCountsFromList,
  statusCountsFromList,
} from './dashboardOverviewService';

// ✅ Nivo chart theme
const chartTheme = {
  fontSize: 12,
  textColor: '#333',
  background: 'transparent',
  axis: {
    domain: {
      line: {
        stroke: 'transparent',
      },
    },
    ticks: {
      text: {
        fontSize: 11,
      },
      line: {
        stroke: 'transparent',
      },
    },
    legend: {
      text: {
        fontSize: 12,
      },
    },
  },
  grid: {
    line: {
      stroke: 'transparent',
    },
  },
  legends: {
    text: {
      fontSize: 11,
    },
  },
};

// Icons mapping for status cards
const statusIcons = {
  'Today': <TodayIcon fontSize="large" />,
  'Last 7 Days': <WeekIcon fontSize="large" />,
  'Last 30 Days': <MonthIcon fontSize="large" />,
  'Last 365 Days': <YearIcon fontSize="large" />,
  'Total': <StatsIcon fontSize="large" />
};

// Styled card with modern design
const StatusCard = styled(Card)(({ theme, color = 'primary' }) => ({
  height: '100%',
  borderRadius: 12,
  background: `linear-gradient(145deg, ${alpha(theme.palette[color].main, 0.1)} 0%, ${alpha(theme.palette[color].main, 0.05)} 100%)`,
  backdropFilter: 'blur(10px)',
  border: `1px solid ${alpha(theme.palette[color].main, 0.2)}`,
  transition: 'all 0.3s ease-in-out',
  overflow: 'visible',
  position: 'relative',
  '&:hover': {
    transform: 'translateY(-5px)',
    boxShadow: `0 10px 20px ${alpha(theme.palette[color].main, 0.2)}`,
    '&::after': {
      transform: 'scaleX(1)',
      opacity: 1,
    },
  },
  '&::after': {
    content: '""',
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: '100%',
    height: 4,
    backgroundColor: theme.palette[color].main,
    transform: 'scaleX(0)',
    transformOrigin: 'left',
    transition: 'transform 0.3s ease-in-out, opacity 0.3s ease-in-out',
    opacity: 0,
    borderRadius: '0 0 12px 12px',
  },
}));

// Status card content component
const StatusCardContent = ({ title, value, color = 'primary' }) => (
  <StatusCard color={color}>
    <CardContent sx={{ p: 3, height: '100%' }}>
      <Box display="flex" alignItems="center" mb={2}>
        <Box
          sx={{
            p: 1.5,
            mr: 2,
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: (theme) => alpha(theme.palette[color].main, 0.1),
            color: (theme) => theme.palette[color].main,
          }}
        >
          {statusIcons[title] || <StatsIcon fontSize="large" />}
        </Box>
        <Box>
          <Typography 
            variant="subtitle2" 
            color="text.secondary"
            sx={{ 
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              fontSize: '0.7rem'
            }}
          >
            {title}
          </Typography>
          <Typography 
            variant="h4" 
            color={color}
            sx={{ 
              fontWeight: 700,
              lineHeight: 1.2,
              mt: 0.5
            }}
          >
            {value}
          </Typography>
        </Box>
      </Box>
    </CardContent>
  </StatusCard>
);

// ✅ Chart section wrapper
const ChartContainer = ({ title, children, height = 400 }) => (
  <div style={{ padding: '16px', height: `${height + 48}px`, width: '100%' }}>
    <Typography variant="h6" fontWeight="bold" gutterBottom align="center">
      {title}
    </Typography>
    {children || (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: `${height}px`,
          border: '1px dashed #ccc',
          borderRadius: '4px',
        }}
      >
        <Typography color="textSecondary">No data available</Typography>
      </Box>
    )}
  </div>
);

// ✅ Main Dashboard Component
export default function MainDashboard() {
  const theme = useTheme();
  // Role, email and branch come from the signed-in session (same keys the rest of the app uses).
  const { role, email, branchCode: userBranchCode } = useMemo(getSessionUser, []);
  const isSuperAdmin = role === 'superAdmin';
  const [selectedBranch, setSelectedBranch] = useState(''); // '' = all branches (super admin only)
  const [branches, setBranches] = useState([]);

  // Super admin can narrow the dashboard to one branch. The branch list request is shared with
  // the Branch Management overview section, so it is only sent once.
  useEffect(() => {
    if (!isSuperAdmin) return undefined;
    let active = true;
    loadBranches()
      .then((data) => active && setBranches(data))
      .catch((error) => console.error('Error fetching branches:', error));
    return () => { active = false; };
  }, [isSuperAdmin]);

  // Branch users only ever see their own branch; staff are scoped by the enquiry list below.
  const effectiveBranch = isSuperAdmin ? selectedBranch : role === 'branch' ? userBranchCode : '';

  const [inquiryStats, setInquiryStats] = useState({
    totalInquiries: 0,
    activeInquiries: 0,
    newThisMonth: 0,
    conversionRate: 0
  });
  const [inquiryByStatus, setInquiryByStatus] = useState([]);
  const [inquiryCounts, setInquiryCounts] = useState({
    today: 0,
    last7Days: 0,
    last30Days: 0,
    last365Days: 0,
    total: 0,
  });
  const [inquiryCountsData, setInquiryCountsData] = useState([]);
  const [statusWiseChartData, setStatusWiseChartData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Stats cards configuration with dynamic values
  const stats = [
    { 
      title: 'Today', 
      value: inquiryCounts.today || 0,
      color: 'primary',
      tooltip: 'Inquiries received today'
    },
    { 
      title: 'Last 7 Days', 
      value: inquiryCounts.last7Days || 0,
      color: 'secondary',
      tooltip: 'Inquiries received in the last 7 days'
    },
    { 
      title: 'Last 30 Days', 
      value: inquiryCounts.last30Days || 0,
      color: 'info',
      tooltip: 'Inquiries received in the last 30 days'
    },
    { 
      title: 'Last 365 Days', 
      value: inquiryCounts.last365Days || 0,
      color: 'success',
      tooltip: 'Inquiries received in the last year'
    },
    { 
      title: 'Total', 
      value: inquiryCounts.total || 0,
      color: 'warning',
      tooltip: 'Total inquiries in the system'
    },
  ];

  // Loads the inquiry figures for the selected scope. Changing the theme must not re-request
  // data, so only the branch/role scope is a dependency.
  useEffect(() => {
    let active = true;

    const loadAllData = async () => {
      try {
        setIsLoading(true);

        let counts;
        let statusWiseData;

        if (role === 'staff') {
          // The backend count endpoints are branch-wide, so staff figures are computed from the
          // role-scoped enquiry list (the same list Inquiry Management shows them).
          const list = await loadEnquiryList({ role, email });
          counts = periodCountsFromList(list);
          statusWiseData = statusCountsFromList(list);
        } else {
          const [statsData, statusResponse] = await Promise.all([
            loadInquiryCounts(effectiveBranch),
            loadInquiryStatusCounts(effectiveBranch).catch(() => ({})),
          ]);
          const sourceData = (statsData && (statsData.countsByPeriod || statsData)) || {};
          counts = {
            today: sourceData.today || 0,
            last7Days: sourceData.last7Days || 0,
            last30Days: sourceData.last30Days || 0,
            last365Days: sourceData.last365Days || 0,
            total: sourceData.total || 0,
          };
          statusWiseData = {};
          if (Array.isArray(statusResponse)) {
            statusResponse.forEach((item) => {
              if (item && item.status) statusWiseData[item.status] = item.count || 0;
            });
          } else if (statusResponse && typeof statusResponse === 'object') {
            statusWiseData = statusResponse;
          }
        }

        if (!active) return;

        setInquiryCounts(counts);

        // Status labels/colours follow the Inquiry module's own mapping.
        const statusBarData = Object.entries(statusWiseData || {}).map(([status, count]) => {
          const meta = inquiryStatusMeta(status);
          return { label: meta.label, value: count, color: meta.color };
        });
        setStatusWiseChartData(statusBarData);

        setInquiryCountsData([
          { period: 'Today', count: counts.today },
          { period: 'Last 7 Days', count: counts.last7Days },
          { period: 'Last 30 Days', count: counts.last30Days },
          { period: 'Last 365 Days', count: counts.last365Days },
          { period: 'Total', count: counts.total },
        ]);
      } catch (error) {
        console.error('Error in dashboard data loading:', error);
        if (!active) return;
        setStatusWiseChartData([]);
        setInquiryCountsData([]);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadAllData();
    return () => { active = false; };
  }, [effectiveBranch, role, email]);

  return (
    <Box sx={{ flexGrow: 1, p: 3 }}>
      <Container maxWidth={false}>
        {/* Header */}
        <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h4" fontWeight="bold">
            Dashboard Overview
          </Typography>
          
          {isSuperAdmin && branches.length > 0 && (
            <FormControl sx={{ minWidth: 200 }} size="small">
              <InputLabel id="branch-select-label">Select Branch</InputLabel>
              <Select
                labelId="branch-select-label"
                id="branch-select"
                value={selectedBranch}
                label="Select Branch"
                onChange={(e) => setSelectedBranch(e.target.value)}
              >
                <MenuItem value="">All Branches</MenuItem>
                {branches.map((branch) => (
                  <MenuItem key={branch.branchCode || branch.id} value={branch.branchCode}>
                    {branch.branchName || branch.branchCode}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
        </Box>

        {isLoading && <LinearProgress sx={{ mb: 2 }} />}

        {/* Stats Cards */}
        <Grid container spacing={2} sx={{ mb: 4 }}>
          {stats.map((stat, index) => (
            <Grid 
              item 
              xs={12} 
              sm={6} 
              md={2.4} // 5 cards * 2.4 = 12 (100% width)
              lg={2.4}
              xl={2.4}
              key={index} 
              title={stat.tooltip}
              sx={{
                minWidth: '180px', // Ensure minimum width for smaller screens
                flexGrow: 1
              }}
            >
              <StatusCardContent 
                title={stat.title}
                value={stat.value}
                color={stat.color}
              />
            </Grid>
          ))}
        </Grid>

        {/* Charts */}
        <Grid container spacing={3}>
          {/* Bar Chart */}
          <Grid item xs={12} md={6}>
            <Paper elevation={3} sx={{ borderRadius: 2 }}>
              <ChartContainer title="Status Distribution">
                {statusWiseChartData.length > 0 ? (
                  <ResponsiveBar
                    data={statusWiseChartData}
                    keys={['value']}
                    indexBy="label"
                    margin={{ top: 50, right: 130, bottom: 50, left: 60 }}
                    padding={0.3}
                    colors={(bar) => bar.data.color}
                    axisBottom={{
                      tickSize: 5,
                      tickPadding: 5,
                      tickRotation: 0,
                      legend: 'Status',
                      legendPosition: 'middle',
                      legendOffset: 32,
                    }}
                    axisLeft={{
                      tickSize: 5,
                      tickPadding: 5,
                      tickRotation: 0,
                      legend: 'Count',
                      legendPosition: 'middle',
                      legendOffset: -40,
                    }}
                    theme={chartTheme}
                    borderRadius={4}
                  />
                ) : null}
              </ChartContainer>
            </Paper>
          </Grid>

          {/* Bar Chart 2 - Time Period Graph */}
          <Grid item xs={12} md={6}>
            <Paper elevation={3} sx={{ borderRadius: 2 }}>
              <ChartContainer title="Inquiries Over Time">
                {inquiryCountsData.length > 0 ? (
                  <ResponsiveBar
                    data={inquiryCountsData}
                    keys={['count']}
                    indexBy="period"
                    margin={{ top: 50, right: 130, bottom: 50, left: 60 }}
                    padding={0.3}
                    colors={theme.palette.primary.main}
                    axisBottom={{
                      tickSize: 5,
                      tickPadding: 5,
                      tickRotation: 0,
                      legend: 'Time Period',
                      legendPosition: 'middle',
                      legendOffset: 32,
                    }}
                    axisLeft={{
                      tickSize: 5,
                      tickPadding: 5,
                      tickRotation: 0,
                      legend: 'Count',
                      legendPosition: 'middle',
                      legendOffset: -40,
                    }}
                    theme={chartTheme}
                    borderRadius={4}
                  />
                ) : null}
              </ChartContainer>
            </Paper>
          </Grid>
        </Grid>

        {/* Overview of the remaining modules (each section loads independently, role-aware) */}
        <ModuleOverview
          role={role}
          email={email}
          branchCode={userBranchCode}
          branchFilter={isSuperAdmin ? selectedBranch : ''}
        />
      </Container>
    </Box>
  );
}
