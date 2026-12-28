// Data layer for the module overview sections of the Main Dashboard.
//
// Rules followed here:
//  * Only endpoints that already exist in the backend and are already used by the
//    corresponding module's own screens are called. Nothing is invented.
//  * Every endpoint is requested at most once per dashboard load. Lists that feed
//    several sections (enquiries, applications, courses) are shared through
//    `cachedGet` (in-flight sharing, ttl 0 = never reused after the request ends).
//  * Role scoping is done by sending the same role/email/branchCode the module's own
//    pages send; the backend remains the source of truth for what a role may read.
import axiosInstance from "../Common/axiosConfig";
import { fetchInquiryStats, fetchStatusWiseCount } from "./dashboardService";
import { cachedGet } from "../ScholarShip/referenceCache";
import {
  getAllEnquiries,
  getEnquiryRecords,
} from "../InquiryManagement/Pages/AbroadInquiryService";
import { getRegistrations } from "../Register/ReistrationServices";
import {
  getAllContactUs,
  getAllExamPreparations,
  getWebInquirySubmissions,
} from "../Marketing/Marketing";
import { getAllBranches } from "../Branch/CreateBranch.js";
import { partnerService } from "../Partner/partnerService";
import { getAllBlogs } from "../Blog/BlogService";
import { getAllCourses } from "../Courses/Continent/CourseService";
import { getAllColleges, getAllCountries, getAllUniversities } from "../../Admin/api/courseApi";
import { searchJobs } from "../Jobs/JobService";
import { getAllPlans } from "../PlanManagement/planService";
import { getAllSubscriptions } from "../PlanManagement/subscriptionService";
import { getAllScholarships } from "../ScholarShip/ScholarShipServices";

/* ------------------------------------------------------------------ */
/* Session + role helpers                                              */
/* ------------------------------------------------------------------ */

export const getSessionUser = () => ({
  role: sessionStorage.getItem("role") || "",
  email: sessionStorage.getItem("email") || "",
  branchCode: String(sessionStorage.getItem("branchCode") || "").trim(),
});

// Same role names the sidebar uses (SidebarNavigation.jsx).
const ALL = ["superAdmin", "branch", "staff"];
export const MODULE_ROLES = {
  inquiry: ALL,
  application: ALL,
  register: ALL,
  marketing: ["superAdmin"],
  income: ALL,
  branch: ["superAdmin"],
  partner: ["superAdmin"],
  blog: ["superAdmin"],
  courses: ["superAdmin"],
  courseFinder: ALL,
  jobs: ["superAdmin", "branch"],
  plans: ["superAdmin"],
  scholarship: ["superAdmin"],
};
export const canSee = (moduleKey, role) => (MODULE_ROLES[moduleKey] || []).includes(role);

/* ------------------------------------------------------------------ */
/* Generic helpers                                                     */
/* ------------------------------------------------------------------ */

const asArray = (value) => (Array.isArray(value) ? value : []);
const norm = (value) => String(value ?? "").trim().toLowerCase();

const toDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};
const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

export const countBy = (list, getKey) => {
  const out = {};
  asArray(list).forEach((item) => {
    const key = getKey(item);
    if (key === undefined || key === null || String(key).trim() === "") return;
    out[key] = (out[key] || 0) + 1;
  });
  return out;
};

// Most recent first, by a date field when present, otherwise by numeric id.
export const latest = (list, getDate, limit = 5) =>
  asArray(list)
    .map((item, index) => ({ item, index, time: toDate(getDate?.(item))?.getTime() ?? null }))
    .sort((a, b) => {
      if (a.time !== null && b.time !== null && a.time !== b.time) return b.time - a.time;
      if (a.time !== null && b.time === null) return -1;
      if (a.time === null && b.time !== null) return 1;
      const ai = Number(a.item?.id ?? a.item?.iid);
      const bi = Number(b.item?.id ?? b.item?.iid);
      if (Number.isFinite(ai) && Number.isFinite(bi) && ai !== bi) return bi - ai;
      return a.index - b.index;
    })
    .slice(0, limit)
    .map((entry) => entry.item);

const shared = (key, fetcher) => cachedGet(key, fetcher, 0);

/* ------------------------------------------------------------------ */
/* Shared raw lists (each endpoint is requested once)                  */
/* ------------------------------------------------------------------ */

// Inquiry lists use the same role/branch scope as the Inquiry List page.
export const loadEnquiryList = ({ role, email, branchCode }) =>
  shared(`dash:enquiries|${role}|${email}|${branchCode || ""}`, async () =>
    getEnquiryRecords(await getAllEnquiries(role, email, branchCode))
  );

