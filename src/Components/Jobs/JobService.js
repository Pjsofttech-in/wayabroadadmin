import axiosInstance from "../Common/axiosConfig";

const authParams = () => ({
  role: sessionStorage.getItem("role") || "",
  email: sessionStorage.getItem("email") || "",
});

const withAuth = (params = {}) => ({ ...params, ...authParams() });

const unwrap = (response) => response?.data;

export const JOB_SETTING_RESOURCES = {
  education: "/admin/job-settings/education",
  sector: "/admin/job-settings/sector",
  role: "/admin/job-settings/role",
  currency: "/admin/job-settings/currency",
  jobType: "/admin/job-settings/job-type",
  location: "/admin/job-settings/location",
  country: "/admin/job-settings/country",
  workType: "/admin/job-settings/work-type",
  collarType: "/admin/job-settings/job-collar-type",
};

// The Collar Type entity names its flag "isActive" (every other setting uses "active").
// These adapters let the rest of the UI keep using "active" for all setting types.
const fromApiSetting = (type, item) =>
  type === "collarType" && item && typeof item === "object" && !Array.isArray(item)
    ? { ...item, active: item.active ?? item.isActive }
    : item;
const fromApiSettings = (type, data) =>
  Array.isArray(data) ? data.map((item) => fromApiSetting(type, item)) : data;
const toApiSetting = (type, data) => {
  if (type !== "collarType" || !data || typeof data !== "object") return data;
  const { active, ...rest } = data;
  return { ...rest, isActive: Boolean(active) };
};

export async function getJobSettings(type, extraParams = {}) {
  const path = JOB_SETTING_RESOURCES[type];
  if (!path) throw new Error(`Unsupported job setting: ${type}`);
  const response = await axiosInstance.get(path, { params: withAuth(extraParams) });
  return fromApiSettings(type, unwrap(response));
}

export async function getJobSettingById(type, id) {
  const path = JOB_SETTING_RESOURCES[type];
  if (!path) throw new Error(`Unsupported job setting: ${type}`);
  const response = await axiosInstance.get(`${path}/${id}`, { params: withAuth() });
  return fromApiSetting(type, unwrap(response));
}

export async function createJobSetting(type, data, extraParams = {}) {
  const path = JOB_SETTING_RESOURCES[type];
  if (!path) throw new Error(`Unsupported job setting: ${type}`);
  const response = await axiosInstance.post(path, toApiSetting(type, data), { params: withAuth(extraParams) });
  return fromApiSetting(type, unwrap(response));
}

export async function updateJobSetting(type, id, data, extraParams = {}) {
  const path = JOB_SETTING_RESOURCES[type];
  if (!path) throw new Error(`Unsupported job setting: ${type}`);
  const response = await axiosInstance.put(`${path}/${id}`, toApiSetting(type, data), { params: withAuth(extraParams) });
  return fromApiSetting(type, unwrap(response));
}

export async function deleteJobSetting(type, id) {
  const path = JOB_SETTING_RESOURCES[type];
  if (!path) throw new Error(`Unsupported job setting: ${type}`);
  const response = await axiosInstance.delete(`${path}/${id}`, { params: withAuth() });
  return unwrap(response);
}

export async function getJobs() {
  const response = await axiosInstance.get("/admin/jobs/getAllJobs");
  return unwrap(response);
}

export async function getJobById(id) {
  const response = await axiosInstance.get(`/admin/jobs/${id}`, { params: withAuth() });
  return unwrap(response);
}

export async function searchJobs(filters = {}) {
  // Keep the supplied filters intact, including countryName. The Job List uses
  // countryName for the backend's country-name predicate and may also send the
  // selected countryId for compatibility with ID-based implementations.
  const params = { ...filters, ...authParams() };
  Object.keys(params).forEach((key) => {
    if (params[key] === "" || params[key] === null || params[key] === undefined) delete params[key];
  });
  const response = await axiosInstance.get("/admin/jobs/search", { params });
  return unwrap(response);
}

