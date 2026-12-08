// Pure helpers (formatting, calculations, validation, error text) for the Plan Management module.

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const isBlank = (v) => v === "" || v === null || v === undefined;
export const toNumberOrNull = (v) => (isBlank(v) || !Number.isFinite(Number(v)) ? null : Number(v));

export const formatINR = (value) => {
  const n = toNumberOrNull(value);
  return n === null ? "—" : `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
};

// "suffix" is only used when it is text. Table "render" callbacks pass the row as the second
// argument, which must never end up in the output.
export const formatPlain = (value, suffix = "") =>
  (isBlank(value) ? "—" : `${value}${typeof suffix === "string" ? suffix : ""}`);

// Serial number shown instead of the database id (continues across table pages).
export const serialNo = (current, pageSize, index) => (current - 1) * pageSize + index + 1;

const pad = (n) => String(n).padStart(2, "0");

// DD MMM YYYY (date-only strings such as "2026-11-30" are read as local dates, no timezone shift)
export const formatDate = (value) => {
  if (!value) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
  const d = match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return `${pad(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// GST Amount = amount x gstPercent / 100; Total = amount + GST (the server calculates the same way)
export const calcGstAmount = (amount, gstPercent) => {
  const a = toNumberOrNull(amount);
  const g = toNumberOrNull(gstPercent);
  return a === null || g === null ? 0 : round2((a * g) / 100);
};
export const calcTotalAmount = (amount, gstPercent) => {
  const a = toNumberOrNull(amount);
  return a === null ? 0 : round2(a + calcGstAmount(amount, gstPercent));
};

// Discount % = (MRP - Price) / MRP x 100, 2 decimals. Null when it cannot be worked out
// (no price, MRP not above 0, or price above MRP).
export const calcDiscountPercent = (mrp, price) => {
  const m = toNumberOrNull(mrp);
  const p = toNumberOrNull(price);
  if (m === null || p === null || m <= 0 || p < 0 || p > m) return null;
  return round2(((m - p) / m) * 100);
};

// Price after applying a discount percent to the MRP (used only as a hint on the plan form).
export const priceAfterDiscount = (mrp, discount) => {
  const m = toNumberOrNull(mrp);
  const d = toNumberOrNull(discount);
  if (m === null || d === null || m <= 0 || d < 0 || d > 100) return null;
  return round2(m - (m * d) / 100);
};

// Friendly error text; never shows raw status codes.
export const getApiError = (error, { forbidden, fallback } = {}) => {
  const status = error?.response?.status;
  if (status === 403) return forbidden || "You do not have permission to perform this action.";
  if (!error?.response) return "Network error. Please check your connection and try again.";
  const data = error.response.data;
  const serverMessage = typeof data === "string" ? data : data?.message;
  // 4xx messages come from the server's validation rules ("A plan named ... already exists.").
  if (status >= 400 && status < 500 && serverMessage) return serverMessage;
  if (status >= 500) return "Something went wrong. Please try again.";
  return serverMessage || fallback || "Could not complete the request.";
};

// Optional plan fields the user filled in but the server's response does not contain.
// Until the backend stores price/discount/validity this lets the UI say so instead of failing silently.
export const findUnsavedPlanFields = (payload, result) => {
  if (!result || typeof result !== "object") return [];
  return ["price", "discount", "validity"].filter(
    (key) => !isBlank(payload[key]) && isBlank(result[key]),
  );
};

// { featureId: enabled } map from the plan's assigned features, optionally changing/removing one.
export const buildFeatureMap = (features, { setId, setEnabled, removeId } = {}) => {
  const map = {};
  (features || []).forEach((f) => {
    if (f.addFeatureId === removeId) return;
    map[f.addFeatureId] = f.addFeatureId === setId ? Boolean(setEnabled) : Boolean(f.enabled);
  });
  return map;
};

// ---------- Validation (each returns { field: message }) ----------
const isInt = (n) => Number.isInteger(n);

export const validatePlan = (v) => {
  const e = {};
  const name = (v.planName || "").trim();
  if (!name) e.planName = "Plan Name is required";
  else if (name.length < 3) e.planName = "Plan Name must be at least 3 characters";
  else if (name.length > 100) e.planName = "Plan Name must be at most 100 characters";

  const mrp = toNumberOrNull(v.mrp);
  if (isBlank(v.mrp)) e.mrp = "MRP is required";
  else if (mrp === null || mrp <= 0) e.mrp = "MRP must be greater than 0";

  const price = toNumberOrNull(v.price);
  if (!isBlank(v.price)) {
    if (price === null || price < 0) e.price = "Enter a valid price";
    else if (mrp !== null && price > mrp) e.price = "Price must not exceed MRP";
  }
  const discount = toNumberOrNull(v.discount);
  if (!isBlank(v.discount) && (discount === null || discount < 0 || discount > 100)) {
    e.discount = "Discount must be between 0 and 100";
  }
  const validity = toNumberOrNull(v.validity);
  if (!isBlank(v.validity) && (validity === null || !isInt(validity) || validity <= 0)) {
    e.validity = "Validity must be a whole number greater than 0";
  }
  return e;
};

export const validateFeatureName = (name) => {
  const n = (name || "").trim();
  if (!n) return "Feature Name is required";
  if (n.length < 2) return "Feature Name must be at least 2 characters";
  if (n.length > 100) return "Feature Name must be at most 100 characters";
  return "";
};

export const validateSubscription = (v) => {
  const e = {};
  if (isBlank(v.instituteEmail)) e.instituteEmail = "Please select an institute";
  if (isBlank(v.planId)) e.planId = "Please select a plan";
  if ((v.transactionId || "").trim().length < 3) e.transactionId = "Transaction ID must be at least 3 characters";
  const amount = toNumberOrNull(v.amount);
  if (amount === null || amount <= 0) e.amount = "Amount must be greater than 0";
  if (!v.paymentMode) e.paymentMode = "Please select a payment mode";
  const validity = toNumberOrNull(v.validity);
  if (validity === null || !isInt(validity) || validity <= 0) e.validity = "Validity must be a whole number greater than 0";
  if (!isBlank(v.gstPercent)) {
    const g = toNumberOrNull(v.gstPercent);
    if (g === null || g < 0) e.gstPercent = "Enter a valid GST percent";
    else if (g > 28) e.gstPercent = "GST cannot exceed 28%";
    else if (!isInt(g)) e.gstPercent = "GST must be a whole number";
  }
  if (!isBlank(v.discountPer)) {
    const d = toNumberOrNull(v.discountPer);
    if (d === null || d < 0) e.discountPer = "Enter a valid discount";
    else if (d > 100) e.discountPer = "Discount cannot exceed 100%";
  }
  return e;
};
