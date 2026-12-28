import React, { useState, useEffect, useCallback } from "react";
import { Modal } from "antd";
import { Alert, Button } from "@mui/material";
import InquiryEdit from "./InquiryEdit";
import AlertService from "../../Common/AlertService";
import { getEnquiryById } from "./AbroadInquiryService";

export default function InquiryDetailsModal({
  visible: open, // Accept both 'visible' and 'open' for backward compatibility
  onClose,
  inquiry,
  onUpdate,
  onDelete
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formValues, setFormValues] = useState({});
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const fetchInquiryData = useCallback(async () => {
    if (!open || !inquiry?.id) return;

    setLoading(true);
    setLoadError(null);
    try {
      const role = sessionStorage.getItem('role');
      const email = sessionStorage.getItem('email');
      const branchCode = sessionStorage.getItem('branchCode');

      const inquiryData = await getEnquiryById(inquiry.id, role, email, branchCode);
      setFormValues(inquiryData);
    } catch (error) {
      const responseData = error?.response?.data;
      setLoadError({
        message:
          (typeof responseData === 'string' && responseData) ||
          responseData?.message ||
          responseData?.error ||
          responseData?.detail ||
          error?.message ||
          "Failed to load inquiry data",
        code: error?.code,
      });
    } finally {
      setLoading(false);
    }
  }, [open, inquiry]);

  useEffect(() => {
    fetchInquiryData();
  }, [fetchInquiryData]);

  // Removed handleFormChange as it's not needed in edit mode
  // The form state is managed internally by InquiryEdit component

  const handleSubmit = async (formData) => {
    setIsSubmitting(true);
    try {
      await onUpdate(formData);
      AlertService.success("Inquiry updated successfully!");
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClick = async () => {
    if (sessionStorage.getItem('role') === 'staff' || typeof onDelete !== 'function') return;

    const confirmed = await AlertService.confirm("Are you sure you want to delete this inquiry?");
    if (confirmed) {
      try {
        await onDelete();
        AlertService.success("Inquiry deleted successfully!");
        onClose();
      } catch (error) {
        AlertService.error(error.message || "Failed to delete inquiry");
      }
    }
  };

  return (
    <Modal
      title="Edit Inquiry"
      open={open}
      onCancel={onClose}
      footer={null}
      width={1200}
      zIndex={2500}
      style={{ zIndex: 2500 }}
      modalRender={modal => <div style={{ zIndex: 2500, position: 'relative' }}>{modal}</div>}
      confirmLoading={loading}
    >
      {loadError ? (
        <Alert
          severity={
            loadError.code === 'INQUIRY_NOT_FOUND'
              ? "info"
              : loadError.code === 'BRANCH_CODE_REQUIRED'
                ? "warning"
                : "error"
          }
          action={
            !['INQUIRY_NOT_FOUND', 'BRANCH_CODE_REQUIRED'].includes(loadError.code) ? (
              <Button
                color="inherit"
                size="small"
                onClick={fetchInquiryData}
              >
                Retry
              </Button>
            ) : null
          }
        >
          {loadError.message}
        </Alert>
      ) : (
        <InquiryEdit
          initialValues={formValues}
          onSubmit={handleSubmit}
          onDelete={handleDeleteClick}
          onClose={onClose}
          isSubmitting={isSubmitting}
          isEditMode={true}
          isLoading={loading}
        />
      )}
    </Modal>
  );
}