export async function createJob(data) {
  const response = await axiosInstance.post("/admin/jobs", data, { params: withAuth() });
  return unwrap(response);
}

export async function updateJob(id, data) {
  const response = await axiosInstance.put(`/admin/jobs/${id}`, data, { params: withAuth() });
  return unwrap(response);
}

// Toggles only `active`. Re-fetches the job and sends the same payload shape
// JobDetailDialog sends, so no other field is changed.
export async function updateJobStatus(id, active) {
  const response = await getJobById(id);
  // getJobById may return the job itself or a { data: job } wrapper.
  const job =
    response && typeof response === "object" && "data" in response && !("jobTitle" in response)
      ? response.data
      : response;
  if (!job || typeof job !== "object") throw new Error("Could not load the job to update.");

  const idFields = [
    "educationId", "sectorId", "jobRoleId", "locationId",
    "workTypeId", "collarTypeId", "currencyId", "jobTypeId",
  ];
  if (idFields.some((field) => !Number.isInteger(Number(job[field])) || Number(job[field]) <= 0)) {
    throw new Error("This job has missing fields. Open it and edit it to change the status.");
  }

  const rawSkills = Array.isArray(job.skills)
    ? job.skills
    : typeof job.skills === "string"
      ? job.skills
      : job.skill;
  const skills = Array.isArray(rawSkills)
    ? rawSkills.filter(Boolean)
    : typeof rawSkills === "string"
      ? rawSkills.split(",").map((skill) => skill.trim()).filter(Boolean)
      : [];

  const payload = {
    jobTitle: String(job.jobTitle ?? "").trim(),
    educationId: Number(job.educationId),
    sectorId: Number(job.sectorId),
    jobRoleId: Number(job.jobRoleId),
    skills,
    openings: Number(job.openings ?? 1),
    locationId: Number(job.locationId),
    salary: job.salary == null ? "" : String(job.salary),
    currencyId: Number(job.currencyId),
    jobTypeId: Number(job.jobTypeId),
    workTypeId: Number(job.workTypeId),
    collarTypeId: Number(job.collarTypeId),
    // The backend replaces company and apply link on every update, so a missing value
    // would clear them. Send the stored ones back unchanged.
    companyId: Number(job.companyId) > 0 ? Number(job.companyId) : null,
    jobApplyLink: job.jobApplyLink ? String(job.jobApplyLink) : null,
    experienceLevel: String(job.experienceLevel ?? "").trim(),
    description: String(job.description ?? "").trim(),
    active: Boolean(active),
  };
  return updateJob(id, payload);
}

export async function deleteJob(id) {
  const response = await axiosInstance.delete(`/admin/jobs/${id}`, { params: withAuth() });
  return unwrap(response);
}

export async function getJobApplications({ page = 0, size = 10 } = {}) {
  const response = await axiosInstance.get("/job-applications/admin", {
    params: withAuth({ page, size }),
  });
  return unwrap(response);
}

export async function getJobApplicationStatusCounts() {
  const response = await axiosInstance.get("/job-applications/admin/status-count", {
    params: withAuth(),
  });
  return unwrap(response);
}

// The backend search is POST /job-applications/admin/search:
//   body   = JobApplicationFilterDTO (JSON)
//   params = page, size, sort ("property,ASC|DESC"), role, email
// Callers keep passing a flat filter object (jobId, status, page, size, sortBy, sortDir ...).
const APPLICATION_SORT_FIELDS = ["id", "appliedAt", "applicantName", "status", "statusUpdatedAt"];
const DEFAULT_APPLICATION_SORT = "appliedAt,DESC";
const toNumber = (value) => (Number.isFinite(Number(value)) ? Number(value) : undefined);

