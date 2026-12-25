# Inquiry Management backend changes needed

- `POST /createEnquiry` binds the `enquiry`, `image`, `document1`,
  `document2`, `continentId`, `countryId`, `universityId`, `stateId`,
  `cityId`, and `collegeId` parts/parameters. It does not bind `streamId`,
  and `EnquiryServiceImpl.createEnquiry` does not set the
  `AbroadEnquiry.abroadStream` relationship. The frontend stores the stream
  name in the inquiry's `stream` field and no longer sends an unbound
  `streamId`. If the relationship is required, the backend must accept
  `streamId`, resolve the `AbroadStream`, and persist the relationship.
  The create controller also does not bind `courseId`; the frontend sends the
  selected course name in `courseName` instead.
- `GET /inquiry-counts` does not accept `branchCode`; daily counts therefore
  remain global. The frontend only sends the selected branch to graph routes
  that accept it (`/dashboard/count/by-course`, `/dashboard/count/by-stream`,
  `/dashboard/count/by-conduct`, `/dashboard/stream/by-month`,
  `/dashboard/course/by-month`, and `/dashboard/conduct/by-month`). Add
  optional `branchCode` filtering to `/inquiry-counts` if branch-specific
  daily counts are required.
