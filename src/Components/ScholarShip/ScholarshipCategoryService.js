import axiosInstance from "../Common/axiosConfig";
import { cachedGet, refApi, refKey } from "./referenceCache";

// Helper function to get auth params
const getAuthParams = () => ({
  role: sessionStorage.getItem("role") || "staff",
  email: sessionStorage.getItem("email") || "",
});

// Create Category
export const createScholarshipCategory = async (data) => {
  return refApi
    .post("/Categorycreate", data)
    .then((res) => res.data);
};

// Get All Categories
export const getAllScholarshipCategories = async () => {
  const { role, email } = getAuthParams();
  return cachedGet(refKey("/CategorygetAll", role, email), () =>
    axiosInstance
      .get("/CategorygetAll")
      .then((res) => res.data)
  );
};

// Get Category By ID
export const getScholarshipCategoryById = async (id) => {
  return axiosInstance
    .get(`/CategorygetById/${id}`)
    .then((res) => res.data);
};

// Update Category
export const updateScholarshipCategory = async (id, data) => {
  return refApi
    .put(`/Categoryupdate/${id}`, data)
    .then((res) => res.data);
};

// Delete Category
export const deleteScholarshipCategory = async (id) => {
  return refApi
    .delete(`/Categorydelete/${id}`)
    .then((res) => res.data);
};
