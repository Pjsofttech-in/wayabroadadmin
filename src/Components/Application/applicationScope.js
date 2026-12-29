export async function loadScopedApplications(
  { role, branchCode, email },
  { getAll, getByBranch }
) {
  if (role === "superAdmin") {
    return getAll();
  }

  if ((role === "branch" || role === "staff") && branchCode) {
    return getByBranch(branchCode);
  }

  if (email && role === "staff") {
    return getByBranch(branchCode);
  }

  return [];
}

export function getAssignedStaffValue(application) {
  return String(
    application?.assignedStaffName || application?.assignedStaffEmail || ""
  ).trim();
}

