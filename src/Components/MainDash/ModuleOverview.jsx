import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  LinearProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { ResponsiveBar } from "@nivo/bar";
import { ResponsivePie } from "@nivo/pie";
import { useNavigate } from "react-router-dom";
import {
  APPLICATION_STATUS,
  applicationStatusMeta,
  branchComparison,
  canSee,
  inquiryStatusMeta,
  loadApplicationList,
  loadBlogs,
  loadBranches,
  loadCourseFinderTotals,
  loadCourseList,
  loadEnquiryList,
  loadJobs,
  loadMarketing,
  loadPartners,
  loadPlans,
  loadRegister,
  loadScholarships,
  summarizeApplications,
  summarizeBranches,
  summarizeCourses,
  summarizeInquiries,
} from "./dashboardOverviewService";

const BASE = "/wayabroadadmin/admin";
const PALETTE = ["#4779ad", "#2f8062", "#d6a600", "#8565a7", "#bd6262", "#478d79", "#b77b38", "#a65c77"];
const chartTheme = {
  fontSize: 11,
  axis: { ticks: { text: { fontSize: 11 } }, legend: { text: { fontSize: 12 } } },
  grid: { line: { stroke: "#eee" } },
};

const errorText = (e) =>
  e?.response?.data?.message || e?.message || "Could not load this section.";

/* ---------------- small building blocks ---------------- */

// One loader per section. Each section loads independently, so one failing API
// never blanks the rest of the dashboard. `reload` re-runs a single section.
function useSection(enabled, loader, deps) {
  const [state, setState] = useState({ loading: enabled, error: "", data: null });
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    setState((prev) => ({ ...prev, loading: true, error: "" }));
    Promise.resolve()
      .then(loader)
      .then((data) => active && setState({ loading: false, error: "", data }))
      .catch((e) => active && setState({ loading: false, error: errorText(e), data: null }));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, reloadKey, ...deps]);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  return { ...state, reload };
}

const titleCase = (k) => String(k).replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

const fmt = (value) => (value === null || value === undefined ? "—" : Number(value).toLocaleString("en-IN"));

function Tile({ label, value, color = "#4779ad", hint }) {
  return (
    <Box
      title={hint}
      sx={{
        p: 1.5,
        borderRadius: 2,
        border: `1px solid ${color}33`,
        background: `${color}0f`,
        minWidth: 0,
        height: "100%",
        boxSizing: "border-box",
      }}
    >
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4 }}>
        {label}
      </Typography>
      <Typography variant="h5" sx={{ fontWeight: 700, color, lineHeight: 1.2 }}>
        {fmt(value)}
      </Typography>
    </Box>
  );
}

function Section({ title, to, section, empty, children, note, action }) {
  const navigate = useNavigate();
  return (
    <Paper elevation={2} sx={{ p: 2, borderRadius: 2, height: "100%", minWidth: 0, overflow: "hidden" }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.5, gap: 1 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: "1.05rem" }}>
          {title}
        </Typography>
        {to && (
          <Button size="small" onClick={() => navigate(to)}>
            View
          </Button>
        )}
      </Box>
      {section?.loading ? (
        <LinearProgress />
      ) : section?.error ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={section.reload}>
              Retry
            </Button>
          }
        >
          {section.error}
        </Alert>
      ) : empty ? (
        <Typography color="text.secondary" variant="body2">
          {typeof empty === "string" ? empty : "No data available."}
        </Typography>
      ) : (
        <>
          {children}
          {action}
        </>
      )}
      {note && !section?.loading && !section?.error && (
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1.5, display: "block" }}>
          {note}
        </Typography>
      )}
    </Paper>
  );
}

function Tiles({ items }) {
  return (
    <Grid container spacing={1.5}>
      {items.map((t) => (
        <Grid item xs={6} sm={4} md={3} key={t.label}>
          <Tile {...t} />
        </Grid>
      ))}
    </Grid>
  );
}

function MiniBar({ data, indexBy, keys, colors, height = 240, layout = "vertical" }) {
  if (!data?.length) return null;
  return (
    <Box sx={{ height, minHeight: height, flexShrink: 0, mt: 1.5 }}>
      <ResponsiveBar
        data={data}
        keys={keys}
        indexBy={indexBy}
        layout={layout}
        margin={layout === "horizontal" ? { top: 10, right: 20, bottom: 30, left: 170 } : { top: 10, right: 10, bottom: 60, left: 40 }}
        padding={0.3}
        colors={colors || PALETTE}
        axisBottom={layout === "horizontal" ? { format: (v) => (Number.isInteger(v) ? v : "") } : { tickRotation: -25 }}
        theme={chartTheme}
        borderRadius={3}
        enableLabel={false}
        animate={false}
      />
    </Box>
  );
}

