// Shared helpers for the Seminar Management module.
// Field names, limits and rules come from the backend files:
//   SeminarRequestDTO / SeminarResponseDTO / SeminarServiceImpl / AbroadFormSubmission.

export const TITLE_MAX = 100; // SeminarRequestDTO.seminarTitle @Size(max = 100)
export const ADDRESS_MAX = 500; // SeminarRequestDTO.address @Size(max = 500)
export const GMAP_LINK_MAX = 500; // Seminar.gmapLink column length
export const LOCATION_MAX = 255; // Seminar.location default column length
export const AMOUNT_MAX = 99999999.99; // Seminar.amount precision 10, scale 2
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024; // frontend guard only (server limit is not in the shared code)

// AbroadFormSubmission column lengths (name 100, email 100, phoneNumber 15, status 10, remark 100).
export const REG_NAME_MAX = 100;
export const REG_EMAIL_MAX = 100;
export const REG_PHONE_MAX = 15;
export const REG_STATUS_MAX = 10;
export const REG_REMARK_MAX = 100;

export const SEMINAR_TYPE_OPTIONS = [
  { value: "FREE", label: "Free" },
  { value: "PAID", label: "Paid" },
];

export const asArray = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.content)) return value.content;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.items)) return value.items;
  return [];
};

export const errorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

export const isActive = (item) => item?.active !== false;

const pad = (value) => String(value).padStart(2, "0");

// LocalDate is serialised as "YYYY-MM-DD" (WRITE_DATES_AS_TIMESTAMPS is disabled).
export const normalizeDate = (value) => {
  if (!value) return "";
  if (Array.isArray(value)) return `${value[0]}-${pad(value[1])}-${pad(value[2])}`;
  return String(value).slice(0, 10);
};

// LocalTime is serialised as "HH:mm:ss" (or "HH:mm"); the time input needs "HH:mm".
export const normalizeTime = (value) => {
  if (!value) return "";
  if (Array.isArray(value)) return `${pad(value[0])}:${pad(value[1])}`;
  return String(value).slice(0, 5);
};

export const seminarDateTime = (seminar) => {
  const date = normalizeDate(seminar?.seminarDate);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const [year, month, day] = date.split("-").map(Number);
  const [hours, minutes] = (normalizeTime(seminar?.seminarTime) || "00:00").split(":").map(Number);
  return new Date(year, month - 1, day, hours || 0, minutes || 0);
};

export const isUpcoming = (seminar, now = new Date()) => {
  const when = seminarDateTime(seminar);
  return when ? when.getTime() >= now.getTime() : false;
};

// Ascending: earliest seminar first, then by id.
export const compareSeminars = (a, b) => {
  const first = seminarDateTime(a)?.getTime() ?? Number.MAX_SAFE_INTEGER;
  const second = seminarDateTime(b)?.getTime() ?? Number.MAX_SAFE_INTEGER;
  if (first !== second) return first - second;
  return Number(a?.id ?? 0) - Number(b?.id ?? 0);
};

export const formatDate = (value) => {
  const date = normalizeDate(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "-";
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });
};

export const formatTime = (value) => {
  const time = normalizeTime(value);
  if (!/^\d{2}:\d{2}$/.test(time)) return "-";
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2000, 0, 1, hours, minutes)
    .toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })
    .toUpperCase();
};

export const isPaid = (seminar) => String(seminar?.seminarType || "").toUpperCase() === "PAID";

// The API has no currency field; fees are shown in rupees like the rest of the admin panel.
export const formatAmount = (seminar) =>
  isPaid(seminar)
    ? `₹${Number(seminar?.amount ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
    : "Free";

// The backend's totalRegistrations counts only successful online payments, so free
// seminars always show 0. Count the saved registrations instead.
export const countRegistrations = (registrations) => {
  const counts = new Map();
  registrations.forEach((item) => {
    if (item.seminarId != null) {
      const key = String(item.seminarId);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  });
  return counts;
};

// totalRevenue / totalRegistrations are computed by the backend on every GET seminar response
// (revenue = sum of SUCCESS seminar orders, registrations = number of those paid orders).
// They are absent on the create (POST) response, so a missing value is "unknown" (null), not 0.
const numberOrNull = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};
// The backend field is `totalRegistrations`; `totalRegistration` is accepted defensively.
export const getTotalRegistrations = (seminar) =>
  numberOrNull(seminar?.totalRegistrations ?? seminar?.totalRegistration);
export const getTotalRevenue = (seminar) => numberOrNull(seminar?.totalRevenue);

export const formatRevenue = (value) => {
  const number = numberOrNull(value);
  return number === null
    ? "—"
    : `₹${number.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
};
export const formatCount = (value) => {
  const number = numberOrNull(value);
  return number === null ? "—" : number.toLocaleString("en-IN");
};

