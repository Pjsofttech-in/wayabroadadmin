import React from "react";
import { Box, Card, CardContent, Skeleton, Stack, Typography, alpha } from "@mui/material";

// Same card used by the Job List overview row.
export function OverviewCard({ title, value, icon, color, loading, onClick, selected, prefix = "" }) {
  const hasValue = value !== null && value !== undefined;
  return (
    <Card
      elevation={0}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-pressed={onClick ? Boolean(selected) : undefined}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      sx={{
        minWidth: 0,
        borderRadius: 3,
        cursor: onClick ? "pointer" : "default",
        border: `1px solid ${alpha(color, selected ? 0.75 : 0.2)}`,
        boxShadow: selected ? `0 0 0 3px ${alpha(color, 0.16)}` : "none",
        background: `linear-gradient(145deg, ${alpha(color, 0.095)} 0%, #ffffff 78%)`,
        transition: "transform 180ms ease, box-shadow 180ms ease",
        "&:hover": onClick
          ? { transform: "translateY(-2px)", boxShadow: `0 8px 20px ${alpha(color, 0.14)}` }
          : undefined,
      }}
    >
      <CardContent sx={{ p: { xs: 1, sm: 1.25 }, "&:last-child": { pb: { xs: 1, sm: 1.25 } } }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Box
            sx={{
              width: 34, height: 34, flex: "0 0 34px",
              display: "grid", placeItems: "center",
              borderRadius: 2, color, bgcolor: alpha(color, 0.12),
            }}
          >
            {React.cloneElement(icon, { sx: { fontSize: 20 } })}
          </Box>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              variant="overline" noWrap
              sx={{ display: "block", color: "text.secondary", fontSize: 10, lineHeight: 1.3, fontWeight: 700, letterSpacing: 0.5 }}
            >
              {title}
            </Typography>
            {loading && !hasValue ? (
              <Skeleton variant="text" width={52} sx={{ fontSize: 24 }} />
            ) : (
              <Typography sx={{ fontSize: { xs: 18, sm: 21 }, fontWeight: 750, lineHeight: 1.2, color: "#17212b" }}>
                {hasValue ? `${prefix}${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}` : "—"}
              </Typography>
            )}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

// Label + value pair used in the view-mode popups.
export function Field({ label, children, sx }) {
  return (
    <Box sx={{ minWidth: 0, ...sx }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", lineHeight: 1.3 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 500, wordBreak: "break-word" }} component="div">
        {children}
      </Typography>
    </Box>
  );
}
