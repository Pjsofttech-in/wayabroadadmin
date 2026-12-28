import React from "react";
import { Alert, Box, Typography } from "@mui/material";

const AbroadInquiryFeedback = () => (
  <Box sx={{ p: { xs: 2, sm: 3 } }}>
    <Typography variant="h4" component="h1" gutterBottom>
      Student Feedback
    </Typography>
    <Alert severity="info">Feedback is not available yet.</Alert>
  </Box>
);

export default AbroadInquiryFeedback;