// Role-based endpoint choice is the same one ApplicationDashboard uses.
export const loadApplicationList = ({ role, email, branchCode }) =>
  shared(`dash:applications|${role}|${email}|${branchCode}`, async () => {
    let url = "/admissionForms/getAll";
    if (role === "branch" && branchCode) url = `/admissionForms/getAllByBranch/${encodeURIComponent(branchCode)}`;
    else if (role === "staff" && email) url = `/admissionForms/getAllForStaff/${encodeURIComponent(email)}`;
    const response = await axiosInstance.get(url);
    return asArray(response.data);
  });

export const loadCourseList = ({ role, email }) =>
  shared(`dash:courses|${role}|${email}`, async () => asArray(await getAllCourses({ role, email })));

/* ------------------------------------------------------------------ */
/* Inquiry                                                             */
/* ------------------------------------------------------------------ */

// Same two count endpoints as before, but identical in-flight requests are shared so a
// re-mount (React StrictMode in development) cannot send them twice.
export const loadInquiryCounts = (branchCode = "") =>
  shared(`dash:inq-total|${branchCode}`, () => fetchInquiryStats(branchCode));
export const loadInquiryStatusCounts = (branchCode = "") =>
  shared(`dash:inq-status|${branchCode}`, () => fetchStatusWiseCount(branchCode));

// Inquiry status values and labels are the ones the Inquiry module itself uses
// (InquiryFilter.jsx statusOptions).
export const INQUIRY_STATUS = {
  pending: { label: "Interested", color: "#2f8062" },
  approved: { label: "Not Interested", color: "#bd6262" },
  connecting: { label: "Connecting", color: "#b77b38" },
  ringing: { label: "Not Available", color: "#d6a600" },
  callback: { label: "Call Back", color: "#478d79" },
  office_visit: { label: "Visit", color: "#8565a7" },
  processing: { label: "In Process", color: "#4779ad" },
  application: { label: "Application", color: "#a65c77" },
  cni: { label: "CNI", color: "#947a91" },
};
export const inquiryStatusMeta = (status) =>
  INQUIRY_STATUS[norm(status)] || { label: String(status || "Unknown"), color: "#9e9e9e" };

// Period counts computed from an (already role-scoped) enquiry list. Used where the
// backend count endpoints cannot be scoped to the signed-in user (staff).
export const periodCountsFromList = (list) => {
  const today = startOfToday().getTime();
  const day = 24 * 60 * 60 * 1000;
  const counts = { today: 0, last7Days: 0, last30Days: 0, last365Days: 0, total: 0 };
  asArray(list).forEach((enquiry) => {
    counts.total += 1;
    const d = toDate(enquiry?.enquiry_date);
    if (!d) return;
    d.setHours(0, 0, 0, 0);
    const t = d.getTime();
    if (t >= today) counts.today += 1;
    if (t >= today - 7 * day) counts.last7Days += 1;
    if (t >= today - 30 * day) counts.last30Days += 1;
    if (t >= today - 365 * day) counts.last365Days += 1;
  });
  return counts;
};

export const statusCountsFromList = (list) => countBy(list, (e) => norm(e?.status));

export const summarizeInquiries = (list) => ({
  recent: latest(list, (e) => e?.enquiry_date, 5),
});

/* ------------------------------------------------------------------ */
/* Application                                                         */
/* ------------------------------------------------------------------ */

export const APPLICATION_STATUS = {
  applied: { label: "Applied", color: "#4779ad" },
  doc_incomplete: { label: "Doc Incomplete", color: "#d6a600" },
  app_proceed: { label: "App Proceed", color: "#8565a7" },
  adm_completed: { label: "Adm Completed", color: "#2f8062" },
  passport_issued: { label: "Passport Issued", color: "#478d79" },
  passport_rejected: { label: "Passport Rejected", color: "#bd6262" },
  visa_accepted: { label: "Visa Accepted", color: "#2e7d32" },
  visa_rejected: { label: "Visa Rejected", color: "#c62828" },
};
export const applicationStatusMeta = (status) =>
  APPLICATION_STATUS[norm(status)] || { label: String(status || "Unknown"), color: "#9e9e9e" };

export const summarizeApplications = (list) => {
  const byStatus = countBy(list, (a) => norm(a?.status));
  return {
    total: asArray(list).length,
    byStatus,
    recent: latest(list, (a) => a?.createdDateTime || a?.enquiryDate, 5),
  };
};

