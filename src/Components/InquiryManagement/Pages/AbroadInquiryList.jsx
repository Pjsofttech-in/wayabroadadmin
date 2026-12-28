import React, { useEffect, useMemo, useState } from "react";
import { Table, message, Form } from "antd";
import {
  getAllEnquiries,
  getEnquiryRecords,
  filterEnquiriesByBranchCode,
  deleteEnquiry,
  updateEnquiry,
} from "./AbroadInquiryService";
import InquiryDetailsModal from "./InquiryDetailsModal";
import InquiryFilter from "./InquiryFilter";
import Box from "@mui/material/Box";
import { Alert, Button } from "@mui/material";
import { InquiryInfoDailog } from "./InquiryInfoDailog";
import "../../Common/Design.css";
import "./InquiryManagementFont.css";

export default function AbroadInquiryList() {
  const role = sessionStorage.getItem("role");
  const [allFilteredData, setAllFilteredData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [form] = Form.useForm();
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 25,
    total: 0,
    showSizeChanger: true,
    pageSizeOptions: ['25', '50', '100', '500', '1000']
  });
  const [filters, setFilters] = useState({
    country: null,
    city: null,
    university: null,
    college: null,
    stream: null,
    branchCode: null,
    course: null,
    hasPassport: null,
    year: null,
    applyFor: null,
    staffName: null,
    status: null
  });
  
  const [search, setSearch] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [staffOptions, setStaffOptions] = useState([]);
  const [loadingStaff, setLoadingStaff] = useState(false);

  // A single source of truth: the role-scoped enquiry collection returned by the
  // existing endpoint. Never overwrite the table from a second filtering request.
  const normalize = (value) => String(value ?? '').trim().toLowerCase();
  const normalizeStatus = (value) => normalize(value).replace(/[\s_-]/g, '');
  const matches = (record, keys, value) => !value || keys.some((key) =>
    normalize(record?.[key]) === normalize(value)
  );

  const branchFilteredData = useMemo(
    () => filterEnquiriesByBranchCode(allFilteredData, role, filters.branchCode),
    [allFilteredData, filters.branchCode, role],
  );

  const matchingData = useMemo(() => {
    const term = normalize(search);
    return branchFilteredData.filter((item) => {
      if (term && ![item.name, item.email, item.phone_no].some((value) => normalize(value).includes(term))) return false;
      if (!matches(item, ['country'], filters.country)) return false;
      if (!matches(item, ['city'], filters.city)) return false;
      if (!matches(item, ['university'], filters.university)) return false;
      if (!matches(item, ['collage', 'college'], filters.college)) return false;
      if (!matches(item, ['stream'], filters.stream)) return false;
      if (!matches(item, ['course', 'courseName'], filters.course)) return false;
      if (!matches(item, ['passoutYear', 'year'], filters.year)) return false;
      if (!matches(item, ['applyFor'], filters.applyFor)) return false;
      if (!matches(item, ['staffName', 'staff_email', 'staffEmail', 'createdByEmail'], filters.staffName)) return false;
      if (filters.hasPassport) {
        const passportValue = item?.hasPassport;
        const passportNormalized = normalize(passportValue);
        const hasPassport = passportValue === true || ['yes', 'true', '1'].includes(passportNormalized);
        const passportMatches = filters.hasPassport === 'Yes' ? hasPassport : !hasPassport;
        if (passportValue === undefined || passportValue === null || passportNormalized === '') return false;
        if (!passportMatches) return false;
      }
      if (filters.status && normalizeStatus(item.status) !== normalizeStatus(filters.status)) return false;
      return true;
    });
  }, [branchFilteredData, filters, search]);

  const handleFiltersChange = (nextFilters) => {
    if (nextFilters.branchCode !== filters.branchCode) {
      setPagination((previous) => ({ ...previous, current: 1 }));
    }
    setFilters(nextFilters);
  };

  const handleTableChange = (nextPagination) => {
    setPagination((previous) => ({ ...previous, current: nextPagination.current, pageSize: nextPagination.pageSize }));
  };

  const fetchInquiries = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const role = sessionStorage.getItem('role');
      const email = sessionStorage.getItem('email');
      if (!role || (role === 'superAdmin' && !email)) {
        setLoadError({
          message: 'Authentication data missing. Please login again.',
          retryable: false,
        });
        setAllFilteredData([]);
        return;
      }
      const branchCode = role === 'superAdmin'
        ? undefined
        : String(sessionStorage.getItem('branchCode') || '').trim();
      if (role !== 'superAdmin' &&
          (!branchCode || branchCode.toLowerCase() === 'all')) {
        setLoadError({
          message: 'No branch is assigned to this account',
          retryable: false,
        });
        setAllFilteredData([]);
        return;
      }

      const result = await getAllEnquiries(role, email, branchCode);
      const records = getEnquiryRecords(result);
      setAllFilteredData(records);
      if (!Array.isArray(result) && Array.isArray(result?.content) &&
          Number(result.totalElements) > records.length) {
        console.warn('Inquiry API returned a partial page. Client-side filters and totals cover only returned records.');
      }
    } catch (error) {
      const responseData = error?.response?.data;
      setLoadError({
        message:
          (typeof responseData === 'string' && responseData) ||
          responseData?.message ||
          responseData?.error ||
          responseData?.detail ||
          error?.message ||
          'Failed to fetch inquiries',
        retryable: error?.code !== 'BRANCH_CODE_REQUIRED',
      });
      setAllFilteredData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPagination((prev) => ({ ...prev, current: 1, total: matchingData.length }));
  }, [matchingData]);

  useEffect(() => {
    fetchInquiries();
    // Load the role-scoped collection once; the superAdmin branch filter is client-side.
  }, []);

  useEffect(() => {
    const fetchStaffOptions = async () => {
      setLoadingStaff(true);
      try {
        const role = sessionStorage.getItem("role");
        const branchCodeToUse = role === 'superAdmin'
          ? filters.branchCode || undefined
          : String(sessionStorage.getItem('branchCode') || '').trim();
        if (role !== 'superAdmin' &&
            (!branchCodeToUse || branchCodeToUse.toLowerCase() === 'all')) {
          setStaffOptions([]);
          return;
        }
        const { getAllStaff } = await import("../../Branch/StaffService");
        const staffList = await getAllStaff(branchCodeToUse);
        const options = Array.isArray(staffList)
          ? staffList.map((staff) => ({
              id: staff.id,
              name: staff.staffName || staff.name || staff.fullName || "",
              email: staff.staffEmail || staff.email,
              branchCode: staff.branchCode
            }))
          : [];
        setStaffOptions(options);
      } catch (error) {
        console.error('Failed to fetch staff options:', error);
        setStaffOptions([]);
      } finally {
        setLoadingStaff(false);
      }
    };

    fetchStaffOptions();
  }, [filters.branchCode]);

  const handleNameClick = (record) => {
    setSelectedInquiry(record);
    setDetailsModalVisible(true);
    setIsEditing(false);
    form.setFieldsValue(record);
  };

  const handleEditClick = (record) => {
    setSelectedInquiry(record);
    setShowEditModal(true);
    setIsEditing(true);
    form.setFieldsValue(record);
  };

  const handleEditModalClose = () => {
    setShowEditModal(false);
    setIsEditing(false);
  };

  const handleDetailsUpdate = async (values) => {
    const role = sessionStorage.getItem("role");
    const email = sessionStorage.getItem("email");

    await updateEnquiry(selectedInquiry.id, values, null, role, email);

    setAllFilteredData(prev =>
      prev.map(item =>
        item.id === selectedInquiry.id ? { ...item, ...values } : item
      )
    );

    setDetailsModalVisible(false);
    setSelectedInquiry(prev => ({
      ...prev,
      ...values
    }));
    setIsEditing(false);
  };

  const handleDetailsDelete = async () => {
    const role = sessionStorage.getItem("role");
    const email = sessionStorage.getItem("email");
    if (role === 'staff') {
      message.error('Staff cannot delete inquiries');
      return;
    }

    try {
      await deleteEnquiry(selectedInquiry.id, role, email);
      message.success("Enquiry deleted");
      setDetailsModalVisible(false);
      setSelectedInquiry(null);
      setIsEditing(false);
      fetchInquiries();
    } catch {
      message.error("Delete failed");
    }
  };

  // Follow-up saves the status; keep the local inquiry views in sync without another write.
  const handleStatusChange = (newStatus) => {
    if (!selectedInquiry) return;
    const updatedInquiry = { ...selectedInquiry, status: newStatus };
    setAllFilteredData((previous) => previous.map((item) =>
      item.id === selectedInquiry.id ? updatedInquiry : item
    ));
    setSelectedInquiry(updatedInquiry);
  };

  // Helper function to get unique values from an array of objects by key
  const getUnique = (data, key) => {
    if (!Array.isArray(data)) return [];

    const values = data
      .map(item => {
        // Handle nested properties if needed
        const keys = key.split('.');
        let value = item;
        for (const k of keys) {
          value = value ? value[k] : null;
          if (value === undefined || value === null) break;
        }
        return value;
      })
      .filter(value => value !== undefined && value !== null && value !== '');

    // Remove duplicates and return
    return [...new Set(values)];
  };


  const isCreatedBySuperAdmin = (record) => {
    const role = normalize(record.role);
    if (role) return role === 'superadmin';

    const createdByEmail = String(record.createdByEmail || '').trim();
    const branchCode = String(record.branchCode || '').trim();
    return Boolean(createdByEmail && !branchCode);
  };

  // Helper function to get staff name from email
  const getStaffNameFromEmail = (record) => {
    const staffName = String(record.staffName || '').trim();
    if (staffName && !staffName.includes('@')) {
      return staffName;
    }

    const emailToCheck = staffName || record.staff_email || record.staffEmail || record.createdByEmail;
    if (!emailToCheck) return '-';

    const staff = staffOptions.find((option) =>
      normalize(option.email) === normalize(emailToCheck)
    );
    const matchedName = String(staff?.name || '').trim();

    if (matchedName && !matchedName.includes('@')) return matchedName;

    return isCreatedBySuperAdmin(record) ? 'Admin' : '-';
  };

  const columns = [
    // 1. Name
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      fixed: "left",
      width: 190,
      render: (_, record) => (
        <a
          className="inquiry-name-link"
          onClick={() => handleNameClick(record)}
        >
          {record.name || "-"}
        </a>
      ),
    },

    // 2. Phone
    {
      title: "Phone",
      dataIndex: "phone_no",
      key: "phone_no",
      width: 130,
      render: (value) => value ?? "-",
    },

    // 3. Email
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      width: 220,
      render: (value) => value || "-",
    },

    // 4. Inquiry Date
    {
      title: "Inquiry Date",
      dataIndex: "enquiry_date",
      key: "enquiry_date",
      width: 145,
      render: (value) => value || "-",
    },

    // 5. Apply For
    {
      title: "Apply For",
      dataIndex: "applyFor",
      key: "applyFor",
      width: 145,
      render: (value) => value || "-",
    },

    // 6. Stream
    {
      title: "Stream",
      dataIndex: "stream",
      key: "stream",
      width: 135,
      render: (value) => value || "-",
    },

    // 7. Course
    {
      title: "Course",
      dataIndex: "courseName",
      key: "courseName",
      width: 165,
      render: (value, record) => value || record.course || "-",
    },

    // 8. Country
    {
      title: "Country",
      dataIndex: "country",
      key: "country",
      width: 150,
      render: (value) => value || "-",
    },

    // 9. University
    {
      title: "University",
      dataIndex: "university",
      key: "university",
      width: 200,
      render: (value) => value || "-",
    },

    // 10. Status — moved into the former Staff Name column position
    { 
      title: "Status", 
      dataIndex: "status", 
      key: "status",
      width: 190,
      render: (_, record) => {
        const statusConfig = {
          'pending': { color: '#2f8062', text: 'INTERESTED' },
          'approved': { color: '#bd6262', text: 'NOT INTERESTED' },
          'connecting': { color: '#b77b38', text: 'CONNECTING' },
          'ringing': { color: '#d6a600', text: 'RINGING / SWITCH OFF' },
          'callback': { color: '#478d79', text: 'CALL BACK' },
          'call_back': { color: '#478d79', text: 'CALL BACK' },
          'call-back': { color: '#478d79', text: 'CALL BACK' },
          'success': { color: '#52c41a', text: 'SUCCESS' },
          'not_interested': { color: '#bd6262', text: 'NOT INTERESTED' },
          'notInterested': { color: '#bd6262', text: 'NOT INTERESTED' },
          'Interested': { color: '#2f8062', text: 'INTERESTED' },
          'contacted': { color: '#722ed1', text: 'CONTACTED' },
          'follow_up': { color: '#fa8c16', text: 'FOLLOW UP' },
          'converted': { color: '#13c2c2', text: 'CONVERTED' },
          'office_visit': { color: '#8565a7', text: 'OFFICE VISIT' },
          'processing': { color: '#4779ad', text: 'PROCESSING' },
          'application': { color: '#a65c77', text: 'APPLICATION' },
          'CNI': { color: '#947a91', text: 'CNI' }
          
        };

        const normalizedStatus = record.status 
          ? String(record.status).trim().toLowerCase().replace(/[\s-]+/g, '_')
          : 'pending';
          
        const config = statusConfig[normalizedStatus] || { 
          color: '#d9d9d9', 
          text: (record.status || 'PENDING').toUpperCase()
        };

        return (
          <span
            className="inquiry-status-chip"
            style={{
              backgroundColor: `${config.color}18`,
              borderColor: `${config.color}66`,
              color: config.color,
            }}
          >
            {config.text}
          </span>
        );
      }
    },

    // 11. Remark — moved into the former Branch column position
    {
      title: "Remark",
      dataIndex: "remark",
      key: "remark",
      width: 240,
      render: (value) => value || "-",
    },

    // 12. Staff Name
    {
      title: "Staff Name",
      key: "staffName",
      width: 170,
      render: (_, record) => getStaffNameFromEmail(record) || "-"
    },

    // 13. Branch
    {
      title: "Branch",
      key: "branch",
      width: 120,
      render: (_, record) =>
        record.branchCode || (isCreatedBySuperAdmin(record) ? "Admin" : "-")
    },

    // 14. Year: intended study/travel year (API field: year), not passoutYear
    {
      title: "Year",
      dataIndex: "year",
      key: "year",
      width: 100,
      render: (value) => value || "-"
    }
  ];

  return (
    <div className="inquiry-management-page" style={{ paddingTop: 'clamp(12px, 1.25vw, 20px)' }}>
      <InquiryFilter
        filters={filters}
        onChange={handleFiltersChange}
        search={search}
        setSearch={setSearch}
        onFilterChange={() => {}}
        data={branchFilteredData}
        countries={getUnique(branchFilteredData, "country")}
        cities={getUnique(branchFilteredData, "city")}
        universities={getUnique(branchFilteredData, "university")}
        colleges={getUnique(branchFilteredData, "collage").concat(getUnique(branchFilteredData, "college")).filter((v, i, a) => a.indexOf(v) === i)}
        streams={getUnique(branchFilteredData, "stream")}
        courses={getUnique(branchFilteredData, "course").concat(getUnique(branchFilteredData, "courseName")).filter((v, i, a) => a.indexOf(v) === i)}
        role={role}
        email={sessionStorage.getItem("email")}
        years={getUnique(branchFilteredData, "passoutYear").concat(getUnique(branchFilteredData, "year")).filter((v, i, a) => a.indexOf(v) === i)}
        staffOptions={staffOptions}
        loadingStaff={loadingStaff}
      />
      {loadError && (
        <Alert
          severity={loadError.retryable ? "error" : "warning"}
          sx={{ mb: 1.5 }}
          action={
            loadError.retryable ? (
              <Button
                color="inherit"
                size="small"
                onClick={fetchInquiries}
              >
                Retry
              </Button>
            ) : null
          }
        >
          {loadError.message}
        </Alert>
      )}
{/* Record count and filter match info */}
<div
  style={{
    margin: '16px 0',
    padding: '12px 16px',
    backgroundColor: '#fafafa',
    borderRadius: '8px',
    border: '1px solid #f0f0f0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    flexWrap: 'wrap',
  }}
>
  {/* Left side: Record count */}
  <div style={{ fontWeight: 500 }}>
    Showing{' '}
    {pagination.total === 0
      ? 0
      : (pagination.current - 1) * pagination.pageSize + 1}
    -
    {Math.min(
      pagination.current * pagination.pageSize,
      pagination.total
    )}{' '}
    of {pagination.total} records
  </div>

  {/* Right side: Rows per page */}
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
    }}
  >
    <span style={{ color: '#555', fontSize: 13 }}>
      Rows per page
    </span>

    <select
      aria-label="Rows per page"
      value={pagination.pageSize}
      onChange={(event) =>
        handleTableChange({
          current: 1,
          pageSize: Number(event.target.value),
        })
      }
      style={{
        padding: '5px 8px',
        border: '1px solid #d9d9d9',
        borderRadius: 4,
        background: '#fff',
      }}
    >
      {pagination.pageSizeOptions.map((size) => (
        <option key={size} value={size}>
          {size}
        </option>
      ))}
    </select>
  </div>
