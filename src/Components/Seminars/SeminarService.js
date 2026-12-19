import axiosInstance from "../Common/axiosConfig";
import { buildSeminarPayload, formFromSeminar, normalizeTime } from "./seminarUtils";

// Seminar API (SeminarController, base path /api/seminars)
//   GET    /api/seminars            -> all seminars (public read, unordered)
//   GET    /api/seminars/active     -> active seminars, earliest first (public read)
//   GET    /api/seminars/{id}       -> one seminar (public read)
//   POST   /api/seminars            -> multipart: requestJson (JSON string) + optional "seminar-image" file
//   PUT    /api/seminars/{id}       -> multipart, same parts
//   DELETE /api/seminars/{id}
// Write calls need role + email query params, like every other admin API here.
// A seminar's location is a Job Settings location (/admin/job-settings/location), so the
// Country / Location lists come from JobService.getJobSettings.

const authParams = () => ({
  role: sessionStorage.getItem("role") || "",
  email: sessionStorage.getItem("email") || "",
});

const unwrap = (response) => response?.data;

const toFormData = (payload, imageFile) => {
  const formData = new FormData();
  formData.append("requestJson", JSON.stringify(payload));
  if (imageFile) formData.append("seminar-image", imageFile);
  return formData;
};

export async function getSeminars() {
  const response = await axiosInstance.get("/api/seminars");
  return unwrap(response);
}

export async function getSeminarById(id) {
  const response = await axiosInstance.get(`/api/seminars/${id}`);
  return unwrap(response);
}

export async function createSeminar(payload, imageFile) {
  const response = await axiosInstance.post("/api/seminars", toFormData(payload, imageFile), {
    params: authParams(),
  });
  return unwrap(response);
}

export async function updateSeminar(id, payload, imageFile) {
  const response = await axiosInstance.put(`/api/seminars/${id}`, toFormData(payload, imageFile), {
    params: authParams(),
  });
  return unwrap(response);
}

export async function deleteSeminar(id) {
  const response = await axiosInstance.delete(`/api/seminars/${id}`, { params: authParams() });
  return unwrap(response);
}

// Toggles only `active`. The record is re-fetched and sent back unchanged (including the
// current image URL, otherwise the backend would delete the stored image).
export async function updateSeminarStatus(id, active) {
  const seminar = await getSeminarById(id);
  if (!seminar || typeof seminar !== "object") throw new Error("Could not load the seminar to update.");
  if (!seminar.locationId) {
    throw new Error("This seminar has no location. Open it and edit it to change the status.");
  }
  const form = formFromSeminar({ ...seminar, seminarTime: normalizeTime(seminar.seminarTime) });
  const payload = buildSeminarPayload(
    { ...form, locationId: String(seminar.locationId), active },
    seminar.imageS3Url || ""
  );
  return updateSeminar(id, payload, null);
}

// ---------------------------------------------------------------------------
// Seminar registrations = form submissions of type SEMINAR (AbroadFormSubmissionController)
//   GET    /form-submission?formType=SEMINAR&role&email
//   POST   /form-submission                 (public endpoint, formType + seminarId required)
//   PUT    /form-submission/{id}            (only non-null fields are applied)
//   DELETE /form-submission/{id}
// ---------------------------------------------------------------------------

export async function getSeminarRegistrations() {
  const response = await axiosInstance.get("/form-submission", {
    params: { formType: "SEMINAR", ...authParams() },
  });
  return unwrap(response);
}

export async function createSeminarRegistration({ seminarId, name, email, phoneNumber, remark, status }) {
  const { role, email: createdByEmail } = authParams();
  const branchCode = sessionStorage.getItem("branchCode") || undefined;
  const response = await axiosInstance.post("/form-submission", {
    formType: "SEMINAR",
    seminarId: Number(seminarId),
    name,
    email: email || undefined,
    phoneNumber,
    remark: remark || undefined,
    status: status || undefined,
    createdByEmail,
    role,
    branchCode,
  });
  return unwrap(response);
}

export async function updateSeminarRegistration(id, { status, remark }) {
  const response = await axiosInstance.put(
    `/form-submission/${id}`,
    { status, remark },
    { params: authParams() }
  );
  return unwrap(response);
}

export async function deleteSeminarRegistration(id) {
  const response = await axiosInstance.delete(`/form-submission/${id}`, { params: authParams() });
  return unwrap(response);
}