export async function searchJobApplications(filters = {}) {
  const { page = 0, size = 10, sortBy, sortDir } = filters;

  // Only filters the backend applies reliably are sent. applicantEmail / phone were exact
  // matches on the server and appliedFrom / appliedTo were not usable, so the pages keep
  // matching those in the browser (see matchesClientFilters).
  const body = {};
  const jobId = toNumber(filters.jobId);
  const countryId = toNumber(filters.countryId);
  const sectorId = toNumber(filters.sectorId);
  if (filters.jobId !== "" && jobId !== undefined) body.jobId = jobId;
  if (filters.countryId !== "" && countryId !== undefined) body.countryId = countryId;
  if (filters.sectorId !== "" && sectorId !== undefined) body.sectorId = sectorId;
  if (filters.status) body.status = filters.status;
  if (filters.applicantEmail) body.applicantEmail = filters.applicantEmail;
  if (filters.applicantName) body.applicantName = filters.applicantName;

  const sort = APPLICATION_SORT_FIELDS.includes(sortBy)
    ? `${sortBy},${String(sortDir).toUpperCase() === "DESC" ? "DESC" : "ASC"}`
    : DEFAULT_APPLICATION_SORT;

  const response = await axiosInstance.post("/job-applications/admin/search", body, {
    params: { page, size, sort, ...authParams() },
  });
  return unwrap(response);
}

export async function getJobApplicationById(id) {
  const response = await axiosInstance.get(`/job-applications/admin/${id}`, { params: withAuth() });
  return unwrap(response);
}

export async function updateJobApplicationStatus(id, status, remark) {
  const response = await axiosInstance.put(`/job-applications/admin/${id}/status`, null, {
    params: withAuth({ status, remark }),
  });
  return unwrap(response);
}

export async function deactivateJobApplication(id) {
  const response = await axiosInstance.delete(`/job-applications/admin/${id}`, { params: withAuth() });
  return unwrap(response);
}

export async function createJobApplication(formData) {
  const response = await axiosInstance.post("/job-applications/apply", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return unwrap(response);
}

// Follow-ups of a job application (JobFollowUpController):
//   GET  /job-applications/admin/{id}/followups  -> [{ id, status, callCount, remark, createdAt, createdByEmail, createdByRole }] (newest first)
//   POST /job-applications/admin/{id}/followups  body { status, callCount, remark } -> the saved follow-up (201)
export async function getJobFollowUps(applicationId) {
  const response = await axiosInstance.get(`/job-applications/admin/${applicationId}/followups`, {
    params: withAuth(),
  });
  return unwrap(response);
}

export async function addJobFollowUp(applicationId, { status, callCount, remark }) {
  const response = await axiosInstance.post(
    `/job-applications/admin/${applicationId}/followups`,
    { status, callCount, remark },
    { params: withAuth() },
  );
  return unwrap(response);
}

// Job companies (AbroadJobCompanyController, base path /api/job-settings/job-company).
// Every call needs role + email, including GET. Create/update are multipart:
// requestJson (JSON string) + optional "company-logo" file. On update the backend deletes the
// stored logo when companyLogoImg is blank and ignores a new file when it is not blank.
const COMPANY_PATH = "/api/job-settings/job-company";

const companyFormData = (payload, logoFile) => {
  const formData = new FormData();
  formData.append("requestJson", JSON.stringify(payload));
  if (logoFile) formData.append("company-logo", logoFile);
  return formData;
};

export async function getJobCompanies() {
  const response = await axiosInstance.get(COMPANY_PATH, { params: withAuth() });
  return unwrap(response);
}

export async function createJobCompany(payload, logoFile) {
  const response = await axiosInstance.post(COMPANY_PATH, companyFormData(payload, logoFile), {
    params: withAuth(),
  });
  return unwrap(response);
}

export async function updateJobCompany(id, payload, logoFile) {
  const response = await axiosInstance.put(`${COMPANY_PATH}/${id}`, companyFormData(payload, logoFile), {
    params: withAuth(),
  });
  return unwrap(response);
}

export async function deleteJobCompany(id) {
  const response = await axiosInstance.delete(`${COMPANY_PATH}/${id}`, { params: withAuth() });
  return unwrap(response);
}