/* ------------------------------------------------------------------ */
/* Register                                                            */
/* ------------------------------------------------------------------ */

export const loadRegister = async ({ role, email }) => {
  const list = await shared(`dash:registers|${role}|${email}`, async () => asArray(await getRegistrations()));
  return {
    total: list.length,
    byCourse: countBy(list, (r) => r?.courseName),
    byStream: countBy(list, (r) => r?.stream),
    // The register form has no date column, so "recent" means highest record id.
    recent: latest(list, null, 5),
  };
};

/* ------------------------------------------------------------------ */
/* Marketing                                                           */
/* ------------------------------------------------------------------ */

export const loadMarketing = async ({ role, email }) => {
  const [contact, exam, web] = await Promise.allSettled([
    shared(`dash:contactus|${role}|${email}`, async () => asArray(await getAllContactUs(role, email))),
    shared("dash:examprep", async () => asArray(await getAllExamPreparations())),
    shared(`dash:webinquiry|${role}|${email}`, async () => asArray(await getWebInquirySubmissions(role, email))),
  ]);
  const ok = (r) => r.status === "fulfilled";
  return {
    contactUs: ok(contact) ? contact.value.length : null,
    examPreparation: ok(exam) ? exam.value.length : null,
    webInquiries: ok(web) ? web.value.length : null,
    webByStatus: ok(web) ? countBy(web.value, (w) => norm(w?.status) || "unknown") : {},
    webByType: ok(web) ? countBy(web.value, (w) => w?.formType) : {},
    failed: [contact, exam, web].filter((r) => !ok(r)).length,
  };
};

/* ------------------------------------------------------------------ */
/* Branch                                                              */
/* ------------------------------------------------------------------ */

export const loadBranches = () =>
  shared("dash:branches", async () => asArray(await getAllBranches()));

export const summarizeBranches = (branches) => ({
  total: asArray(branches).length,
  active: asArray(branches).filter((b) => norm(b?.status) === "active").length,
  inactive: asArray(branches).filter((b) => norm(b?.status) !== "active").length,
});

// Branch-wise comparison derived from the enquiry/application lists the dashboard
// already holds (no extra requests).
export const branchComparison = (branches, enquiries, applications) => {
  const nameByCode = {};
  asArray(branches).forEach((b) => {
    if (b?.branchCode) nameByCode[b.branchCode] = b.branchName || b.branchCode;
  });
  const enq = countBy(enquiries, (e) => e?.branchCode);
  const app = countBy(applications, (a) => a?.branchCode);
  const codes = Array.from(new Set([...Object.keys(nameByCode), ...Object.keys(enq), ...Object.keys(app)]));
  return codes
    .map((code) => ({
      branch: nameByCode[code] || code,
      Inquiries: enq[code] || 0,
      Applications: app[code] || 0,
    }))
    .sort((a, b) => b.Inquiries + b.Applications - (a.Inquiries + a.Applications));
};

/* ------------------------------------------------------------------ */
/* Partner                                                             */
/* ------------------------------------------------------------------ */

// The status-count endpoints return a "Total…" key next to the per-status keys, and some
// status keys differ only by case (e.g. "onboard" / "Onboard"). Fold those so totals are not doubled.
const foldStatusCounts = (raw) => {
  const byStatus = {};
  let reportedTotal = null;
  Object.entries(raw && typeof raw === "object" ? raw : {}).forEach(([key, value]) => {
    const n = Number(value);
    if (!Number.isFinite(n)) return;
    const k = String(key).trim().toLowerCase().replace(/\s+/g, "_");
    if (k === "total" || k === "totalpartners" || k === "total_partners") {
      reportedTotal = n;
      return;
    }
    byStatus[k] = (byStatus[k] || 0) + n;
  });
  const sum = Object.values(byStatus).reduce((a, b) => a + b, 0);
  return { byStatus, total: reportedTotal !== null ? reportedTotal : sum };
};

export const loadPartners = async () => {
  const counts = await shared("dash:partners", async () => partnerService.getStatusWiseCount());
  return foldStatusCounts(counts);
};

/* ------------------------------------------------------------------ */
/* Blog                                                                */
/* ------------------------------------------------------------------ */

export const loadBlogs = async () => {
  const list = await shared("dash:blogs", async () => asArray(await getAllBlogs()));
  return {
    total: list.length,
    byCategory: countBy(list, (b) => b?.category),
    // Blogs carry no date; "recent" means highest id.
    recent: latest(list, null, 5),
  };
};

/* ------------------------------------------------------------------ */
/* Courses + Course Finder                                             */
/* ------------------------------------------------------------------ */

