import axiosInstance from "../Utils/axiosConfig";

// Get all branches
export const getAllBranches = async () => {
  const res = await axiosInstance.get(`/getAllBranches`);
  return res.data;
};

// The controller reads the branch as a form field named "branchDto".
const toForm = (branchData) => {
  const form = new FormData();
  form.append("branchDto", JSON.stringify(branchData));
  return form;
};

// Create branch
export const createBranch = async (branchData, superAdminEmail) => {
  const res = await axiosInstance.post(`/createBranch`, toForm(branchData), {
    params: { superAdminEmail },
  });
  return res.data;
};

// Update branch
export const updateBranch = async (id, branchData, adminEmail) => {
  const res = await axiosInstance.put(`/updateBranch/${id}`, toForm(branchData), {
    params: { role: "ADMIN", email: adminEmail },
  });
  return res.data;
};

// Delete branch
export const deleteBranch = async (id, superAdminEmail) => {
  const res = await axiosInstance.delete(`/deleteBranch/${id}`, {
    params: { superAdminEmail },
  });
  return res.data;
};
