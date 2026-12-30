import axiosInstance from "../Common/axiosConfig";
import { cachedGet, refApi, refKey } from "./referenceCache";

const getAuthParams = () => ({
  role: sessionStorage.getItem("role") || "staff",
  email: sessionStorage.getItem("email") || "",
});

// ================== SCHOLARSHIP TYPE CRUD ==================

// Create ScholarshipType
export const createScholarshipType = async (data) => {
  const response = await refApi.post("/createScholarshipType", data);

  return response.data;
};

// Get All ScholarshipTypes
export const getAllScholarshipType = async () => {
  const { role, email } = getAuthParams();

  return cachedGet(refKey("/getAllScholarshipType", role, email), async () => {
    const response = await axiosInstance.get("/getAllScholarshipType");
    return response.data;
  });
};

// Get ScholarshipType By ID
export const getScholarshipTypeById = async (id) => {
  const response = await axiosInstance.get(`/getByIdScholarshipType/${id}`);

  return response.data;
};

// Update ScholarshipType
export const updateScholarshipType = async (id, data) => {
  const response = await refApi.put(`/updateScholarshipType/${id}`, data);

  return response.data;
};

// Delete ScholarshipType
export const deleteScholarshipType = async (id) => {
  const response = await refApi.delete(`/deleteScholarshiptype/${id}`);

  return response.data;
};
