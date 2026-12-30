import React, { useCallback, useEffect, useState } from "react";
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Stack, IconButton, Typography, CircularProgress, MenuItem, Grid, FormControlLabel, Checkbox, InputAdornment } from "@mui/material";
import { Table, Input, Popconfirm, message } from "antd";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import FirstPageIcon from "@mui/icons-material/FirstPage";
import LastPageIcon from "@mui/icons-material/LastPage";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { EditOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { getAllCourses, createCourse, updateCourse, deleteCourse, getAllStreams, getAllCoursesName } from "./CourseService";
import LoadingOverlay from "../../Common/LoadingOverlay";

const initialCourse = {
  courseName: "",
  tutionFees: "",
  applicationFees: "",
  description: "",
  date: "",
  duration: "",
  instituteRank: "",
  universityRank: "",
  thumbnail: "",
  intake: "",
  websiteLink: "",
  applicationLink: "",
  academicRequirements: "",
  englishExamRequirements: "",
  examType: "",
  examScore: "",
  location: "",
  city: "",
  additionalRequirements: "",
  scholarship: "",
  hostel: "No",
  hostelFees: "",
  createdByEmail: "",
  role: "",
  courseDetials: "",
  contractType: "",
  streamName: ""
};

const intakeOptions = ["Any", "Spring", "Fall", "Summer"];
const academicRequirementOptions = ["50%", "55%", "60%", "70%", "80%", "90%"];
const examTypeOptions = ["TOEFL", "IELTS", "DUOLINGO", "GRE", "GMAT", "PTE"];
const yesNoOptions = ["Yes", "No"];

// Duration is stored and displayed as the full label (e.g. "3.5 Years").
const durationOptions = [
  "1 Year", "1.5 Years", "2 Years", "2.5 Years", "3 Years",
  "3.5 Years", "4 Years", "4.5 Years", "5 Years"
];

// Converts any duration value to the full label.
// - Legacy numeric values saved earlier ("3", "3.5") -> "3 Years", "3.5 Years"
// - Already-full values ("3 Years", "1 Year")         -> unchanged (casing/plural fixed)
// - Anything else (custom text)                       -> returned as-is
const normalizeDuration = (value) => {
  if (value === null || value === undefined) return "";
  const raw = String(value).trim();
  if (!raw) return "";
  const match = raw.match(/^(\d+(?:\.\d+)?)\s*(?:years?|yrs?)?$/i);
  if (!match) return raw;
  const num = parseFloat(match[1]);
  return `${num} ${num === 1 ? "Year" : "Years"}`;
};

export default function Course({ collegeId, role, email, onBack }) {

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [courseData, setCourseData] = useState(initialCourse);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [tableLoading, setTableLoading] = useState(false);
  const [apiLoading, setApiLoading] = useState(false);
  const [streams, setStreams] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);

  // Fetch courses directly for the selected College.
  const fetchCourses = useCallback(async () => {
    if (!collegeId) {
      message.error('Please select a college');
      return;
    }

    setTableLoading(true);
    setApiLoading(true);
    try {
      const data = await getAllCourses({
        email,
        role,
        collegeId,
      });
      
      setCourses(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error in fetchCourses:', error);
      message.error(error.response?.data?.message || "Failed to fetch courses");
    } finally {
      setTableLoading(false);
      setApiLoading(false);
    }
  }, [collegeId, email, role]);

  const fetchStreams = useCallback(async () => {
    try {
      const data = await getAllStreams();
      setStreams(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching streams:', error);
      message.error('Failed to load streams');
    }
  }, []);

  const fetchAvailableCourses = useCallback(async () => {
    try {
      const data = await getAllCoursesName();
      setAvailableCourses(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching available courses:', error);
      message.error('Failed to load available courses');
    }
  }, []);

  useEffect(() => {
    fetchCourses();
    fetchStreams();
    fetchAvailableCourses();
  }, [fetchCourses, fetchStreams, fetchAvailableCourses]);

  const handleOpenDialog = (record = null) => {
    if (record) {
      setEditing(record.id);
      setCourseData({
        ...record,
        thumbnail: record.thumbnail || "",
        image: record.image,
        // Map backend fields to frontend state
        courseName: record.courseName || "",
        description: record.description || "",
        tutionFees: record.tutionFees || "",
        applicationFees: record.applicationFees || "",
        duration: normalizeDuration(record.duration),
        intake: record.intake || "Any",
        academicRequirements: record.academicRequirements || "",
        englishExamRequirements: record.englishExamRequirements || "",
        examType: record.examType || "",
        examScore: record.examScore || "",
        location: record.location || "",
        city: record.city || "",
        additionalRequirements: record.additionalRequirements || "",
        scholarship: record.scholarship || "",
        hostel: record.hostel || "No",
        hostelFees: record.hostelFees || "",
        websiteLink: record.websiteLink || "",
        applicationLink: record.applicationLink || "",
        courseDetials: record.courseDetials || "",
        contractType: record.contractType || "",
        streamName: record.streamName || "",
        instituteRank: record.instituteRank || "",
        universityRank: record.universityRank || ""
      });
    } else {
      setEditing(null);
      setCourseData({ ...initialCourse });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setCourseData(initialCourse);
    setEditing(null);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setCourseData((prev) => ({ ...prev, image: file }));
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (type === 'checkbox') {
      setCourseData(prev => ({ ...prev, [name]: checked }));
    } else if (type === 'select-one') {
      setCourseData(prev => ({ ...prev, [name]: value }));
    } else {
      setCourseData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSave = async () => {
    if (!courseData.courseName?.trim()) {
      message.error("Please select a course name");
      return;
    }

    setLoading(true);
    setApiLoading(true);

    try {
      // Create a clean payload object matching the AbroadCourse entity
      const payload = {
        courseName: courseData.courseName || "",
        description: courseData.description || "",
        tutionFees: courseData.tutionFees ? parseFloat(courseData.tutionFees) : 0,
        applicationFees: courseData.applicationFees ? parseFloat(courseData.applicationFees) : 0,
        duration: normalizeDuration(courseData.duration),
        intake: courseData.intake || "Any",
        academicRequirements: courseData.academicRequirements || "",
        englishExamRequirements: courseData.englishExamRequirements || "",
        instituteRank: courseData.instituteRank || "",
        universityRank: courseData.universityRank || "",
        thumbnail: courseData.thumbnail || "",
        examType: courseData.examType || "",
        examScore: courseData.examScore || "",
        location: courseData.location || "",
        city: courseData.city || "",
        additionalRequirements: courseData.additionalRequirements || "",
        scholarship: courseData.scholarship || "",
        hostel: courseData.hostel || "No",
        hostelFees: courseData.hostelFees ? parseFloat(courseData.hostelFees) : 0,
        websiteLink: courseData.websiteLink || "",
        applicationLink: courseData.applicationLink || "",
        courseDetials: courseData.courseDetials || "",
        contractType: courseData.contractType || "",
        // Stream is optional course metadata; it is no longer a parent in the hierarchy.
        streamName: courseData.streamName || ""
      };
      
      if (!editing && !collegeId) {
        message.error("Please select a college before creating a course");
        return;
      }

      if (editing) {
        await updateCourse(
          editing,
          payload,
          courseData.image,
          role,
          email
        );
        message.success("Course updated successfully");
      } else {
        await createCourse(
          payload,
          courseData.image,
          role,
          email,
          collegeId
        );
        message.success("Course created successfully");
      }
      
      fetchCourses();
      handleCloseDialog();
    } catch (error) {

      message.error(error.response?.data?.message || "Failed to save course");
    } finally {
      setLoading(false);
      setApiLoading(false);
    }
  };

  const handleDelete = async (id) => {
    setLoading(true);
    setApiLoading(true);
    try {
      await deleteCourse(id, role, email);
      message.success("Course deleted");
      await fetchCourses();
    } catch {
      message.error("Delete failed");
    } finally {
      setLoading(false);
      setApiLoading(false);
    }
  };

  const columns = [
    { 
      title: "Course Name", 
      dataIndex: "courseName", 
      key: "courseName",
      render: text => text || '-',
      width: 150
    },
    { 
      title: "Tution", 
      dataIndex: "tutionFees", 
      key: "tutionFees",
      render: (text, record) => record.tutionFees !== null ? `$${record.tutionFees}` : '-',
      width: 120
    },
    { 
      title: "Application", 
      dataIndex: "applicationFees", 
      key: "applicationFees",
      render: (text, record) => record.applicationFees !== null ? `$${record.applicationFees}` : '-',
      width: 140
    },
    { 
      title: "Date", 
      dataIndex: "date", 
      key: "date",
      render: (text, record) => record.date || '-',
      width: 120
    },
    { 
      title: "Institute Rank", 
      dataIndex: "instituteRank", 
      key: "instituteRank",
      render: (text, record) => record.instituteRank || '-',
      width: 120
    },
    {
      title: "University Rank",
      dataIndex: "universityRank",
      key: "universityRank",
      render: (text, record) => record.universityRank || '-',
      width: 130
    },
    { 
      title: "Intake", 
      dataIndex: "intake", 
      key: "intake",
      render: (text, record) => record.intake || '-',
      width: 100
    },
    { 
      title: "University", 
      dataIndex: "websiteLink", 
      key: "websiteLink",
      render: (text, record) => record.websiteLink ? (
        <a 
          href={record.websiteLink.startsWith('http') ? record.websiteLink : `https://${record.websiteLink}`} 
          target="_blank" 
          rel="noopener noreferrer"
          style={{ whiteSpace: 'nowrap' }}
          title="Visit University Website"
        >
          University
        </a>
      ) : '-',
      width: 120
    },
    { 
      title: "Application", 
      dataIndex: "applicationLink", 
      key: "applicationLink",
      render: (text, record) => record.applicationLink ? (
        <a 
          href={record.applicationLink.startsWith('http') ? record.applicationLink : `https://${record.applicationLink}`} 
          target="_blank" 
          rel="noopener noreferrer"
          style={{ whiteSpace: 'nowrap' }}
          title="Go to Application"
        >
          Apply Now
        </a>
      ) : '-',
      width: 120
    },
    { 
      title: "Academic", 
      dataIndex: "academicRequirements", 
      key: "academicRequirements",
      render: (text, record) => record.academicRequirements || '-',
      width: 120
    },
    { 
      title: "English", 
      dataIndex: "englishExamRequirements", 
      key: "englishExamRequirements",
      render: (text, record) => record.englishExamRequirements || 'No',
      width: 100
    },
    { 
      title: "Score", 
      dataIndex: "examScore", 
      key: "examScore",
      render: (text, record) => record.examScore || '-',
      width: 100
    },
    { 
      title: "State", 
      dataIndex: "city", 
      key: "city",
      render: (text, record) => record.city || '-',
      width: 100
    },
    { 
      title: "City", 
      dataIndex: "location", 
      key: "location",
      render: (text, record) => record.location || '-',
      width: 100
    },
    { 
      title: "Duration", 
      dataIndex: "duration", 
      key: "duration",
      render: (text, record) => normalizeDuration(record.duration) || '-',
      width: 100
    },
    { 
      title: "Description", 
      dataIndex: "description", 
      key: "description",
      render: (text, record) => record.description ? (record.description.length > 30 ? `${record.description.substring(0, 30)}...` : record.description) : '-',
      width: 200
    },
    {
      title: "Thumbnail",
      dataIndex: "thumbnail",
      key: "thumbnail",
      render: (url) =>
        url ? <img src={url} alt="thumbnail" style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 4 }} /> : "No Image",
    },
    {
      title: "Image",
      dataIndex: "image",
      key: "image",
      render: (url) =>
        url ? <img src={url} alt="course" style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 4 }} /> : "No Image",
    },
    {
      title: "Actions",
      key: "actions",
      width: 150,
      render: (_, record) => (
        <Stack direction="row" spacing={1} alignItems="center">
          <Button
            size="small"
            variant="outlined"
            startIcon={<EditOutlined />}
            onClick={() => handleOpenDialog(record)}
            disabled={loading}
            sx={{ whiteSpace: "nowrap" }}
          >
            Edit
          </Button>
          <Popconfirm
            title="Delete this course?"
            onConfirm={() => handleDelete(record.id)}
            okText="Delete"
            cancelText="Cancel"
          >
            <IconButton color="error" aria-label="Delete course" disabled={loading}>
              <DeleteOutlined />
            </IconButton>
          </Popconfirm>
        </Stack>
      ),
    },
  ];

  return (
    <div>
      <LoadingOverlay loading={apiLoading} />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 2 }}>
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={onBack}
          sx={{ flexShrink: 0 }}
        >
          Back to College
        </Button>
        <Input.Search
          placeholder="Search courses"
          allowClear
          value={search}
          onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
          style={{ width: 300 }}
        />
        <Button
          variant="contained"
          startIcon={<PlusOutlined />}
          onClick={() => handleOpenDialog()}
          sx={{ ml: 2 }}
        >
          Add Course
        </Button>
      </Box>

      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>{editing ? "Update Course" : "Add Course"}</DialogTitle>
        <DialogContent>
          <Box sx={{ flexGrow: 1 }}>
            <Grid container spacing={2}>
              {/* Stream remains optional course metadata, not a hierarchy level. */}
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  select
                  label="Stream (optional)"
                  name="streamName"
                  value={courseData.streamName || ''}
                  onChange={(e) => setCourseData((prev) => ({ ...prev, streamName: e.target.value }))}
                  fullWidth
                  margin="normal"
                >
                  <MenuItem value=""><em>Not assigned</em></MenuItem>
                  {streams.map((streamItem) => (
                    <MenuItem key={streamItem.id} value={streamItem.name}>
                      {streamItem.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  select
                  label="Course Name"
                  name="courseName"
                  value={courseData.courseName || ''}
                  onChange={(e) => {
                    const selectedCourse = availableCourses.find(c => c.courseName === e.target.value);
                    if (selectedCourse) {
                      setCourseData(prev => ({
                        ...prev,
                        courseName: selectedCourse.courseName,
                        courseId: selectedCourse.id
                      }));
                    } else {
                      setCourseData(prev => ({
                        ...prev,
                        courseName: e.target.value,
                        courseId: null
                      }));
                    }
                  }}
                  fullWidth
                  margin="normal"
                  required
                >
                  <MenuItem value=""><em>Select Course</em></MenuItem>
                  {availableCourses.map((course) => (
                    <MenuItem key={course.id} value={course.courseName}>
                      {course.courseName}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  label="Tution Fees"
                  name="tutionFees"
                  value={courseData.tutionFees}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                  type="number"
                  InputProps={{
                    startAdornment: <InputAdornment position="start">$</InputAdornment>,
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  label="Application Fees"
                  name="applicationFees"
                  value={courseData.applicationFees}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                  type="number"
                  InputProps={{
                    startAdornment: <InputAdornment position="start">$</InputAdornment>,
                  }}
                />
              </Grid>

              {/* Row 2: Duration and Intake */}
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  select
                  label="Duration"
                  name="duration"
                  value={courseData.duration || ""}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                >
                  <MenuItem value=""><em>Select Duration</em></MenuItem>
                  {durationOptions.map((option) => (
                    <MenuItem key={option} value={option}>{option}</MenuItem>
                  ))}
                  {/* Keep unusual legacy values selectable instead of showing a blank field */}
                  {courseData.duration && !durationOptions.includes(courseData.duration) && (
                    <MenuItem value={courseData.duration}>{courseData.duration}</MenuItem>
                  )}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  select
                  label="Intake"
                  name="intake"
                  value={courseData.intake || ""}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                >
                  <MenuItem value=""><em>Select Intake</em></MenuItem>
                  {intakeOptions.map((option) => (
                    <MenuItem key={option} value={option}>{option}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  label="University Website Link"
                  name="websiteLink"
                  value={courseData.websiteLink}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                  type="url"
                  placeholder="https://university.edu"
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  label="Application Link"
                  name="applicationLink"
                  value={courseData.applicationLink}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                  type="url"
                  placeholder="https://apply.university.edu"
                  disabled={!!editing}
                  helperText={editing ? "Application link updates require backend update-service support." : ""}
                />
              </Grid>

              {/* Row 3: Academic Requirements */}
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  select
                  label="Academic Requirements"
                  name="academicRequirements"
                  value={courseData.academicRequirements || ""}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                >
                  <MenuItem value=""><em>Select Academic Requirements</em></MenuItem>
                  {academicRequirementOptions.map((option) => (
                    <MenuItem key={option} value={option}>{option}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  label="Institute Rank (World)"
                  name="instituteRank"
                  value={courseData.instituteRank || ""}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                  type="text"
                  placeholder="Enter institute rank"
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  label="University Rank"
                  name="universityRank"
                  value={courseData.universityRank || ""}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                  type="text"
                  placeholder="Enter university rank"
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  label="Course City"
                  name="city"
                  value={courseData.city || ""}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                  placeholder="Enter course city"
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  label="Location"
                  name="location"
                  value={courseData.location || ""}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                  placeholder="Enter course location"
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  select
                  label="Hostel Available"
                  name="hostel"
                  value={courseData.hostel || 'No'}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                >
                  {yesNoOptions.map(option => (
                    <MenuItem key={option} value={option}>{option}</MenuItem>
                  ))}
                </TextField>
              </Grid>

              {/* Row 4: Conditional Fields */}
              {courseData.hostel === 'Yes' && (
                <Grid item xs={12} sm={6} md={4}>
                  <TextField
                    label="Hostel Fees (Per Year)"
                    name="hostelFees"
                    value={courseData.hostelFees || ''}
                    onChange={handleChange}
                    fullWidth
                    margin="normal"
                    type="number"
                    InputProps={{
                      startAdornment: <InputAdornment position="start">$</InputAdornment>,
                    }}
                  />
                </Grid>
              )}
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  select
                  label="English Exam Required"
                  name="englishExamRequirements"
                  value={courseData.englishExamRequirements || 'No'}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                >
                  {yesNoOptions.map(option => (
                    <MenuItem key={option} value={option}>{option}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              
              {courseData.englishExamRequirements === 'Yes' && (
                <>
                  <Grid item xs={12} sm={6} md={4}>
                    <TextField
                      select
                      label="Exam Type"
                      name="examType"
                      value={courseData.examType || ''}
                      onChange={handleChange}
                      fullWidth
                      margin="normal"
                    >
                      {examTypeOptions.map(option => (
                        <MenuItem key={option} value={option}>{option}</MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <TextField
                      label="Exam Score"
                      name="examScore"
                      value={courseData.examScore || ''}
                      onChange={handleChange}
                      fullWidth
                      margin="normal"
                      type="number"
                    />
                  </Grid>
                </>
              )}

              {/* Location fields moved up after institute rank */}
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  select
                  label="Scholarship Available"
                  name="scholarship"
                  value={courseData.scholarship || 'No'}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                >
                  {yesNoOptions.map(option => (
                    <MenuItem key={option} value={option}>{option}</MenuItem>
                  ))}
                </TextField>
              </Grid>

              {/* Row 6: Scholarship Details */}
              {courseData.scholarship === 'Yes' && (
                <Grid item xs={12} md={8}>
                  <TextField
                    label="Scholarship Details"
                    name="scholarship"
                    value={courseData.scholarship || ''}
                    onChange={handleChange}
                    fullWidth
                    margin="normal"
                  />
                </Grid>
              )}

              {/* Row 7: Text Areas */}
              <Grid item xs={12}>
                <TextField
                  label="Course Details (Description)"
                  name="description"
                  value={courseData.description}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                  multiline
                  rows={3}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Additional Requirements"
                  name="additionalRequirements"
                  value={courseData.additionalRequirements}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                  multiline
                  rows={2}
                />
              </Grid>

              {/* Row 8: File Uploads */}
              <Grid item xs={12}>
                <Typography variant="subtitle1" gutterBottom>Uploads</Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  label="Thumbnail URL"
                  name="thumbnail"
                  value={courseData.thumbnail || ""}
                  onChange={handleChange}
                  fullWidth
                  margin="normal"
                  placeholder="Enter thumbnail URL"
                  disabled={!!editing}
                  helperText={editing ? "Thumbnail edits require backend update-service support." : "The backend stores thumbnail as a text URL."}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Button variant="outlined" component="label" fullWidth>
                  {courseData.image ? 'Change Image' : 'Upload Image'}
                  <input 
                    type="file" 
                    name="image" 
                    accept="image/*" 
                    hidden 
                    onChange={handleFileChange}
                  />
                </Button>
                {courseData.image && (
                  <Typography variant="body2" sx={{ mt: 1, textAlign: 'center' }}>
                    {typeof courseData.image === 'string' ? 'Current image' : courseData.image.name}
                  </Typography>
                )}
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog} disabled={loading}>Cancel</Button>
          <Button
            onClick={handleSave}
            variant="contained"
            color="primary"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={18} /> : null}
          >
            {editing ? "Update" : "Create"}
          </Button>
        </DialogActions>
      </Dialog>

      {(() => {
        const normalizedSearch = search.trim().toLowerCase();
        const filteredCourses = courses.filter((course) =>
          !normalizedSearch ||
          [course.courseName, course.streamName, course.description, course.city, course.location]
            .some((value) => String(value ?? "").toLowerCase().includes(normalizedSearch))
        );
        const totalItems = filteredCourses.length;
        const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
        const safePage = Math.min(currentPage, totalPages);
        const startIndex = totalItems === 0 ? 0 : (safePage - 1) * pageSize;
        const endIndex = Math.min(startIndex + pageSize, totalItems);
        const pageCourses = filteredCourses.slice(startIndex, endIndex);
        const getPageItems = () => {
          const pages = [];
          const add = (value) => pages.push(value);
          if (totalPages <= 7) {
            for (let page = 1; page <= totalPages; page += 1) add(page);
          } else {
            add(1);
            if (safePage > 4) add("start-ellipsis");
            const from = Math.max(2, safePage - 1);
            const to = Math.min(totalPages - 1, safePage + 1);
            for (let page = from; page <= to; page += 1) add(page);
            if (safePage < totalPages - 3) add("end-ellipsis");
            add(totalPages);
          }
          return pages;
        };

        return (
          <Box sx={{ mt: 3, minWidth: 0 }}>
            <Box sx={{ overflowX: 'auto' }}>
              <Table
                columns={columns}
                dataSource={pageCourses}
                rowKey="id"
                loading={tableLoading}
                pagination={false}
                style={{ minWidth: '1200px' }}
                scroll={{ x: 'max-content' }}
              />
            </Box>
            <Box
              sx={{
                display: 'flex',
                alignItems: { xs: 'stretch', md: 'center' },
                justifyContent: 'space-between',
                flexDirection: { xs: 'column', md: 'row' },
                gap: 2,
                py: 2,
                px: { xs: 1, sm: 2 },
                borderTop: '1px solid #f0f0f0',
                color: 'text.secondary',
                fontSize: 14,
                minWidth: 0
              }}
            >
              <Typography variant="body2" sx={{ whiteSpace: 'nowrap' }}>
                Showing {startIndex + (totalItems ? 1 : 0)}-{endIndex} of {totalItems} items
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: { xs: 'flex-start', md: 'flex-end' }, gap: 0.5, flexWrap: 'wrap' }}>
                <IconButton size="small" aria-label="First page" disabled={safePage <= 1} onClick={() => setCurrentPage(1)}>
                  <FirstPageIcon fontSize="small" />
                </IconButton>
                <IconButton size="small" aria-label="Previous page" disabled={safePage <= 1} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}>
                  <ChevronLeftIcon fontSize="small" />
                </IconButton>
                {getPageItems().map((item) =>
                  typeof item === 'number' ? (
                    <Button
                      key={item}
                      size="small"
                      variant={item === safePage ? 'contained' : 'text'}
                      onClick={() => setCurrentPage(item)}
                      aria-current={item === safePage ? 'page' : undefined}
                      sx={{ minWidth: 32, height: 32, px: 1, borderRadius: 1, boxShadow: 'none' }}
                    >
                      {item}
                    </Button>
                  ) : (
                    <Typography key={item} component="span" sx={{ px: 0.5 }}>…</Typography>
                  )
                )}
                <IconButton size="small" aria-label="Next page" disabled={safePage >= totalPages} onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}>
                  <ChevronRightIcon fontSize="small" />
                </IconButton>
                <IconButton size="small" aria-label="Last page" disabled={safePage >= totalPages} onClick={() => setCurrentPage(totalPages)}>
                  <LastPageIcon fontSize="small" />
                </IconButton>
                <TextField
                  select
                  size="small"
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setCurrentPage(1);
                  }}
                  aria-label="Items per page"
                  sx={{ width: 112, ml: { xs: 0, sm: 1 }, '& .MuiInputBase-root': { height: 34, fontSize: 13 } }}
                >
                  {[10, 20, 25, 50].map((size) => (
                    <MenuItem key={size} value={size}>{size} / page</MenuItem>
                  ))}
                </TextField>
              </Box>
            </Box>
          </Box>
        );
      })()}
    </div>
  );
}
