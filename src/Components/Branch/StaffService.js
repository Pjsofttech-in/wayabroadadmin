import axiosInstance from "../Utils/axiosConfig";


export const createStaff = async (staffData, branchEmail) => {
  try {
    const response = await axiosInstance.post(`/createStaff`, staffData, {
      params: { branchEmail }
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

export const getStaffById = async (id) => {
  try {
    const response = await axiosInstance.get(`/getStaffById/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

export const getAllStaff = async (branchCode) => {
  const requiredBranchCode = String(branchCode ?? '').trim();
  const isSuperAdminRequestingAll =
    sessionStorage.getItem('role') === 'superAdmin' &&
    (!requiredBranchCode || requiredBranchCode.toLowerCase() === 'all');

  if (
    !isSuperAdminRequestingAll &&
    (!requiredBranchCode || requiredBranchCode.toLowerCase() === 'all')
  ) {
    throw new Error('Branch code is required to load staff');
  }

  try {
    const response = isSuperAdminRequestingAll
      ? await axiosInstance.get('/getAllStaff')
      : await axiosInstance.get('/getAllStaffWithBranchCode', {
          params: { branchCode: requiredBranchCode },
        });
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

export const updateStaff = async (id, staffData, branchEmail) => {
  try {
    const response = await axiosInstance.put(`/updateStaff/${id}`, staffData, {
      params: { branchEmail }
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

export const deleteStaff = async (id, branchEmail) => {
  try {
    await axiosInstance.delete(`/deleteStaff/${id}`, {
      params: { branchEmail }
    });
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

export const getStaffPermissions = async (email) => {
  try {
    const response = await axiosInstance.get(`/permissionForStaff`, {
      params: { staffEmail: email }
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};
