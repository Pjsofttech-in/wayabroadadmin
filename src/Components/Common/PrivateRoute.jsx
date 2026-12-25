import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { isTokenValid } from "./authUtils";
import { canAccessPath } from "./accessControl";

const PrivateRoute = ({ children }) => {
  const { pathname } = useLocation();
  const role = sessionStorage.getItem("role");

  if (!isTokenValid() || !["superAdmin", "branch", "staff"].includes(role)) {
    sessionStorage.clear();
    return <Navigate to="/wayabroadadmin" replace />;
  }

  if (!canAccessPath(pathname, role)) {
    return <Navigate to="/wayabroadadmin/admin/dashboard" replace />;
  }

  return children;
};

export default PrivateRoute;
