// Shared layout styles for the Seminar Management pages.

export const overviewGridSx = {
  display: "grid",
  gridTemplateColumns: {
    xs: "repeat(2, minmax(0, 1fr))",
    sm: "repeat(3, minmax(0, 1fr))",
    lg: "repeat(6, minmax(0, 1fr))",
  },
  gap: 1,
  mb: 1.25,
};

// Eight cards (the revenue and paid-registration cards were added): 4 per row on wide screens.
export const overviewGridWideSx = {
  ...overviewGridSx,
  gridTemplateColumns: {
    ...overviewGridSx.gridTemplateColumns,
    lg: "repeat(4, minmax(0, 1fr))",
  },
};

export const detailGridSx = {
  display: "grid",
  gridTemplateColumns: {
    xs: "minmax(0, 1fr)",
    sm: "repeat(2, minmax(0, 1fr))",
    md: "repeat(3, minmax(0, 1fr))",
  },
  gap: { xs: 1.25, sm: 1.5 },
};

export const fullRow = { gridColumn: "1 / -1" };

// Filter panel container shared by the list pages.
export const filterPanelSx = (open) => ({
  border: "1px solid #e2e8f0",
  borderRadius: 2,
  p: 1,
  mb: 1.25,
  display: { xs: open ? "grid" : "none", md: "grid" },
  gridTemplateColumns: {
    xs: "minmax(0, 1fr)",
    sm: "repeat(2, minmax(0, 1fr))",
    md: "repeat(3, minmax(0, 1fr))",
    lg: "repeat(4, minmax(0, 1fr))",
  },
  gap: 1,
  alignItems: "center",
  minWidth: 0,
  width: "100%",
  "& > *": { minWidth: 0, maxWidth: "100%" },
  "& .MuiFormControl-root": { minWidth: 0, width: "100%" },
});

export const tableSx = {
  "& .ant-table": { fontSize: 13 },
  "& .ant-table-thead > tr > th": { fontWeight: 600, whiteSpace: "nowrap", padding: "8px" },
  "& .ant-table-tbody > tr > td": { padding: "7px 8px" },
  "& .ant-table-tbody > tr": { cursor: "pointer" },
};