function MiniPie({ data, height = 220 }) {
  if (!data?.length) return null;
  return (
    <Box sx={{ height, minHeight: height, flexShrink: 0, mt: 1.5 }}>
      <ResponsivePie
        data={data}
        margin={{ top: 10, right: 100, bottom: 10, left: 10 }}
        innerRadius={0.55}
        padAngle={1}
        colors={{ datum: "data.color" }}
        enableArcLinkLabels={false}
        arcLabelsSkipAngle={14}
        legends={[{ anchor: "right", direction: "column", translateX: 90, itemWidth: 90, itemHeight: 18, symbolSize: 10 }]}
        theme={chartTheme}
        animate={false}
      />
    </Box>
  );
}

const toBarRows = (counts, labelOf, limit = 8) =>
  Object.entries(counts || {})
    .map(([key, count]) => ({ label: labelOf ? labelOf(key) : key, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);

const toPieRows = (counts, metaOf, limit = 8) =>
  Object.entries(counts || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, value], i) => {
      const meta = metaOf ? metaOf(key) : { label: key };
      return { id: meta.label, label: meta.label, value, color: meta.color || PALETTE[i % PALETTE.length] };
    });

const fmtDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

function RecentTable({ columns, rows }) {
  if (!rows?.length) return null;
  return (
    <TableContainer sx={{ mt: 1.5 }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            {columns.map((c) => (
              <TableCell key={c.label} sx={{ fontWeight: 700 }}>
                {c.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, i) => (
            <TableRow key={row.id ?? row.iid ?? i}>
              {columns.map((c) => (
                <TableCell key={c.label}>{c.render(row)}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

const StatusChip = ({ meta }) => (
  <Chip size="small" label={meta.label} sx={{ bgcolor: `${meta.color}22`, color: meta.color, fontWeight: 600 }} />
);

/* ---------------- main component ---------------- */

export default function ModuleOverview({ role, email, branchCode, branchFilter }) {
  const user = useMemo(() => ({ role, email, branchCode }), [role, email, branchCode]);
  const inquiryUser = role === "superAdmin" ? { role, email } : user;
  const show = (key) => canSee(key, role);
  const byBranch = useCallback(
    (list) => (branchFilter ? list.filter((item) => item?.branchCode === branchFilter) : list),
    [branchFilter]
  );

  // Shared lists. Each endpoint is requested once, whatever number of sections use it.
  const enquiries = useSection(show("inquiry") || show("branch"), () => loadEnquiryList(inquiryUser), [role, email, branchCode]);
  const applications = useSection(show("application") || show("branch"), () => loadApplicationList(user), [role, email, branchCode]);
  const courses = useSection(show("courses") || show("courseFinder"), () => loadCourseList(user), [role, email]);

  const register = useSection(show("register"), () => loadRegister(user), [role, email]);
  const marketing = useSection(show("marketing"), () => loadMarketing(user), [role, email]);
  const branches = useSection(show("branch"), () => loadBranches(), []);
  const partners = useSection(show("partner"), () => loadPartners(), []);
  const blogs = useSection(show("blog"), () => loadBlogs(), []);
  const finder = useSection(show("courseFinder"), () => loadCourseFinderTotals(user), [role, email, branchCode]);
  const jobs = useSection(show("jobs"), () => loadJobs(user), [role, email]);
  const plans = useSection(show("plans"), () => loadPlans(user), [role, email]);
  const scholarships = useSection(show("scholarship"), () => loadScholarships(), []);

  /* derived views (no extra requests) */
  const enquiryList = useMemo(() => byBranch(enquiries.data || []), [enquiries.data, byBranch]);
  const inquirySummary = useMemo(() => summarizeInquiries(enquiryList), [enquiryList]);
  const applicationList = useMemo(() => byBranch(applications.data || []), [applications.data, byBranch]);
  const appSummary = useMemo(() => summarizeApplications(applicationList), [applicationList]);
  const courseSummary = useMemo(() => summarizeCourses(courses.data || []), [courses.data]);
  const branchSummary = useMemo(() => summarizeBranches(branches.data || []), [branches.data]);
  const comparison = useMemo(
    () => branchComparison(branches.data || [], enquiries.data || [], applications.data || []),
    [branches.data, enquiries.data, applications.data]
  );

  const reg = register.data;
  const mk = marketing.data;
  const jb = jobs.data;
  const pl = plans.data;
  const sc = scholarships.data;
  const pt = partners.data;
  const bl = blogs.data;
  const cf = finder.data;
  const partialNote = (n) => (n ? `${n} data source${n > 1 ? "s" : ""} could not be loaded; those values show “—”.` : undefined);

  return (
    <Box sx={{ mt: 4 }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
        Module Overview
      </Typography>
      <Grid container spacing={3}>
        {show("inquiry") && (
          <Grid item xs={12} lg={6}>
            <Section
              title="Inquiry Management – Recent Inquiries"
              to={`${BASE}/abroadinquiry`}
              section={enquiries}
              empty={!inquirySummary.recent.length && "No inquiries yet."}
              note="Counts and status charts are shown at the top of this page."
            >
              <RecentTable
                rows={inquirySummary.recent}
                columns={[
                  { label: "Name", render: (r) => r.name || "—" },
                  { label: "Course", render: (r) => r.courseName || "—" },
                  { label: "Date", render: (r) => fmtDate(r.enquiry_date) },
                  { label: "Status", render: (r) => <StatusChip meta={inquiryStatusMeta(r.status)} /> },
                ]}
              />
            </Section>
          </Grid>
        )}

        {show("application") && (
          <Grid item xs={12} lg={6}>
            <Section
              title="Application Management"
              to={`${BASE}/application/dashboard`}
              section={applications}
              empty={!appSummary.total && "No applications yet."}
            >
              <Tiles
                items={[
                  { label: "Total", value: appSummary.total, color: "#4779ad" },
                  { label: "Applied", value: appSummary.byStatus.applied || 0, color: "#4779ad" },
                  { label: "App Proceed", value: appSummary.byStatus.app_proceed || 0, color: "#8565a7" },
                  { label: "Doc Incomplete", value: appSummary.byStatus.doc_incomplete || 0, color: "#d6a600" },
                  { label: "Adm Completed", value: appSummary.byStatus.adm_completed || 0, color: "#2f8062" },
                  { label: "Visa Accepted", value: appSummary.byStatus.visa_accepted || 0, color: "#2e7d32" },
                  { label: "Visa Rejected", value: appSummary.byStatus.visa_rejected || 0, color: "#c62828" },
                  {
                    label: "Passport Rejected",
                    value: appSummary.byStatus.passport_rejected || 0,
                    color: "#bd6262",
                  },
                ]}
              />
              <MiniBar
                data={Object.keys(APPLICATION_STATUS).map((k) => ({
                  label: APPLICATION_STATUS[k].label,
                  count: appSummary.byStatus[k] || 0,
                  color: APPLICATION_STATUS[k].color,
                }))}
                indexBy="label"
                keys={["count"]}
                colors={(bar) => bar.data.color}
                height={230}
              />
              <RecentTable
                rows={appSummary.recent}
                columns={[
                  { label: "Student", render: (r) => r.fullName || "—" },
                  { label: "Date", render: (r) => fmtDate(r.createdDateTime || r.enquiryDate) },
                  { label: "Status", render: (r) => <StatusChip meta={applicationStatusMeta(r.status)} /> },
                ]}
              />
            </Section>
          </Grid>
        )}

        {show("register") && (
          <Grid item xs={12} md={6}>
            <Section
              title="Register Management"
              to={`${BASE}/registration`}
              section={register}
              empty={reg && !reg.total && "No registrations yet."}
              note="Registrations have no status or date field, so pending counts and trends are not available; “recent” means latest records."
            >
              {reg && (
                <>
                  <Tiles items={[{ label: "Total registered", value: reg.total, color: "#2f8062" }]} />
                  <MiniBar data={toBarRows(reg.byCourse)} indexBy="label" keys={["count"]} layout="horizontal" height={230} />
                  <RecentTable
                    rows={reg.recent}
                    columns={[
                      { label: "Name", render: (r) => r.name || "—" },
                      { label: "Course", render: (r) => r.courseName || "—" },
                      { label: "Location", render: (r) => r.location || "—" },
                    ]}
                  />
                </>
              )}
            </Section>
          </Grid>
        )}

        {show("marketing") && (
          <Grid item xs={12} md={6}>
            <Section
              title="Marketing"
              to={`${BASE}/Marketing`}
              section={marketing}
              note={
                [
                  "Campaign-level data does not exist in the backend yet; this shows leads captured through the Marketing module.",
                  partialNote(mk?.failed),
                ]
                  .filter(Boolean)
                  .join(" ")
              }
            >
              {mk && (
                <>
                  <Tiles
                    items={[
                      { label: "Contact Us leads", value: mk.contactUs, color: "#4779ad" },
                      { label: "Exam Preparation", value: mk.examPreparation, color: "#8565a7" },
                      { label: "Web inquiries", value: mk.webInquiries, color: "#2f8062" },
                    ]}
                  />
                  <MiniPie data={toPieRows(mk.webByStatus, (k) => ({ label: k }))} height={200} />
                </>
              )}
            </Section>
          </Grid>
        )}

        {show("income") && (
          <Grid item xs={12} md={6}>
            <Section title="Income & Expense" to={`${BASE}/incomeexpense`}>
              <Alert severity="info">
                Not available yet. The Income &amp; Expense module currently stores its entries only in the browser (no
                backend API), so shared totals and trends cannot be shown here accurately.
              </Alert>
            </Section>
          </Grid>
        )}

        {show("branch") && (
          <Grid item xs={12} md={6}>
            <Section
              title="Branch Management"
              to={`${BASE}/CreateBranch`}
              section={branches}
              note="Branch-wise figures are derived from the inquiry and application lists. Branch performance is not filtered by the branch selector above."
            >
              <Tiles
                items={[
                  { label: "Total branches", value: branchSummary.total, color: "#4779ad" },
                  { label: "Active", value: branchSummary.active, color: "#2f8062" },
                  { label: "Non-active", value: branchSummary.inactive, color: "#bd6262" },
                ]}
              />
              {enquiries.error || applications.error ? (
                <Alert severity="warning" sx={{ mt: 1.5 }}>
                  Branch comparison needs the inquiry and application lists, which could not be loaded.
                </Alert>
              ) : (
                <MiniBar
                  data={comparison.slice(0, 8)}
                  indexBy="branch"
                  keys={["Inquiries", "Applications"]}
                  colors={["#4779ad", "#2f8062"]}
                  height={250}
                />
              )}
            </Section>
          </Grid>
        )}

        {show("partner") && (
          <Grid item xs={12} md={6}>
            <Section
              title="Partner Details"
              to={`${BASE}/partner`}
              section={partners}
              empty={pt && !pt.total && "No partners yet."}
              note="Partners have no active/inactive flag; “Onboard” is used as the active status."
            >
              {pt && (
                <>
                  <Tiles
                    items={[
                      { label: "Total partners", value: pt.total, color: "#4779ad" },
                      { label: "Onboard", value: pt.byStatus.onboard || 0, color: "#9c27b0" },
                    ]}
                  />
                  <MiniPie data={toPieRows(pt.byStatus, (k) => ({ label: titleCase(k) }))} height={200} />
                </>
              )}
            </Section>
          </Grid>
        )}

        {show("blog") && (
          <Grid item xs={12} md={6}>
            <Section
              title="Blog Management"
              to={`${BASE}/blog`}
              section={blogs}
              empty={bl && !bl.total && "No blogs yet."}
              note="Blogs have no published/draft status or date in the backend; “recent” means latest records."
            >
              {bl && (
                <>
                  <Tiles items={[{ label: "Total blogs", value: bl.total, color: "#4779ad" }]} />
                  <MiniPie data={toPieRows(bl.byCategory, (k) => ({ label: k }))} height={200} />
                  <RecentTable
                    rows={bl.recent}
                    columns={[
                      { label: "Title", render: (r) => r.title || "—" },
                      { label: "Category", render: (r) => r.category || "—" },
                    ]}
                  />
                </>
              )}
            </Section>
          </Grid>
        )}

        {show("courses") && (
          <Grid item xs={12} md={6}>
            <Section
              title="Courses"
              to={`${BASE}/courses/course`}
              section={courses}
              empty={!courseSummary.total && "No courses yet."}
              note="Courses have no active/inactive flag, so all courses are treated as available."
            >
              <Tiles items={[{ label: "Total courses", value: courseSummary.total, color: "#4779ad" }]} />
              <MiniBar data={toBarRows(courseSummary.byStream)} indexBy="label" keys={["count"]} layout="horizontal" height={230} />
              <RecentTable
                rows={courseSummary.recent}
                columns={[
                  { label: "Course", render: (r) => r.courseName || "—" },
                  { label: "Stream", render: (r) => r.streamName || "—" },
                  { label: "Added", render: (r) => fmtDate(r.date) },
                ]}
              />
            </Section>
          </Grid>
        )}

        {show("courseFinder") && (
          <Grid item xs={12} md={6}>
            <Section
              title="Course Finder"
              to={`${BASE}/CourceFinder`}
              section={finder}
              note={partialNote(cf?.failed)}
            >
              {cf && (
                <Tiles
                  items={[
                    { label: "Countries", value: cf.countries, color: "#4779ad" },
                    { label: "Universities", value: cf.universities, color: "#8565a7" },
                    { label: "Colleges", value: cf.colleges, color: "#2f8062" },
                    { label: "Courses", value: courses.error ? null : courseSummary.total, color: "#d6a600" },
                  ]}
                />
              )}
            </Section>
          </Grid>
        )}

        {show("jobs") && (
          <Grid item xs={12} md={6}>
            <Section
              title="Job Management"
              to={`${BASE}/jobs/dashboard`}
              section={jobs}
              note={partialNote(jb?.failed)}
            >
              {jb && (
                <>
                  <Tiles
                    items={[
                      { label: "Total jobs", value: jb.totalJobs, color: "#4779ad" },
                      { label: "Active", value: jb.activeJobs, color: "#2f8062" },
                      { label: "Inactive", value: jb.inactiveJobs, color: "#bd6262" },
                      { label: "Applications", value: jb.totalApplications, color: "#8565a7" },
                      { label: "Pending", value: jb.byStatus ? jb.byStatus.PENDING || 0 : null, color: "#d6a600" },
                      { label: "Shortlisted", value: jb.byStatus ? jb.byStatus.SHORTLISTED || 0 : null, color: "#478d79" },
                      { label: "Selected", value: jb.byStatus ? jb.byStatus.SELECTED || 0 : null, color: "#2e7d32" },
                    ]}
                  />
                  <MiniPie
                    data={toPieRows(jb.byStatus, (k) => ({ label: titleCase(k) }))}
                    height={210}
                  />
                </>
              )}
            </Section>
          </Grid>
        )}

        {show("plans") && (
          <Grid item xs={12} md={6}>
            <Section
              title="Plan Management"
              to={`${BASE}/plan-management`}
              section={plans}
              note={[
                "Plans have no active flag in the backend, so only the total number of plans is shown.",
                partialNote(pl?.failed),
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {pl && (
                <>
                  <Tiles
                    items={[
                      { label: "Total plans", value: pl.totalPlans, color: "#4779ad" },
                      { label: "Subscriptions", value: pl.totalSubscriptions, color: "#8565a7" },
                      { label: "Active", value: pl.activeSubscriptions, color: "#2f8062" },
                      { label: "Expired", value: pl.expiredSubscriptions, color: "#bd6262" },
                    ]}
                  />
                  <RecentTable
                    rows={pl.recent}
                    columns={[
                      { label: "Plan", render: (r) => r.planName || "—" },
                      { label: "Start", render: (r) => fmtDate(r.subscriptStartDate) },
                      { label: "End", render: (r) => fmtDate(r.subscriptEndDate) },
                      { label: "Status", render: (r) => r.status || "—" },
                    ]}
                  />
                </>
              )}
            </Section>
          </Grid>
        )}

        {show("scholarship") && (
          <Grid item xs={12} md={6}>
            <Section
              title="Scholarship Management"
              to={`${BASE}/scholarship`}
              section={scholarships}
              empty={sc && !sc.total && "No scholarships yet."}
              note="Active / expired is calculated from each scholarship's deadline."
            >
              {sc && (
                <>
                  <Tiles
                    items={[
                      { label: "Total", value: sc.total, color: "#4779ad" },
                      { label: "Active", value: sc.active, color: "#2f8062" },
                      { label: "Expired", value: sc.expired, color: "#bd6262" },
                      { label: "No deadline", value: sc.noDeadline, color: "#9e9e9e" },
                    ]}
                  />
                  <RecentTable
                    rows={sc.recent}
                    columns={[
                      { label: "Scholarship", render: (r) => r.sname || "—" },
                      { label: "Type", render: (r) => r.scholarshipType || "—" },
                      { label: "Deadline", render: (r) => fmtDate(r.deadline) },
                    ]}
                  />
                </>
              )}
            </Section>
          </Grid>
        )}
      </Grid>
    </Box>
  );
}
