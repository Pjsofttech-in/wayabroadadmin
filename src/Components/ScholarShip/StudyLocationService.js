import axiosInstance from "../Common/axiosConfig";
import { cachedGet, refApi, refKey } from "./referenceCache";

const getAuthParams = () => ({
  role: sessionStorage.getItem("role") || "staff",
  email: sessionStorage.getItem("email") || "",
});

// ================== STUDY LOCATION CRUD ==================

// Create Study Location
export const createStudyLocation = async (data) => {
  const response = await refApi.post("/createScholarshipStudyLocation", data);

  return response.data;
};

// Get All Study Locations
export const getAllStudyLocations = async () => {
  const { role, email } = getAuthParams();

  return cachedGet(refKey("/getAllScholarshipStudyLocation", role, email), async () => {
    const response = await axiosInstance.get("/getAllScholarshipStudyLocation");
    return response.data;
  });
};

// Get Study Location By ID
export const getStudyLocationById = async (id) => {
  const response = await axiosInstance.get(`/ScholarshipStudyLocation/${id}`);

  return response.data;
};

// Update Study Location
export const updateStudyLocation = async (id, data) => {
  const response = await refApi.put(`/ScholarshipStudyLocation/${id}`, data);

  return response.data;
};

// Delete Study Location
export const deleteStudyLocation = async (id) => {
  const response = await refApi.delete(`/ScholarshipStudyLocation/${id}`);

  return response.data;
};
