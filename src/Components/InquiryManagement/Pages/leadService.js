import axiosInstance from '../../Common/axiosConfig';

// Create Lead
export const createLead = async (lead, continentId, countryId, courseId) => {
  const formData = new FormData();
  formData.append('lead', JSON.stringify(lead));
  if (continentId) formData.append('continentId', continentId);
  if (countryId) formData.append('countryId', countryId);
  if (courseId) formData.append('courseId', courseId);
  const response = await axiosInstance.post('/createLead', formData);
  return response.data;
};

// Get All Leads
export const getAllLeads = async (role, email) => {
  const response = await axiosInstance.get('/getAllLeads', { params: { role, email } });
  return response.data;
};

// Get Lead By ID
export const getLeadById = async (id, role, email) => {
  const response = await axiosInstance.get(`/getLeadById/${id}`, { params: { role, email } });
  return response.data;
};

// Update Lead
export const updateLead = async (id, lead, continentId, countryId, courseId, role, email) => {
  const formData = new FormData();
  formData.append('lead', JSON.stringify(lead));
  if (continentId) formData.append('continentId', continentId);
  if (countryId) formData.append('countryId', countryId);
  if (courseId) formData.append('courseId', courseId);
  formData.append('role', role);
  formData.append('email', email);
  const response = await axiosInstance.put(`/updateLead/${id}`, formData);
  return response.data;
};

// Delete Lead
export const deleteLead = async (id, role, email) => {
  const response = await axiosInstance.delete(`/deleteLead/${id}`, { params: { role, email } });
  return response.data;
};

// Add Lead Visit (Follow Up)
export const addLeadVisit = async (enquiry_id, remark, status, visitCount, role, email) => {
  const response = await axiosInstance.post(`/addLeadVisit/${enquiry_id}`, null, {
    params: { role, email, remark, status, visitCount },
  });
  return response.data;
};

// Get All Visits
export const getAllVisits = async (role, email) => {
  const response = await axiosInstance.get('/getAllVisits', { params: { role, email } });
  return response.data;
};

// Get Visit By ID
export const getVisitById = async (id, role, email) => {
  const response = await axiosInstance.get(`/getVisitById/${id}`, { params: { role, email } });
  return response.data;
};

// Delete Visit
export const deleteVisit = async (id, role, email) => {
  const response = await axiosInstance.delete(`/deleteVisit/${id}`, { params: { role, email } });
  return response.data;
};

// Get Visits By Lead ID
export const getVisitsByLeadId = async (enquiry_id, role, email) => {
  const response = await axiosInstance.get(`/getVisitByLeadId/${enquiry_id}`, { params: { role, email } });
  return response.data;
};