import axiosInstance from "../Common/axiosConfig";
import { cachedGet, refKey } from "./referenceCache";

// Helper function to get auth params
const getAuthParams = () => ({
  role: sessionStorage.getItem("role") || "staff",
  email: sessionStorage.getItem("email") || "",
});

// GET Study Location
export const getAllStudyLocation = async () => {
  const { role, email } = getAuthParams();
  return cachedGet(refKey("/getAllScholarshipStudyLocation", role, email), () =>
    axiosInstance
      .get("getAllScholarshipStudyLocation", { params: { role, email } })
      .then((res) => res.data)
  );
};

// GET Scholarship For
export const getAllScholarshipFor = async () => {
  const { role, email } = getAuthParams();
  return cachedGet(refKey("/GetByAllScholarshipFor", role, email), () =>
    axiosInstance
      .get("/GetByAllScholarshipFor", { params: { role, email } })
      .then((res) => res.data)
  );
};

// GET Scholarship Type
export const getAllScholarshipTypes = async () => {
  const { role, email } = getAuthParams();
  return cachedGet(refKey("/getAllScholarshipType", role, email), () =>
    axiosInstance
      .get("/getAllScholarshipType", { params: { role, email } })
      .then((res) => res.data)
  );
};

// GET Category
export const getAllScholarshipCategories = async () => {
  const { role, email } = getAuthParams();
  return cachedGet(refKey("/CategorygetAll", role, email), () =>
    axiosInstance
      .get("/CategorygetAll", { params: { role, email } })
      .then((res) => res.data)
  );
};
