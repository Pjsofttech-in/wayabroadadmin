import React, { useEffect, useState, useMemo } from "react";
import { Table, message } from "antd";
import {
  Typography,
  Box,
  CircularProgress,
  Button,
  Link,
  Paper,
  FormControl,
  InputLabel,
  MenuItem,
  Select
} from "@mui/material";
import { getAllAdmissionForms, getAdmissionFormsByBranch, getApplicationStatusCounts } from './AbroadApplicationService';
import { getAssignedStaffValue, loadScopedApplications } from './applicationScope';
import ApplicationEditDialog from './ApplicationEditDialog';
import ApplicationFilter from './ApplicationFilter';

const ApplicationList = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [editingApplication, setEditingApplication] = useState(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [statusCounts, setStatusCounts] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const assignedStaffOptions = useMemo(() => {
    const uniqueStaff = new Map();
    applications.forEach(app => {
      const name = String(app.assignedStaffName || '').trim();
      const email = String(app.assignedStaffEmail || '').trim();
      const value = name || email;
      if (value) uniqueStaff.set(value, value);
    });
    return Array.from(uniqueStaff.entries()).map(([id, name]) => ({ id, name }));
  }, [applications]);
  
  // Filter state
  const [filters, setFilters] = useState({
    country: '',
    university: '',
    status: '',
    search: '',
    assignedStaff: ''
  });
  
  // Extract unique countries and universities for filter options
  const countries = useMemo(() => {
    const uniqueCountries = new Set();
    applications.forEach(app => app.country && uniqueCountries.add(app.country));
    return Array.from(uniqueCountries).sort();
  }, [applications]);
  
  const universities = useMemo(() => {
    const uniqueUnis = new Set();
    applications.forEach(app => app.university && uniqueUnis.add(app.university));
    return Array.from(uniqueUnis).sort();
  }, [applications]);

  const fetchApplications = async (branchCode = selectedBranch) => {
    try {
      setLoading(true);

      const role = sessionStorage.getItem('role');
      const ownBranch = sessionStorage.getItem('branchCode');
      const ownEmail = sessionStorage.getItem('email');
      const data = await loadScopedApplications(
        { role, branchCode: ownBranch, email: ownEmail },
        {
          getAll: getAllAdmissionForms,
          getByBranch: getAdmissionFormsByBranch
        }
      );

      let filteredData = data;
      if (role === 'branch' && ownBranch) {
        filteredData = data.filter(app => app.branchCode === ownBranch);
      } else if (role === 'staff') {
        filteredData = data;
      } else if (role === 'superAdmin' && branchCode) {
        filteredData = data.filter(app => app.branchCode === branchCode);
      }

      setApplications(filteredData);
    } catch {
      message.error("Failed to load applications");
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchBranches = async () => {
    try {
      const role = sessionStorage.getItem("role");
      const ownBranch = sessionStorage.getItem("branchCode");

      if (role === 'superAdmin') {
        await fetchApplications();
      } else if (role === 'branch' && ownBranch) {
        setSelectedBranch(ownBranch);
        await fetchApplications(ownBranch);
      } else if (role === 'staff') {
        setSelectedBranch(ownBranch || '');
        await fetchApplications();
      } else {
        setApplications([]);
      }
    } catch {
      message.error("Failed to load branches");
      await fetchApplications(); // Still try to load applications
    }
  };

  useEffect(() => {
    fetchBranches();
    fetchStatusCounts();
  }, []);

  // Handle branch change
  const fetchStatusCounts = async (branchCode = selectedBranch) => {
    try {
      setStatusLoading(true);
      const role = sessionStorage.getItem('role') || '';
      const userBranch = sessionStorage.getItem('branchCode') || '';

      let counts;

      if (role === 'superAdmin') {
        if (branchCode) {
          counts = await getApplicationStatusCounts(branchCode);
        } else {
          counts = await getApplicationStatusCounts();
        }
      } else if (role === 'branch' && userBranch) {
        const applications = await getAdmissionFormsByBranch(userBranch);
        const statusCounts = (Array.isArray(applications) ? applications : []).reduce(
          (result, application) => {
            const status = String(application?.status || '').trim();
            if (status) result[status] = (result[status] || 0) + 1;
            return result;
          },
          {}
        );
        counts = {
          statusCounts,
          total: Object.values(statusCounts).reduce((sum, count) => sum + count, 0)
        };
      } else if (role === 'staff' && userBranch) {
        const applications = await getAdmissionFormsByBranch(userBranch);
        const statusCounts = (Array.isArray(applications) ? applications : []).reduce(
          (result, application) => {
            const status = String(application?.status || '').trim();
            if (status) result[status] = (result[status] || 0) + 1;
            return result;
          },
          {}
        );
        counts = {
          statusCounts,
          total: Object.values(statusCounts).reduce((sum, count) => sum + count, 0)
        };
      } else {
        counts = { statusCounts: {}, total: 0 };
      }
      
      setStatusCounts(counts);
    } catch (error) {
      console.error('Error fetching status counts:', error);
      message.error('Failed to load status counts');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleEditClick = (e, application) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingApplication(application);
    setIsEditDialogOpen(true);
  };

  const handleSaveApplication = async () => {
    try {
      await fetchApplications(selectedBranch);
      await fetchStatusCounts();
      message.success('Application updated successfully');
      return true;
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to update application');
      return false;
    }
  };

  const handleDeleteApplication = async (applicationId) => {
    try {
      // Remove the deleted application from the local state
      setApplications(prev => prev.filter(app => app.id !== applicationId));
      message.success('Application deleted successfully');
      return true;
    } catch (error) {
      console.error('Error handling delete:', error);
      message.error('Failed to update application list');
      return false;
    }
  };

  // Define table columns for admission forms with proper formatting and responsiveness
  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80,
      fixed: 'left',
    },
    {
      title: 'Full Name',
      dataIndex: 'fullName',
      key: 'fullName',
      fixed: 'left',
      width: 180,
      render: (_, record) => (
        <Link 
          component="button" 
          variant="body1"
          onClick={(e) => handleEditClick(e, record)}
          sx={{ textAlign: 'left', textTransform: 'none' }}
        >
          {record.fullName}
        </Link>
      ),
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      width: 200,
    },
    {
      title: 'Phone',
      dataIndex: 'phone',
      key: 'phone',
      width: 150,
    },
    {
      title: 'Alt Phone',
      dataIndex: 'alternatePhone',
      key: 'alternatePhone',
      width: 120,
    },
    {
      title: 'Gender',
      dataIndex: 'gender',
      key: 'gender',
      width: 100,
    },
    {
      title: 'DOB',
      dataIndex: 'dob',
      key: 'dob',
      width: 120,
      render: (dob) => dob ? new Date(dob).toLocaleDateString() : '-',
    },
    // Passport Information
    {
      title: 'Passport No',
      dataIndex: 'passportNo',
      key: 'passportNo',
      width: 150,
    },
    // Education Information
    {
      title: 'Course',
      dataIndex: 'course',
      key: 'course',
      width: 150,
    },
    {
      title: 'Stream',
      dataIndex: 'stream',
      key: 'stream',
      width: 120,
    },
    {
      title: 'Passout Year',
      dataIndex: 'passoutYear',
      key: 'passoutYear',
      width: 120,
    },
    {
      title: 'Percentage',
      dataIndex: 'percentage',
      key: 'percentage',
      width: 100,
    },
    // Application Details
    {
      title: 'Country',
      dataIndex: 'country',
      key: 'country',
      width: 120,
    },
    {
      title: 'University',
      dataIndex: 'university',
      key: 'university',
      width: 180,
    },
    {
      title: 'Intake',
      dataIndex: 'intake',
      key: 'intake',
      width: 100,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status) => (
        <span style={{
          color: status === 'approved' ? 'green' : 
                status === 'rejected' ? 'red' : 
                status === 'pending' ? 'orange' : 'inherit',
          fontWeight: '500'
        }}>
          {status?.charAt(0).toUpperCase() + status?.slice(1) || '-'}
        </span>
      ),
    },
    {
    },
    {
      title: 'Created By',
      dataIndex: 'createdByEmail',
      key: 'createdByEmail',
    },
    {
      title: 'Branch',
      dataIndex: 'branchCode',
      key: 'branchCode',
    },
    {
      title: 'Created Date',
      dataIndex: 'createdDateTime',
      key: 'createdDateTime',
      render: (date) => date ? new Date(date).toLocaleDateString() : '',
    },
  ];

  // Handle row click
  const handleRowClick = (record) => {
    setEditingApplication(record);
    setIsEditDialogOpen(true);
  };

  // Apply filters and sorting to applications
  const filteredApplications = useMemo(() => {
    // First filter the applications
    const filtered = applications.filter(app => {
      // Filter by branch
      if (selectedBranch && app.branchCode !== selectedBranch) return false;
      
      // Filter by country
      if (filters.country && app.country !== filters.country) return false;
      
      // Filter by university
      if (filters.university && app.university !== filters.university) return false;
      
      // Filter by status
      if (filters.status && app.status !== filters.status) return false;

      // The MASTER entity has no conductBy/conductedBy field.
      // Filter by the entity's assignedStaffName field, with email as fallback.
      if (filters.assignedStaff) {
        const assignedStaff = getAssignedStaffValue(app);
        if (assignedStaff !== filters.assignedStaff) return false;
      }
      
      // Search by name or email
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        if (!app.fullName?.toLowerCase().includes(searchLower) && 
            !app.email?.toLowerCase().includes(searchLower)) {
          return false;
        }
      }
      
      return true;
    });

    // Then sort by createdDateTime (newest first)
    return [...filtered].sort((a, b) => {
      const dateA = a.createdDateTime ? new Date(a.createdDateTime) : new Date(0);
      const dateB = b.createdDateTime ? new Date(b.createdDateTime) : new Date(0);
      return dateB - dateA; // Sort in descending order (newest first)
    });
  }, [applications, filters, selectedBranch]);
  
  const handleFilterChange = (filterName, value) => {
    setFilters(prev => ({
      ...prev,
      [filterName]: value
    }));
  };
  
  const resetFilters = () => {
    setFilters({
      country: '',
      university: '',
      status: '',
      search: '',
      assignedStaff: ''
    });
  };

  const statusConfig = {
    // Main application statuses
    'applied': { color: '#1890ff', text: 'Applied' },
    'visa_accepted': { color: '#52c41a', text: 'Visa Accepted' },
    'visa_rejected': { color: '#f5222d', text: 'Visa Rejected' },
    'passport_issued': { color: '#13c2c2', text: 'Passport Issued' },
    'passport_rejected': { color: '#f5222d', text: 'Passport Rejected' },
    'doc_incomplete': { color: '#faad14', text: 'Doc Incomplete' },
    'app_proceed': { color: '#722ed1', text: 'App Proceed' },
    'adm_completed': { color: '#237804', text: 'Adm Completed' },
  };
  
  // Helper function to get status config with fallback for unknown statuses
  const getStatusConfig = (status) => {
    // If status is in our config, return it
    if (statusConfig[status]) {
      return statusConfig[status];
    }
    
    // For any other status, return a default config
    return {
      color: '#d9d9d',
      text: status.split('_').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
      ).join(' ')
    };
  };

  const renderStatusCounts = () => {
    if (statusLoading) {
      return <CircularProgress size={24} />;
    }

    if (!statusCounts) return null;

    // Get all statuses from statusConfig
    const allStatuses = Object.keys(statusConfig);
    
    // Initialize all statuses with count 0 or their actual count
    const statusCountsWithZeros = allStatuses.reduce((acc, status) => ({
      ...acc,
      [status]: (statusCounts.statusCounts && statusCounts.statusCounts[status]) || 0
    }), {});

    // Get the actual total count of all applications from statusCounts
    const totalApplications = statusCounts.total || 0;

    // Create an array of status items including the total count
    const statusItems = [
      {
        status: 'Total',
        count: totalApplications,
        config: { color: '#1890ff', text: 'Total Applications' }
      },
      ...Object.entries(statusCountsWithZeros).map(([status, count]) => ({
        status,
        count: parseInt(count) || 0,
        config: statusConfig[status] || getStatusConfig(status)
      }))
    ];

    return (
      <Box sx={{ mb: 1.5, p: { xs: 1, sm: 1.25 }, border: '1px solid #e4e9ef', borderRadius: 1.5, bgcolor: '#fbfcfe' }}>
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 700, color: '#263548', fontSize: '0.76rem' }}>Application Overview</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 145px), 1fr))', gap: 0.75 }}>
          {statusItems.map(({ status, count, config }) => (
            <Box
              key={status}
              onClick={() => status !== 'Total' && handleFilterChange('status', status === 'all' ? '' : status)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                p: 0.9,
                borderRadius: '6px',
                bgcolor: '#fff',
                boxShadow: 'none',
                cursor: status === 'Total' ? 'default' : 'pointer',
                border: `1px solid ${filters.status === status ? config.color : '#e2e8f0'}`,
                '&:hover': { backgroundColor: `${config.color}0d`, borderColor: config.color },
                minWidth: 0,
                transition: 'box-shadow 0.2s ease, border-color 0.2s ease',
              }}
            >
              <Box
                sx={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  bgcolor: config.color,
                  flexShrink: 0,
                }}
              />
              <Box sx={{ flexGrow: 1, overflow: 'hidden' }}>
                <Typography 
                  variant="body2" 
                  noWrap 
                  sx={{ 
                    fontWeight: 500, 
                    color: 'text.secondary',
                    fontSize: '0.76rem'
                  }}
                >
                  {config.text}
                </Typography>
                <Typography 
                  variant="h6" 
                  sx={{ 
                    fontWeight: 'bold', 
                    color: config.color,
                    fontSize: '0.95rem',
                    lineHeight: 1.2
                  }}
                >
                  {count.toLocaleString()}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    );
  };

  return (
    <Box sx={{ width: '100%', minWidth: 0, pb: 2, boxSizing: 'border-box', color: '#172b4d' }}>
      
      {renderStatusCounts()}
      <ApplicationFilter
        filters={filters}
        onFilterChange={handleFilterChange}
        onReset={resetFilters}
        countries={countries}
        universities={universities}
        assignedStaff={assignedStaffOptions}
      />
      <Box sx={{ mt: 2, minWidth: 0, width: '100%', overflow: 'hidden', border: '1px solid #e2e8f0', borderRadius: 2, bgcolor: '#fff', '& .ant-table-wrapper': { maxWidth: '100%' }, '& .ant-table': { fontSize: 13 }, '& .ant-table-thead > tr > th': { background: '#f8fafc', color: '#183b56', fontWeight: 600, borderBottom: '1px solid #e2e8f0', padding: '12px 14px', whiteSpace: 'nowrap' }, '& .ant-table-tbody > tr > td': { padding: '11px 14px', borderBottom: '1px solid #edf1f5' }, '& .ant-table-tbody > tr:hover > td': { background: '#f7faff' }, '& .ant-pagination': { margin: '14px 16px' } }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 5 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Table
            columns={columns}
            dataSource={filteredApplications}
            rowKey="id"
            loading={loading}
            pagination={{ 
              pageSize: 25,
              position: ['bottomRight'],
              showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} applications`
            }}
            scroll={{ x: 'max-content' }}
            onRow={(record) => ({
              onClick: () => handleRowClick(record)
            })}
            rowClassName="cursor-pointer"
            style={{
              whiteSpace: 'nowrap',
              '--ant-table-white-space': 'nowrap',
              '--ant-table-thead-tr-th-white-space': 'nowrap',
              '--ant-table-tbody-tr-td-white-space': 'nowrap',
              width: '100%',
            }}
            components={{
              header: {
                cell: (props) => (
                  <th {...props} style={{ whiteSpace: 'nowrap', backgroundColor: '#f5f5f5' }} />
                )
              }
            }}
          />
        )}
      </Box>

      {/* Edit Application Dialog */}
      <ApplicationEditDialog
        open={isEditDialogOpen}
        onClose={() => {
          setIsEditDialogOpen(false);
          setEditingApplication(null);
        }}
        application={editingApplication}
        onEdit={handleSaveApplication}
        onDelete={handleDeleteApplication}
      />
    </Box>
  );
};

export default ApplicationList;