</div>
      
      <div className="way-inquiry-table" style={{ width: '100%', minWidth: 0, maxWidth: '100%', overflowX: 'auto' }}><Table
        columns={columns}
        dataSource={matchingData}
        rowKey="id"
        pagination={{
          ...pagination,
          showSizeChanger: false,
          pageSizeOptions: ['25', '50', '100', '500', '1000'],
          showTotal: (total, range) => `Showing ${range[0]}-${range[1]} of ${total} items`
        }}
        loading={loading}
        onChange={handleTableChange}
        scroll={{ x: "max-content" }}
        bordered
        size="middle"
        locale={{
          emptyText: 'No data found'
        }}
    />
    </div>
    <InquiryInfoDailog
      open={detailsModalVisible}
      onClose={() => { setDetailsModalVisible(false); setSelectedInquiry(null); setIsEditing(false); }}
      inquiry={selectedInquiry}
      isEditing={false}
      setIsEditing={setIsEditing}
      onEdit={() => handleEditClick(selectedInquiry)}
      onUpdate={handleDetailsUpdate}
      onDelete={handleDetailsDelete}
      onStatusChange={handleStatusChange} // Pass the handler to the modal
      onRefresh={fetchInquiries}
    />
    <InquiryDetailsModal
      visible={showEditModal}
      onClose={handleEditModalClose}
      inquiry={selectedInquiry}
      form={form}
      isEditing={isEditing}
      setIsEditing={setIsEditing}
      onUpdate={handleDetailsUpdate}
      onDelete={sessionStorage.getItem('role') === 'staff' ? undefined : handleDetailsDelete}
    />

      <style>{`
        .way-inquiry-table .ant-table-thead > tr > th { background: #f7f9fc; color: #334155; font-weight: 650; border-bottom: 1px solid #dce3eb; }
        .way-inquiry-table .ant-table-tbody > tr > td { border-bottom-color: #edf0f4; }
        .way-inquiry-table .ant-table-tbody > tr:hover > td { background: #f8fbff !important; }
        .way-inquiry-table { width: 100%; min-width: 0; max-width: 100%; overflow-x: auto; overflow-y: hidden; overscroll-behavior-x: contain; -webkit-overflow-scrolling: touch; }
        .way-inquiry-table .ant-table-wrapper, .way-inquiry-table .ant-spin-nested-loading { min-width: 0; }
        .way-inquiry-table .ant-table { border-radius: 8px; overflow: hidden; }
        .way-inquiry-table .ant-table-cell { overflow-wrap: anywhere; }
        .way-inquiry-table .ant-table-cell-fix-left { background: #fff; }
        .way-inquiry-table .ant-table-thead .ant-table-cell-fix-left { background: #f7f9fc; }
        .way-inquiry-table .ant-table-tbody > tr:hover > .ant-table-cell-fix-left { background: #f8fbff !important; }
        .way-inquiry-table .inquiry-name-link { color: #1769aa; font-weight: 600; text-decoration: none; }
        .way-inquiry-table .inquiry-name-link:hover { text-decoration: underline; }
        .way-inquiry-table .inquiry-status-chip { display: inline-block; max-width: 100%; padding: 3px 9px; border: 1px solid; border-radius: 999px; font-size: 11px; font-weight: 650; line-height: 1.4; letter-spacing: 0.02em; text-align: center; overflow-wrap: anywhere; }
        .way-inquiry-table .ant-pagination { display: flex; flex-wrap: wrap; gap: 6px; }
        @media (max-width: 600px) {
          .way-inquiry-table .ant-table { font-size: 12px; }
          .way-inquiry-table .ant-table-cell { padding: 8px 10px; }
        }
      `}</style>
    </div>
  );
}