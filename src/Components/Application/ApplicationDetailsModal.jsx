import React from "react";
import { Modal, Descriptions } from "antd";

const ApplicationDetailsModal = ({
  visible,
  onClose,
  application
}) => {
  const display = (value) =>
    value === null || value === undefined || value === "" ? "-" : String(value);

  const name = display(application?.fullName || application?.name);

  return (
    <Modal
      title={`Application Details${application ? ` - ${name}` : ""}`}
      open={visible}
      onCancel={onClose}
      footer={null}
      width={900}
    >
      {application ? (
        <Descriptions bordered column={{ xs: 1, sm: 2, lg: 2 }} size="small">
          <Descriptions.Item label="ID">{display(application.id)}</Descriptions.Item>
          <Descriptions.Item label="Full Name">{name}</Descriptions.Item>
          <Descriptions.Item label="Email">{display(application.email)}</Descriptions.Item>
          <Descriptions.Item label="Phone">{display(application.phone)}</Descriptions.Item>
          <Descriptions.Item label="Alternate Phone">{display(application.alternatePhone)}</Descriptions.Item>
          <Descriptions.Item label="Gender">{display(application.gender)}</Descriptions.Item>
          <Descriptions.Item label="Date of Birth">{display(application.dob)}</Descriptions.Item>
          <Descriptions.Item label="Passport No">{display(application.passportNo)}</Descriptions.Item>
          <Descriptions.Item label="Course">{display(application.course)}</Descriptions.Item>
          <Descriptions.Item label="Stream">{display(application.stream)}</Descriptions.Item>
          <Descriptions.Item label="Passout Year">{display(application.passoutYear)}</Descriptions.Item>
          <Descriptions.Item label="Percentage">{display(application.percentage)}</Descriptions.Item>
          <Descriptions.Item label="Country">{display(application.country)}</Descriptions.Item>
          <Descriptions.Item label="University">{display(application.university)}</Descriptions.Item>
          <Descriptions.Item label="Intake">{display(application.intake)}</Descriptions.Item>
          <Descriptions.Item label="Status">{display(application.status)}</Descriptions.Item>
          <Descriptions.Item label="Assigned Staff">{display(application.assignedStaffName || application.assignedStaffEmail)}</Descriptions.Item>
          <Descriptions.Item label="Created By">{display(application.createdByEmail)}</Descriptions.Item>
          <Descriptions.Item label="Branch">{display(application.branchCode)}</Descriptions.Item>
          <Descriptions.Item label="Created Date">{display(application.createdDateTime)}</Descriptions.Item>
          <Descriptions.Item label="Notes" span={2}>{display(application.notes)}</Descriptions.Item>
        </Descriptions>
      ) : (
        <Descriptions bordered column={1} size="small">
          <Descriptions.Item label="Application">-</Descriptions.Item>
        </Descriptions>
      )}
    </Modal>
  );
};

export default ApplicationDetailsModal;