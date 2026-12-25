import React from "react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { Box, Button, Paper, Stack } from "@mui/material";

const SEMINARS_BASE = "/wayabroadadmin/admin/seminars";

// Branch and Staff can view seminars and register people. Only superAdmin manages them.
const SEMINAR_ROLES = ["superAdmin", "branch", "staff"];
const VIEWER_PAGES = [`${SEMINARS_BASE}/list`, `${SEMINARS_BASE}/registrations`];

const items = [
  { label: "Dashboard", to: `${SEMINARS_BASE}/dashboard` },
  { label: "Create Seminar", to: `${SEMINARS_BASE}/create` },
  { label: "Seminar List", to: `${SEMINARS_BASE}/list` },
  { label: "Registrations", to: `${SEMINARS_BASE}/registrations` },
];

// Section wrapper for /seminars/*: pill tab bar + page outlet (same layout as JobsSidebar).
export default function SeminarsSidebar() {
  const { pathname } = useLocation();
  const userRole = sessionStorage.getItem("role") || "";

  // Typing a Seminar URL directly must not open the section for other roles
  // (same approach as Plan Management).
  if (!SEMINAR_ROLES.includes(userRole)) {
    return <Navigate to="/wayabroadadmin/admin/dashboard" replace />;
  }

  const isAdmin = userRole === "superAdmin";
  const path = pathname.toLowerCase().replace(/\/+$/, "");
  if (!isAdmin && !VIEWER_PAGES.includes(path)) {
    return <Navigate to={`${SEMINARS_BASE}/list`} replace />;
  }
  const visibleItems = isAdmin ? items : items.filter((item) => VIEWER_PAGES.includes(item.to));

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      <Paper
        elevation={2}
        sx={{
          display: "flex",
          justifyContent: "space-between",
          mb: 2,
          p: 1,
          borderRadius: "28px",
          backgroundColor: "#2980B9",
          border: "1px solid #1f5f89",
          overflowX: "auto",
        }}
      >
        <Stack direction="row" spacing={1} sx={{ width: "100%", minWidth: 520 }}>
          {visibleItems.map((item) => {
            const active = pathname === item.to;
            return (
              <NavLink key={item.to} to={item.to} style={{ textDecoration: "none", flex: 1 }}>
                <Button
                  fullWidth
                  sx={{
                    minHeight: 36,
                    px: 1.5,
                    color: active ? "#17212b" : "#fff",
                    backgroundColor: active ? "#fff" : "transparent",
                    border: active ? "1px solid #1f2937" : "1px solid transparent",
                    borderRadius: "24px",
                    textTransform: "none",
                    fontSize: 12,
                    fontWeight: active ? 700 : 500,
                    whiteSpace: "nowrap",
                    "&:hover": { backgroundColor: active ? "#f5f5f5" : "#1f618d" },
                  }}
                >
                  {item.label}
                </Button>
              </NavLink>
            );
          })}
        </Stack>
      </Paper>
      <Outlet />
    </Box>
  );
}
