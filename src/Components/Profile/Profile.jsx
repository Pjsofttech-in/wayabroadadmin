import React, { useEffect, useState } from "react";
import { Alert, Box, CircularProgress, Paper, Typography } from "@mui/material";
import axiosInstance from "../Utils/axiosConfig";

const ROLE_NAMES = { superAdmin: "Super Admin", branch: "Branch", staff: "Staff" };

// Read-only profile. Branch and Staff details come from the auth backend;
// Super Admin shows only the signed-in email.
const Profile = () => {
  const role = sessionStorage.getItem("role");
  const email = sessionStorage.getItem("email");
  const id = sessionStorage.getItem(role === "branch" ? "bid" : "staffId");
  const url = !id ? null
    : role === "branch" ? `/getBranchById/${id}`
    : role === "staff" ? `/getStaffById/${id}`
    : null;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(url));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!url) return;
    axiosInstance
      .get(url)
      .then((response) => setData(response.data))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [url]);

  const rows = [
    ["Role", ROLE_NAMES[role]],
    ["Name", data?.branchName || data?.staffName],
    ["Email", email],
    ["Branch Code", data?.branchCode || sessionStorage.getItem("branchCode")],
    ["Branch Head", data?.branchHeadName],
    ["Contact", data?.contact],
    ["Address", [data?.address, data?.city, data?.state, data?.pincode].filter(Boolean).join(", ")],
    ["Status", data?.status],
  ].filter(([, value]) => value);

  return (
    <Box sx={{ p: 2, maxWidth: 640 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>My Profile</Typography>
      {failed && <Alert severity="error" sx={{ mb: 2 }}>Could not load profile details.</Alert>}
      {loading ? (
        <CircularProgress />
      ) : (
        <Paper variant="outlined" sx={{ p: 2 }}>
          {rows.map(([label, value]) => (
            <Box key={label} sx={{ display: "flex", flexWrap: "wrap", py: 0.75 }}>
              <Typography sx={{ width: 140, color: "text.secondary" }}>{label}</Typography>
              <Typography sx={{ wordBreak: "break-word" }}>{value}</Typography>
            </Box>
          ))}
        </Paper>
      )}
    </Box>
  );
};

export default Profile;
