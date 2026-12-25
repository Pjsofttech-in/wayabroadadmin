// npm run build npm run preview

import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Box, Button, Stack, Paper } from "@mui/material";
import LoadingOverlay from "../Common/LoadingOverlay";

const navItems = [
  { label: "Dashboard", to: "/wayabroadadmin/admin/abroadinquiry" },
  { label: "Add Inquiry", to: "/wayabroadadmin/admin/abroadinquiry/abroadinquiryForm" },
  { label: "Inquiry List", to: "/wayabroadadmin/admin/abroadinquiry/abroadinquiryList" },
  { label: "To Do List", to: "/wayabroadadmin/admin/abroadinquiry/abroadinquiryTodo" },
  { label: "Feedback", to: "/wayabroadadmin/admin/abroadinquiry/abroadinquiryFeedback" },
  { label: "QR Code", to: "/wayabroadadmin/admin/abroadinquiry/qr-code" },
];


const InquirySidebar = () => {
  const location = useLocation();
  const [loading, setLoading] = useState(false);

  // Track route changes
  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1000); // Adjust delay as needed
    return () => clearTimeout(timer);
  }, [location.pathname]);

  return (
    <Box>
      <Paper
        elevation={3}
        sx={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: "5px",
          backgroundColor: "#2980B9",
          padding: "8px",
          borderRadius: "30px",
          boxShadow: "0px 2px 5px rgba(0, 0, 0, 0.1)",
          border: "1px solid black",
          overflowX: "auto",
          maxWidth: "100%"
        }}
      >
        <Stack direction="row" spacing={2} sx={{ justifyContent: "space-evenly", width: "max-content", minWidth: "100%", flexWrap: "nowrap" }}>
          {navItems.map((item, index) => {
            const isActive = location.pathname === item.to;

            return (
              <NavLink
                key={index}
                to={item.to}
                style={{ textDecoration: "none", flex: "1 0 auto", whiteSpace: "nowrap" }}
              >
                <Button
                  fullWidth
                  sx={{
                    padding: "4px 10px",
                    fontSize: "12px",
                    fontWeight: isActive ? "bold" : "normal",
                    textAlign: "center",
                    color: isActive ? "black" : "white",
                    backgroundColor: isActive ? "white" : "transparent",
                    borderRadius: "30px",
                    textTransform: "none",
                    border: isActive ? "1px solid black" : "",
                    cursor: "pointer",
                    boxShadow: isActive ? "0px 4px 8px rgba(0, 0, 0, 0.2)" : "none",
                    transition: "background-color 0.3s ease, color 0.3s ease",
                    "&:hover": {
                      backgroundColor: isActive ? "#f5f5f5" : "#1f618d",
                    },
                  }}
                >
                  {item.label}
                </Button>
              </NavLink>
            );
          })}
        </Stack>
      </Paper>

      <Box sx={{ position: "relative" }}>
        <LoadingOverlay loading={loading} />
        <Outlet />
      </Box>
    </Box>
  );
};

export default InquirySidebar;