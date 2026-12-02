import React from "react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { Box, Button, Paper, Stack } from "@mui/material";
import { FEATURES_PATH, PAID_PLAN_BASE, SUBSCRIPTIONS_PATH } from "./paidPlanConfig";

// Tab bar + outlet for the Plan Management section (same look as the other section sidebars).
// Only the three essential areas are shown; create/edit/detail pages are reached from them.
const ITEMS = [
  { label: "Plans", to: PAID_PLAN_BASE, match: (p) => p === PAID_PLAN_BASE || p.startsWith(`${PAID_PLAN_BASE}/`) },
  { label: "Subscriptions", to: SUBSCRIPTIONS_PATH, match: (p) => p === SUBSCRIPTIONS_PATH || p.startsWith(`${SUBSCRIPTIONS_PATH}/`) },
  { label: "Features", to: FEATURES_PATH, match: (p) => p === FEATURES_PATH },
];

export default function PlanSidebar() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, "");
  const userRole = sessionStorage.getItem("role") || "";

  // Plan Management is superAdmin-only (same as the sidebar entry); block direct URL access.
  if (userRole !== "superAdmin") {
    return <Navigate to="/wayabroadadmin/admin/dashboard" replace />;
  }

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      <Paper
        elevation={2}
        sx={{
          display: "flex", justifyContent: "space-between", mb: 2, p: 1, borderRadius: "28px",
          backgroundColor: "#2980B9", border: "1px solid #1f5f89", overflowX: "auto",
        }}
      >
        <Stack direction="row" spacing={1} sx={{ width: "100%", minWidth: ITEMS.length * 130 }}>
          {ITEMS.map((item) => {
            const active = item.match(path);
            return (
              <NavLink key={item.to} to={item.to} style={{ textDecoration: "none", flex: 1 }}>
                <Button
                  fullWidth
                  sx={{
                    minHeight: 36, px: 1.5,
                    color: active ? "#17212b" : "#fff",
                    backgroundColor: active ? "#fff" : "transparent",
                    border: active ? "1px solid #1f2937" : "1px solid transparent",
                    borderRadius: "24px", textTransform: "none", fontSize: 12,
                    fontWeight: active ? 700 : 500, whiteSpace: "nowrap",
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
