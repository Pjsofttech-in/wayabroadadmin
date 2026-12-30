import axiosInstance from "../Common/axiosConfig";
import { cachedGet, refApi, refKey } from "./referenceCache";

// Helper function to get auth params
const getAuthParams = () => ({
  role: sessionStorage.getItem("role") || "staff",
  email: sessionStorage.getItem("email") || "",
});

// ================== SCHOLARSHIP FOR CRUD ==================

// Create ScholarshipFor
export const createScholarshipFor = async (data) => {
  const response = await refApi.post("/createScholarshipFor", data);

  return response.data;
};

// Get All ScholarshipFor
export const getAllScholarshipFor = async () => {
  const { role, email } = getAuthParams();

  return cachedGet(refKey("/GetByAllScholarshipFor", role, email), async () => {
    const response = await axiosInstance.get("/GetByAllScholarshipFor");
    return response.data;
  });
};

// Get ScholarshipFor By ID
export const getScholarshipForById = async (id) => {
  const response = await axiosInstance.get(`/GetByIdScholarshipFor/${id}`);

  return response.data;
};

// Update ScholarshipFor
export const updateScholarshipFor = async (id, data) => {
  const response = await refApi.put(`/UpdateScholarshipFor/${id}`, data);

  return response.data;
};

// Delete ScholarshipFor
export const deleteScholarshipFor = async (id) => {
  const response = await refApi.delete(`/deleteScholarship/${id}`);

  return response.data;
};