// Adds up the per-seminar figures the backend returned; null when none of them is known.
export const sumKnown = (rows, getter) => {
  let known = false;
  let total = 0;
  rows.forEach((row) => {
    const value = getter(row);
    if (value !== null) {
      known = true;
      total += value;
    }
  });
  return known ? total : null;
};

// Only http(s) links are accepted and rendered as clickable.
export const isWebLink = (value) => /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(String(value ?? "").trim());

export const todayInput = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

// ---------------------------------------------------------------------------
// Create / edit form
// ---------------------------------------------------------------------------

export const EMPTY_SEMINAR_FORM = {
  seminarTitle: "",
  seminarType: "FREE",
  amount: "",
  seminarDate: "",
  seminarTime: "",
  address: "",
  location: "",
  gmapLink: "",
  information: "",
  active: true,
};

export const formFromSeminar = (seminar) => {
  const type = String(seminar?.seminarType || "FREE").toUpperCase() === "PAID" ? "PAID" : "FREE";
  return {
    seminarTitle: seminar?.seminarTitle ?? "",
    seminarType: type,
    amount: type === "PAID" && seminar?.amount != null ? String(seminar.amount) : "",
    seminarDate: normalizeDate(seminar?.seminarDate),
    seminarTime: normalizeTime(seminar?.seminarTime),
    address: seminar?.address ?? "",
    location: seminar?.location ?? "",
    gmapLink: seminar?.gmapLink ?? "",
    information: seminar?.information ?? "",
    active: seminar?.active !== false,
  };
};

// The backend only runs its own checks for type/amount and would fail with a
// NullPointerException on a missing title, so every required field is checked here.
export const validateSeminarForm = (form, { disallowPastDate = false } = {}) => {
  const errors = {};
  const title = form.seminarTitle.trim();
  if (!title) errors.seminarTitle = "Seminar title is required.";
  else if (title.length > TITLE_MAX) errors.seminarTitle = `Title cannot exceed ${TITLE_MAX} characters.`;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.seminarDate)) errors.seminarDate = "Seminar date is required.";
  else if (disallowPastDate && form.seminarDate < todayInput()) {
    errors.seminarDate = "Seminar date cannot be in the past.";
  }
  if (!/^\d{2}:\d{2}$/.test(form.seminarTime)) errors.seminarTime = "Seminar time is required.";

  if (!form.location.trim()) errors.location = "Location is required.";

  // SeminarRequestDTO.gmapLink is @NotBlank; the column holds 500 characters.
  const gmapLink = form.gmapLink.trim();
  if (!gmapLink) errors.gmapLink = "Google Maps link is required.";
  else if (gmapLink.length > GMAP_LINK_MAX) errors.gmapLink = `Link cannot exceed ${GMAP_LINK_MAX} characters.`;
  else if (!isWebLink(gmapLink)) errors.gmapLink = "Enter a full link starting with https://";

  if (!["FREE", "PAID"].includes(form.seminarType)) {
    errors.seminarType = "Seminar type must be Free or Paid.";
  } else if (form.seminarType === "PAID") {
    const raw = String(form.amount).trim();
    const amount = Number(raw);
    if (raw === "" || !Number.isFinite(amount)) errors.amount = "Enter the fee for a paid seminar.";
    else if (amount <= 0) errors.amount = "Fee must be greater than zero.";
    else if (!/^\d+(\.\d{1,2})?$/.test(raw)) errors.amount = "Use at most 2 decimal places.";
    else if (amount > AMOUNT_MAX) errors.amount = "Fee is too large.";
  }

  if (form.address.trim().length > ADDRESS_MAX) {
    errors.address = `Address cannot exceed ${ADDRESS_MAX} characters.`;
  }
  return errors;
};

// keepImageUrl: pass the current image URL only when the image must be kept.
// SeminarServiceImpl.updateSeminar deletes the stored image whenever imageS3Url is
// blank, and ignores an uploaded file whenever imageS3Url is not blank.
export const buildSeminarPayload = (form, keepImageUrl = "") => ({
  seminarTitle: form.seminarTitle.trim(),
  seminarDate: form.seminarDate,
  seminarTime: form.seminarTime,
  address: form.address.trim() || null,
  location: form.location.trim() || null,
  information: form.information.trim() || null,
  gmapLink: form.gmapLink.trim() || null,
  imageS3Url: keepImageUrl || "",
  seminarType: form.seminarType, // must be upper case: the backend uses SeminarType.valueOf()
  amount: form.seminarType === "PAID" ? Number(form.amount) : 0,
  active: Boolean(form.active),
});

// Returns an error text, or "" when the file is acceptable.
export const validateImageFile = (file) => {
  if (!file) return "";
  if (!String(file.type || "").startsWith("image/")) return "Choose an image file (JPG, PNG or WebP).";
  if (file.size > IMAGE_MAX_BYTES) return "Image must be 5 MB or smaller.";
  return "";
};