export const summarizeCourses = (courses) => ({
  total: asArray(courses).length,
  byStream: countBy(courses, (c) => c?.streamName),
  recent: latest(courses, (c) => c?.date, 5),
});

export const loadCourseFinderTotals = async ({ role, email, branchCode }) => {
  const [countries, universities, colleges] = await Promise.allSettled([
    shared(`dash:countries|${role}|${email}|${branchCode}`, async () =>
      asArray(await getAllCountries({ role, email, branchCode }))),
    shared(`dash:universities|${role}|${email}|${branchCode}`, async () =>
      asArray(await getAllUniversities({ role, email, branchCode }))),
    shared(`dash:colleges|${role}|${email}`, async () => asArray(await getAllColleges({ role, email }))),
  ]);
  const len = (r) => (r.status === "fulfilled" ? r.value.length : null);
  return {
    countries: len(countries),
    universities: len(universities),
    colleges: len(colleges),
    failed: [countries, universities, colleges].filter((r) => r.status !== "fulfilled").length,
  };
};

/* ------------------------------------------------------------------ */
/* Jobs                                                                */
/* ------------------------------------------------------------------ */

const pageTotal = (page) => {
  const n = Number(page?.totalElements);
  return Number.isFinite(n) ? n : null;
};

export const loadJobs = async ({ role, email }) => {
  const [active, inactive, statuses] = await Promise.allSettled([
    shared(`dash:jobs-active|${role}|${email}`, () => searchJobs({ page: 0, size: 1, active: true })),
    shared(`dash:jobs-inactive|${role}|${email}`, () => searchJobs({ page: 0, size: 1, active: false })),
    shared(`dash:job-app-status|${role}|${email}`, async () =>
      (await axiosInstance.get("/job-applications/admin/status-count", { params: { role, email } })).data),
  ]);
  const activeJobs = active.status === "fulfilled" ? pageTotal(active.value) : null;
  const inactiveJobs = inactive.status === "fulfilled" ? pageTotal(inactive.value) : null;
  const folded =
    statuses.status === "fulfilled" && statuses.value && typeof statuses.value === "object"
      ? foldStatusCounts(statuses.value)
      : null;
  const byStatus = folded
    ? Object.fromEntries(Object.entries(folded.byStatus).map(([k, v]) => [k.toUpperCase(), v]))
    : null;
  return {
    activeJobs,
    inactiveJobs,
    totalJobs: activeJobs !== null && inactiveJobs !== null ? activeJobs + inactiveJobs : null,
    byStatus,
    totalApplications: folded ? folded.total : null,
    failed: [active, inactive, statuses].filter((r) => r.status !== "fulfilled").length,
  };
};

/* ------------------------------------------------------------------ */
/* Plans + subscriptions                                               */
/* ------------------------------------------------------------------ */

export const loadPlans = async ({ role, email }) => {
  const [plans, subs] = await Promise.allSettled([
    shared(`dash:plans|${role}|${email}`, async () => asArray(await getAllPlans())),
    shared(`dash:subscriptions|${role}|${email}`, async () => asArray(await getAllSubscriptions())),
  ]);
  const subList = subs.status === "fulfilled" ? subs.value : null;
  return {
    totalPlans: plans.status === "fulfilled" ? plans.value.length : null,
    totalSubscriptions: subList ? subList.length : null,
    activeSubscriptions: subList ? subList.filter((s) => norm(s?.status) === "active").length : null,
    expiredSubscriptions: subList ? subList.filter((s) => norm(s?.status) === "expired").length : null,
    byPlan: subList ? countBy(subList, (s) => s?.planName) : {},
    recent: subList ? latest(subList, (s) => s?.subscriptStartDate, 5) : [],
    failed: [plans, subs].filter((r) => r.status !== "fulfilled").length,
  };
};

/* ------------------------------------------------------------------ */
/* Scholarship                                                         */
/* ------------------------------------------------------------------ */

export const loadScholarships = async () => {
  const list = asArray(await getAllScholarships());
  const today = startOfToday().getTime();
  let active = 0;
  let expired = 0;
  let noDeadline = 0;
  list.forEach((s) => {
    const d = toDate(s?.deadline);
    if (!d) noDeadline += 1;
    else if (d.getTime() >= today) active += 1;
    else expired += 1;
  });
  return {
    total: list.length,
    active,
    expired,
    noDeadline,
    byType: countBy(list, (s) => s?.scholarshipType),
    recent: latest(list, null, 5),
  };
};
