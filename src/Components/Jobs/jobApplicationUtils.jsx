import {
  LooksOneRounded,
  LooksTwoRounded,
  PendingActionsRounded,
  PhoneDisabledRounded,
  PhoneInTalkRounded,
  PlaylistAddCheckRounded,
  StarBorderRounded,
  ThumbUpAltRounded,
  WatchLaterRounded,
} from "@mui/icons-material";

export const STATUSES = [
  { value: "PENDING", label: "Pending", tag: "gold", color: "#D49A16", icon: <PendingActionsRounded /> },
  { value: "INTERESTED", label: "Interested", tag: "cyan", color: "#17A2B8", icon: <StarBorderRounded /> },
  { value: "SHORTLISTED", label: "Not Interested", tag: "blue", color: "#2878C8", icon: <PlaylistAddCheckRounded /> },
  { value: "APPLY_LATER", label: "Apply Later", tag: "orange", color: "#E67E22", icon: <WatchLaterRounded /> },
  { value: "PROCESS_2", label: "DND", tag: "purple", color: "#9B59B6", icon: <LooksTwoRounded /> },
  { value: "PROCESS_1", label: "In Process", tag: "processing", color: "#7654B8", icon: <LooksOneRounded /> },
  { value: "SELECTED", label: "Selected", tag: "green", color: "#29965A", icon: <ThumbUpAltRounded /> },
  { value: "RINGING", label: "Ringing", tag: "lime", color: "#7CB305", icon: <PhoneInTalkRounded /> },
  { value: "SWITCH_OFF", label: "Switch Off", tag: "default", color: "#8C8C8C", icon: <PhoneDisabledRounded /> },
];

const STATUS_BY_VALUE = Object.fromEntries(STATUSES.map((item) => [item.value, item]));
export const getStatusLabel = (status) => STATUS_BY_VALUE[status]?.label || status || "Pending";
export const getStatusColor = (status) => STATUS_BY_VALUE[status]?.tag || "default";

export const getPageData = (response) => {
  const payload = response?.data ?? response;
  const pageData = payload?.data ?? payload;
  const content = Array.isArray(pageData?.content)
    ? pageData.content
    : Array.isArray(pageData)
      ? pageData
      : [];

  return {
    content,
    totalElements: Number(pageData?.totalElements ?? content.length),
  };
};

export const getTotal = (response) => {
  const payload = response?.data ?? response;
  const pageData = payload?.data ?? payload;
  const value = pageData?.totalElements;
  if (value === null || value === undefined || value === "") return null;
  const count = Number(value);
  return Number.isFinite(count) && count >= 0 ? count : null;
};

export const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.response?.data?.error || error?.message || fallback;

export const normalize = (value) => String(value ?? "").trim().toLowerCase();
export const digitsOnly = (value) => String(value ?? "").replace(/\D/g, "");

const textOf = (value) => String(value?.name ?? value ?? "").trim();

export const getJobCountry = (job) => textOf(job?.country ?? job?.countryName);
export const getJobSector = (job) => textOf(job?.sector ?? job?.sectorName);

export const getInquiryCountry = (item, jobMeta) =>
  textOf(item?.country ?? item?.countryName ?? item?.jobCountry) ||
  jobMeta?.[String(item?.jobId)]?.country ||
  "";
export const getInquirySector = (item, jobMeta) =>
  textOf(item?.sector ?? item?.sectorName ?? item?.jobSector) ||
  jobMeta?.[String(item?.jobId)]?.sector ||
  "";

export const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

export const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
};

export const show = (value) =>
  value === null || value === undefined || value === "" ? "-" : value;
