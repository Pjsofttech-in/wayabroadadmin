import React, { useState, useEffect } from "react";
import { partnerService, PARTNER_DOCUMENT_FIELDS } from './partnerService';
import AlertService from '../Common/AlertService';
import LoadingOverlay from '../Common/LoadingOverlay';
import {
  Box,
  Button,
  Typography,
  Grid,
  Link,
  TextField,
  MenuItem,
  Card,
  CardContent,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  useTheme,
  useMediaQuery
} from "@mui/material";
import PartnerDetails from "./PartnerDetails";
import {
  PARTNER_CONTRACT_TYPES,
  PARTNER_INSTITUTE_TYPES,
  PARTNER_STATUS_OPTIONS,
  includeCurrentOption,
  includeCurrentString,
  mapConductedByOptions,
} from "./partnerOptions";





const PatnerEdit = ({ open = true, partnerId, onClose, onUpdate }) => {
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [files, setFiles] = useState({});
  const [existingFiles, setExistingFiles] = useState({});
  
  const [conductedByOptions, setConductedByOptions] = useState([]);
  const [formData, setFormData] = useState({
    businessName: "",
    partnerName: "",
    partnerContact: "",
    partnerEmail: "",
    partnerAddress: "",
    partnerCountry: "",
    partnerCity: "",
    partnerDistrict: "",
    partnerPincode: "",
    state: "",
    status: "pending",
    conductedBy: "Web",
    contractType: "",
    instituteType: "",
    university: "",
    commissionPercent: "",
    remark: "",
    designation: "",
    mobileNo: "",
    contractPdf: "",
    commissionPdf: "",
    panPdf: "",
    gstPdf: "",
    createdByEmail: sessionStorage.getItem('email') || '',
    role: "partner"
  });

  // Fetch dropdown data
  const fetchDropdownData = async () => {
    try {
      const options = await partnerService.getConductedByOptions();
      setConductedByOptions(mapConductedByOptions(options));
    } catch (error) {
      console.error("Error fetching dropdown data:", error);
    }
  };

  // Fetch partner data on component mount
  useEffect(() => {
    const fetchPartnerData = async () => {
      if (!partnerId) return;
      
      try {
        setInitialLoading(true);
        
        // Fetch both partner data and dropdown data
        const role = sessionStorage.getItem('role') || '';
        const email = sessionStorage.getItem('email') || '';
        
        // Fetch partner data and dropdown data in parallel
        const [partnerData] = await Promise.all([
          partnerService.getPartnerById(partnerId, role, email),
          fetchDropdownData()
        ]);
        
        // Update form data with fetched partner data
        setFormData({
          businessName: partnerData.businessName,
          partnerName: partnerData.partnerName,
          partnerContact: partnerData.partnerContact,
          partnerEmail: partnerData.partnerEmail,
          partnerAddress: partnerData.partnerAddress,
          partnerCountry: partnerData.partnerCountry,
          partnerCity: partnerData.partnerCity,
          partnerDistrict: partnerData.partnerDistrict,
          partnerPincode: partnerData.partnerPincode,
          state: partnerData.state,
          status: partnerData.status,
          conductedBy: partnerData.conductedBy,
          contractType: partnerData.contractType,
          instituteType: partnerData.instituteType,
          university: partnerData.university,
          commissionPercent: partnerData.commissionPercent,
          remark: partnerData.remark,
          designation: partnerData.designation,
          mobileNo: partnerData.mobileNo,
          contractPdf: partnerData.contractPdf,
          commissionPdf: partnerData.commissionPdf,
          panPdf: partnerData.panPdf,
          gstPdf: partnerData.gstPdf,
          createdByEmail: partnerData.createdByEmail,
          role: partnerData.role
        });

        // Set existing files for display
        setExistingFiles({
          contractPdf: partnerData.contractPdf || "",
          commissionPdf: partnerData.commissionPdf || "",
          panPdf: partnerData.panPdf || "",
          gstPdf: partnerData.gstPdf || ""
        });

      } catch (error) {
        console.error("Error fetching partner data:", error);
        AlertService.error("Error loading partner data. Please try again.");
      } finally {
        setInitialLoading(false);
      }
    };

    fetchPartnerData();
  }, [partnerId]);

  const handleSubmit = async () => {
    const hasNewDocuments = PARTNER_DOCUMENT_FIELDS.some((field) => files[field]);
    const missingDocuments = PARTNER_DOCUMENT_FIELDS.filter((field) => !files[field]);
    if (hasNewDocuments && missingDocuments.length > 0) {
      await AlertService.error("Select all four documents to replace the partner's documents.");
      return;
    }

    let partnerUpdated = false;
    try {
      setLoading(true);
      
      const partnerData = { ...formData };
      
      // Update the partner first
      const role = sessionStorage.getItem('role') || '';
      const email = sessionStorage.getItem('email') || '';
      const updatedPartner = await partnerService.updatePartner(partnerId, partnerData, role, email);
      partnerUpdated = true;
      
      if (hasNewDocuments) {
        await partnerService.uploadPartnerDocuments(
          partnerId,
          files,
          role,
          email
        );
      }

      // Show success message
      AlertService.success("Partner updated successfully!");

      // Call the onUpdate callback if provided
      if (onUpdate) {
        onUpdate(updatedPartner);
      }

      // Close the edit form after successful update
      if (onClose) {
        onClose();
      }
      
    } catch (error) {
      console.error("Error updating partner:", error);
      const message = error.response?.data?.message || error.message || "Please try again.";
      AlertService.error(partnerUpdated
        ? `Partner details were saved, but document upload failed. ${message}`
        : `Error updating partner. ${message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePartner = async () => {
    if (!partnerId) return;
    
    try {
      const confirmed = await AlertService.confirm('Are you sure you want to delete this partner? This action cannot be undone.');
      if (!confirmed) return;
      
      setLoading(true);
      const role = sessionStorage.getItem('role') || '';
      const email = sessionStorage.getItem('email') || '';
      
      const result = await partnerService.deletePartner(partnerId, role, email);
      
      if (result && result.success) {
        await AlertService.success('Partner deleted successfully');
        if (onUpdate) onUpdate();
        if (onClose) await onClose();
      } else {
        const errorMessage = result?.error || 'Failed to delete partner';
        await AlertService.error(errorMessage);
      }
    } catch (error) {
      console.error('Error deleting partner:', error);
      await AlertService.error(error.message || 'Failed to delete partner. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (name, file) => {
    setFiles({ ...files, [name]: file });
  };







  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('md'));

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      fullScreen={fullScreen}
      maxWidth="xl"
      fullWidth
      PaperProps={{
        sx: {
          height: '95vh',
          maxHeight: '1000px',
          width: '95%',
          maxWidth: '1400px',
          m: 1,
          display: 'flex',
          flexDirection: 'column'
        }
      }}
    >
      <DialogTitle sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>Edit Partner</DialogTitle>
      <DialogContent dividers sx={{ p: 0, overflow: 'hidden', flex: 1 }}>
        <Box sx={{ height: '100%', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <Grid container spacing={2} sx={{ m: 0, height: '100%', '& > .MuiGrid-item': { paddingTop: '0 !important' } }}>
            {/* Partner Details Card */}
            <Grid item xs={12} md={5} sx={{ height: '100%', overflowY: 'auto', p: 1 }}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>Partner Details</Typography>
                  <Divider sx={{ mb: 2 }} />
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Business Name"
                        name="businessName"
                        value={formData.businessName ?? ""}
                        onChange={handleChange}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Partner Name"
                        name="partnerName"
                        value={formData.partnerName ?? ""}
                        onChange={handleChange}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Partner Contact"
                        name="partnerContact"
                        value={formData.partnerContact ?? ""}
                        onChange={handleChange}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Partner Email"
                        name="partnerEmail"
                        value={formData.partnerEmail ?? ""}
                        onChange={handleChange}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Partner Address"
                        name="partnerAddress"
                        value={formData.partnerAddress ?? ""}
                        onChange={handleChange}
                        multiline
                        rows={3}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <PartnerDetails
                        data={formData}
                        onChange={handleChange}
                        locationOnly
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        select
                        label="Status"
                        name="status"
                        value={formData.status ?? ""}
                        onChange={handleChange}
                      >
                        <MenuItem value="">Select Status</MenuItem>
                        {includeCurrentOption(
                          PARTNER_STATUS_OPTIONS,
                          formData.status
                        ).map((option) => (
                          <MenuItem key={option.value} value={option.value}>
                            {option.label}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>

            {/* Institute Details Card */}
            <Grid item xs={12} md={4} sx={{ height: '100%', overflowY: 'auto', p: 1 }}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>Institute Details</Typography>
                  <Divider sx={{ mb: 2 }} />
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Designation"
                        name="designation"
                        value={formData.designation ?? ""}
                        onChange={handleChange}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Mobile No"
                        name="mobileNo"
                        value={formData.mobileNo ?? ""}
                        onChange={handleChange}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        select
                        label="Institute Type"
                        name="instituteType"
                        value={formData.instituteType ?? ""}
                        onChange={handleChange}
                      >
                        <MenuItem value="">Select Institute Type</MenuItem>
                        {includeCurrentString(
                          PARTNER_INSTITUTE_TYPES,
                          formData.instituteType
                        ).map((type) => (
                          <MenuItem key={type} value={type}>{type}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        select
                        label="Contract Type"
                        name="contractType"
                        value={formData.contractType ?? ""}
                        onChange={handleChange}
                      >
                        <MenuItem value="">Select Contract Type</MenuItem>
                        {includeCurrentString(
                          PARTNER_CONTRACT_TYPES,
                          formData.contractType
                        ).map((type) => (
                          <MenuItem key={type} value={type}>{type}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="University"
                        name="university"
                        value={formData.university ?? ""}
                        onChange={handleChange}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Commission Percent"
                        name="commissionPercent"
                        value={formData.commissionPercent ?? ""}
                        onChange={handleChange}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        select
                        label="Conducted By"
                        name="conductedBy"
                        value={formData.conductedBy ?? ""}
                        onChange={handleChange}
                      >
                        <MenuItem value="">Select Conducted By</MenuItem>
                        {includeCurrentOption(
                          conductedByOptions,
                          formData.conductedBy
                        ).map((option) => (
                          <MenuItem key={option.value} value={option.value}>
                            {option.label}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Remark"
                        name="remark"
                        value={formData.remark ?? ""}
                        onChange={handleChange}
                        multiline
                        rows={3}
                      />
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>

            {/* Documents Card */}
            <Grid item xs={12} md={3} sx={{ height: '100%', overflowY: 'auto', p: 1 }}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>Documents</Typography>
                  <Divider sx={{ mb: 2 }} />
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        type="file"
                        label="Contract PDF"
                        name="contract"
                        onChange={(e) => handleFileChange('contract', e.target.files[0])}
                        InputLabelProps={{ shrink: true }}
                      />
                      {existingFiles.contractPdf && (
                        <Link href={existingFiles.contractPdf} target="_blank" rel="noopener noreferrer" variant="caption">
                          View document
                        </Link>
                      )}
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        type="file"
                        label="Commission Agreement"
                        name="commission"
                        onChange={(e) => handleFileChange('commission', e.target.files[0])}
                        InputLabelProps={{ shrink: true }}
                      />
                      {existingFiles.commissionPdf && (
                        <Link href={existingFiles.commissionPdf} target="_blank" rel="noopener noreferrer" variant="caption">
                          View document
                        </Link>
                      )}
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        type="file"
                        label="PAN Card"
                        name="pan"
                        onChange={(e) => handleFileChange('pan', e.target.files[0])}
                        InputLabelProps={{ shrink: true }}
                      />
                      {existingFiles.panPdf && (
                        <Link href={existingFiles.panPdf} target="_blank" rel="noopener noreferrer" variant="caption">
                          View document
                        </Link>
                      )}
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        type="file"
                        label="GST Certificate"
                        name="gst"
                        onChange={(e) => handleFileChange('gst', e.target.files[0])}
                        InputLabelProps={{ shrink: true }}
                      />
                      {existingFiles.gstPdf && (
                        <Link href={existingFiles.gstPdf} target="_blank" rel="noopener noreferrer" variant="caption">
                          View document
                        </Link>
                      )}
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 2, borderTop: 1, borderColor: 'divider', justifyContent: 'space-between' }}>
        <Button 
          onClick={handleDeletePartner}
          color="error"
          variant="outlined"
          disabled={loading}
        >
          Delete Partner
        </Button>
        <Box>
          <Button 
            onClick={onClose} 
            color="primary" 
            variant="outlined"
            sx={{ mr: 1 }}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            color="primary" 
            variant="contained"
            disabled={loading}
          >
            {loading ? 'Saving...' : 'Save Changes'}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
};

export default PatnerEdit;
