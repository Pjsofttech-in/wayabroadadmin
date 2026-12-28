import React, { useEffect, useState } from "react";
import {
  Grid,
  TextField,
  MenuItem,
  CircularProgress,
  Box,
  Button,
  Chip,
  Collapse,
  Typography,
} from "@mui/material";
import { getBranchCodeNameMap } from "../../AllLogin/LoginService";
import { getAllStaff } from "../../Branch/StaffService";
import PropTypes from 'prop-types';

InquiryFilter.propTypes = {
  filters: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
  search: PropTypes.string,
  setSearch: PropTypes.func,
  role: PropTypes.string,
  data: PropTypes.array,
  countries: PropTypes.array,
  cities: PropTypes.array,
  universities: PropTypes.array,
  colleges: PropTypes.array,
  streams: PropTypes.array,
  courses: PropTypes.array,
  years: PropTypes.array,
  applyForOptions: PropTypes.array,
  staffNames: PropTypes.array,
};

export default function InquiryFilter({
  filters,
  onChange,
  search = '',
  setSearch = () => {},
  countries = [],
  cities = [],
  universities = [],
  colleges = [],
  streams = [],
  courses = [],
  years = [],
  staffNames = [],
  applyForOptions = ["Certificate", "Diploma", "UG", "PG", "PHD", "Visa Application", "Passport", "Job Abroad"],
  role = '',
  data = [],
}) {
  const [branchOptions, setBranchOptions] = useState([]);
  const [loadingBranches, setLoadingBranches] = useState(true);
  const [staffOptions, setStaffOptions] = useState([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [showExtraFilters, setShowExtraFilters] = useState(false);
  
  const textFieldStyle = { width: '100%', background: '#fff' };
  
  // Status options configuration
  const statusOptions = [
    { value: 'pending', label: 'Interested', color: '#2f8062' },
    { value: 'approved', label: 'Not Interested', color: '#bd6262' },
    { value: 'connecting', label: 'Connecting', color: '#b77b38' },
    { value: 'ringing', label: 'Not Available', color: '#d6a600' },
    { value: 'callBack', label: 'Call Back', color: '#478d79' },
    { value: 'office_visit', label: 'Visit', color: '#8565a7' },
    { value: 'processing', label: 'InProcess', color: '#4779ad' },
    { value: 'application', label: 'Application', color: '#a65c77' },
    { value: 'CNI', label: 'Cni', color: '#947a91' },
  ];

  // Filtering is performed once by the parent from the scoped enquiry data.
  // Do not issue a competing paginated /filter request here.

  // Set branch code from session storage on mount
  useEffect(() => {
    if (role !== 'superAdmin') {
      const branchCode = sessionStorage.getItem('branchCode');
      if (branchCode && branchCode !== filters.branchCode) {
        const newFilters = { ...filters, branchCode };
        onChange(newFilters);
      }
    }
  }, [role]);

  // Fetch staff options
  useEffect(() => {
const fetchStaffOptions = async () => {
  setLoadingStaff(true);
  try {
    let branchCodeToUse;

    if (role === 'superAdmin') {
      // SuperAdmin: use selected branch, or null for ALL
      branchCodeToUse = filters.branchCode || null;
    } else {
      // Admin/Staff: always their own branch
      branchCodeToUse = String(sessionStorage.getItem('branchCode') || '').trim();
      if (!branchCodeToUse || branchCodeToUse.toLowerCase() === 'all') {
        setStaffOptions([]);
        setLoadingStaff(false);
        return;
      }
    }

    let staffList;

    if (branchCodeToUse) {
      // Fetch staff for specific branch
      staffList = await getAllStaff(branchCodeToUse);
    } else {
      // Fetch ALL staff (superAdmin, no branch selected)
      staffList = await getAllStaff();
    }

    const options = Array.isArray(staffList)
      ? staffList.map((s) => ({
          id: s.id,
          name: s.staffName || s.name || s.fullName || "Unnamed",
          email: s.staffEmail || s.email,
          branchCode: s.branchCode
        }))
      : [];

    setStaffOptions(options);
  } catch (error) {
    console.error('Error fetching staff options:', error);
    setStaffOptions([]);
  } finally {
    setLoadingStaff(false);
  }
};


    fetchStaffOptions();
  }, [role, filters.branchCode]);

  // Load branches for super admins
  useEffect(() => {
    let isMounted = true;
    
    const fetchBranches = async () => {
      if (role !== 'superAdmin') {
        setLoadingBranches(false);
        return;
      }
      
      try {
        setLoadingBranches(true);
        const branchMap = await getBranchCodeNameMap();
        
        if (isMounted) {
          const branchList = Object.entries(branchMap).map(([code, name]) => ({
            code,
            name
          }));
          setBranchOptions(branchList);
        }
      } catch (error) {
        console.error('Error fetching branches:', error);
      } finally {
        if (isMounted) {
          setLoadingBranches(false);
        }
      }
    };

    fetchBranches();
    
    return () => {
      isMounted = false;
    };
  }, [role]);

  const additionalFilterKeys = [
    "country",
    "city",
    "university",
    "college",
    "stream",
    "course",
    "hasPassport",
    "year",
    "applyFor",
    "staffName",
  ];
  const activeAdditionalFilterCount = additionalFilterKeys.filter(
    (key) => filters[key],
  ).length;

  const clearFilters = () => {
    onChange({
      ...filters,
      country: null,
      city: null,
      university: null,
      college: null,
      stream: null,
      course: null,
      hasPassport: null,
      year: null,
      applyFor: null,
      staffName: null,
      status: null,
      branchCode: role === "superAdmin" ? null : filters.branchCode,
    });
    setSearch("");
  };

  return (
    <Box
      component="section"
      sx={{
        mb: 1.5,
        p: { xs: 1, sm: 1.25, md: 1.5 },
        border: "1px solid #e4e9ef",
        borderRadius: 2,
        backgroundColor: "#fbfcfe",
        minWidth: 0,
      }}
    >
      <Grid container spacing={1.25} alignItems="center">
        <Grid item xs={12}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              flexWrap: "wrap",
            }}
          >
            <Box
              sx={{
                flex: "1 1 260px",
                maxWidth: { sm: 420 },
                minWidth: { xs: "100%", sm: 240 },
              }}
            >
              <TextField
                type="search"
                label="Search inquiries"
                variant="outlined"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                size="small"
                fullWidth
              />
            </Box>

            {role === "superAdmin" && (
              <Box sx={{ width: { xs: "100%", sm: 220 } }}>
                <TextField
                  select
                  label="Select Branch"
                  value={filters.branchCode || ""}
                  onChange={(event) =>
                    onChange({
                      ...filters,
                      branchCode: event.target.value || null,
                      staffName: null,
                    })
                  }
                  size="small"
                  style={textFieldStyle}
                  InputLabelProps={{ shrink: true }}
                  disabled={loadingBranches}
                  SelectProps={{
                    displayEmpty: true,
                    renderValue: (selected) => {
                      if (!selected) return "All";
                      const selectedBranch = branchOptions.find(
                        (branch) => branch.code === selected,
                      );
                      return selectedBranch
                        ? `${selectedBranch.name} (${selectedBranch.code})`
                        : selected;
                    },
                  }}
                >
                  <MenuItem value="">All</MenuItem>
                  {loadingBranches ? (
                    <MenuItem disabled>
                      <CircularProgress size={18} sx={{ mr: 1 }} />
                      Loading branches...
                    </MenuItem>
                  ) : (
                    branchOptions.map((branch) => (
                      <MenuItem key={branch.code} value={branch.code}>
                        {branch.name} ({branch.code})
                      </MenuItem>
                    ))
                  )}
                </TextField>
              </Box>
            )}

            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.75,
                ml: { sm: "auto" },
              }}
            >
              <Button
                type="button"
                size="small"
                variant="outlined"
                aria-expanded={showExtraFilters}
                aria-controls="inquiry-extra-filters"
                onClick={() => setShowExtraFilters((visible) => !visible)}
                sx={{ whiteSpace: "nowrap" }}
              >
                {showExtraFilters ? "Hide filters" : "More filters"}
                {activeAdditionalFilterCount > 0
                  ? ` (${activeAdditionalFilterCount})`
                  : ""}
              </Button>
              <Button
                type="button"
                size="small"
                onClick={clearFilters}
                sx={{ whiteSpace: "nowrap" }}
              >
                Clear
              </Button>
            </Box>
          </Box>
        </Grid>

        <Grid item xs={12}>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="caption"
              sx={{ display: "block", mb: 0.75, color: "text.secondary" }}
            >
              Filter by status
            </Typography>
            <Box
              role="group"
              aria-label="Filter inquiries by status"
              sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}
            >
              {statusOptions.map((status) => {
                const active = filters.status === status.value;
                const count = data.filter(
                  (item) =>
                    String(item.status ?? "")
                      .toLowerCase()
                      .replace(/[\s_-]/g, "") ===
                    status.value.toLowerCase().replace(/[\s_-]/g, ""),
                ).length;

                return (
                  <Chip
                    key={status.value}
                    clickable
                    aria-pressed={active}
                    onClick={() =>
                      onChange({
                        ...filters,
                        status: active ? null : status.value,
                      })
                    }
                    label={
                      <Box
                        component="span"
                        sx={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 0.75,
                        }}
                      >
                        {status.label}
                        <Box
                          component="span"
                          sx={{
                            minWidth: 18,
                            px: 0.5,
                            borderRadius: 1,
                            backgroundColor: `${status.color}1f`,
                            fontSize: "0.68rem",
                            lineHeight: 1.4,
                            textAlign: "center",
                          }}
                        >
                          {count}
                        </Box>
                      </Box>
                    }
                    size="small"
                    variant={active ? "filled" : "outlined"}
                    sx={{
                      color: status.color,
                      borderColor: status.color,
                      backgroundColor: active
                        ? `${status.color}1f`
                        : "#fff",
                      fontWeight: active ? 700 : 500,
                      "&:hover": {
                        backgroundColor: `${status.color}1f`,
                      },
                    }}
                  />
                );
              })}
            </Box>
          </Box>
        </Grid>

        <Grid item xs={12}>
          <Collapse
            id="inquiry-extra-filters"
            in={showExtraFilters}
            timeout="auto"
            unmountOnExit
          >
            <Grid
              container
              spacing={1.25}
              sx={{ pt: 1.25, borderTop: "1px solid #e4e9ef" }}
            >
              <Grid item xs={12} sm={6} md={4} lg={3}>
                <TextField
                  select
                  label="Select Country"
                  value={filters.country || ""}
                  onChange={(event) =>
                    onChange({
                      ...filters,
                      country: event.target.value || null,
                    })
                  }
                  size="small"
                  style={textFieldStyle}
                >
                  <MenuItem value="">All</MenuItem>
                  {countries.map((country) => (
                    <MenuItem key={country} value={country}>
                      {country}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6} md={4} lg={3}>
                <TextField
                  select
                  label="Select City"
                  value={filters.city || ""}
                  onChange={(event) =>
                    onChange({ ...filters, city: event.target.value || null })
                  }
                  size="small"
                  style={textFieldStyle}
                >
                  <MenuItem value="">All</MenuItem>
                  {cities.map((city) => (
                    <MenuItem key={city} value={city}>
                      {city}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6} md={4} lg={3}>
                <TextField
                  select
                  label="Select University"
                  value={filters.university || ""}
                  onChange={(event) =>
                    onChange({
                      ...filters,
                      university: event.target.value || null,
                    })
                  }
                  size="small"
                  style={textFieldStyle}
                >
                  <MenuItem value="">All</MenuItem>
                  {universities.map((university) => (
                    <MenuItem key={university} value={university}>
                      {university}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6} md={4} lg={3}>
                <TextField
                  select
                  label="Select College"
                  value={filters.college || ""}
                  onChange={(event) =>
                    onChange({
                      ...filters,
                      college: event.target.value || null,
                    })
                  }
                  size="small"
                  style={textFieldStyle}
                >
                  <MenuItem value="">All</MenuItem>
                  {colleges.map((college) => (
                    <MenuItem key={college} value={college}>
                      {college}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6} md={4} lg={3}>
                <TextField
                  select
                  label="Select Stream"
                  value={filters.stream || ""}
                  onChange={(event) =>
                    onChange({
                      ...filters,
                      stream: event.target.value || null,
                    })
                  }
                  size="small"
                  style={textFieldStyle}
                >
                  <MenuItem value="">All</MenuItem>
                  {streams.map((stream) => (
                    <MenuItem key={stream} value={stream}>
                      {stream}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6} md={4} lg={3}>
                <TextField
                  select
                  label="Select Course"
                  value={filters.course || ""}
                  onChange={(event) =>
                    onChange({
                      ...filters,
                      course: event.target.value || null,
                    })
                  }
                  size="small"
                  style={textFieldStyle}
                >
                  <MenuItem value="">All</MenuItem>
                  {courses.map((course) => (
                    <MenuItem key={course} value={course}>
                      {course}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6} md={4} lg={3}>
                <TextField
                  select
                  label="Passport"
                  value={filters.hasPassport ?? ""}
                  onChange={(event) =>
                    onChange({
                      ...filters,
                      hasPassport: event.target.value || null,
                    })
                  }
                  size="small"
                  style={textFieldStyle}
                >
                  <MenuItem value="">All</MenuItem>
                  <MenuItem value="Yes">Yes</MenuItem>
                  <MenuItem value="No">No</MenuItem>
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6} md={4} lg={3}>
                <TextField
                  select
                  label="Select Year"
                  value={filters.year || ""}
                  onChange={(event) =>
                    onChange({ ...filters, year: event.target.value || null })
                  }
                  size="small"
                  style={textFieldStyle}
                >
                  <MenuItem value="">All</MenuItem>
                  {years.map((year) => (
                    <MenuItem key={year} value={year}>
                      {year}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6} md={4} lg={3}>
                <TextField
                  select
                  label="Apply For"
                  value={filters.applyFor || ""}
                  onChange={(event) =>
                    onChange({
                      ...filters,
                      applyFor: event.target.value || null,
                    })
                  }
                  size="small"
                  style={textFieldStyle}
                >
                  <MenuItem value="">All</MenuItem>
                  {applyForOptions.map((option) => (
                    <MenuItem key={option} value={option}>
                      {option}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6} md={4} lg={3}>
                <TextField
                  select
                  fullWidth
                  label="Staff Name"
                  value={filters.staffName || ""}
                  onChange={(event) =>
                    onChange({
                      ...filters,
                      staffName: event.target.value || null,
                    })
                  }
                  size="small"
                  style={textFieldStyle}
                  disabled={loadingStaff}
                >
                  <MenuItem value="">All Staff</MenuItem>
                  {loadingStaff ? (
                    <MenuItem disabled>
                      <CircularProgress size={18} sx={{ mr: 1 }} />
                      Loading...
                    </MenuItem>
                  ) : staffOptions.length > 0 ? (
                    staffOptions.map((staff) => (
                      <MenuItem
                        key={staff.id}
                        value={staff.email || staff.name}
                      >
                        {staff.name}
                      </MenuItem>
                    ))
                  ) : (
                    staffNames.map((staffName) => (
                      <MenuItem key={staffName} value={staffName}>
                        {staffName}
                      </MenuItem>
                    ))
                  )}
                </TextField>
              </Grid>
            </Grid>
          </Collapse>
        </Grid>
      </Grid>
    </Box>
  );
}