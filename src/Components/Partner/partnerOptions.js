export const PARTNER_CONTRACT_TYPES = [
  "Partner Uni (In)",
  "Partner Uni (MH)",
  "Partner Uni (Ab)",
  "Partner Collage (In)",
  "Partner Collage (MH)",
  "Partner Collage (Ab)",
  "Partner Agency (In)",
  "Partner Agency (Ab)",
  "Partner Agency (Both)",
  "Our Franchise (In)",
  "Our Franchise (Ab)",
  "Individual Partner",
  "Partner/Franchise",
  "Partner Classes",
];

export const PARTNER_INSTITUTE_TYPES = [
  "Private",
  "Government",
  "Deemed University",
  "College",
  "Agency",
  "German classes",
  " French classes",
  "Neet classes",
  "JEE classes",
  "ILETS / TOEFL classes",
  "Other",
];

export const PARTNER_STATUS_OPTIONS = [
  { value: "interested", label: "Interested" },
  { value: "not_interested", label: "Not Interested" },
  { value: "meeting_scheduled", label: "Meeting Scheduled" },
  { value: "onboard", label: "Onboard" },
  { value: "ringing", label: "Ringing" },
];

export const includeCurrentString = (values, currentValue) => {
  if (currentValue == null || currentValue === "" || values.includes(currentValue)) {
    return values;
  }
  return [currentValue, ...values];
};

export const includeCurrentOption = (options, currentValue) => {
  if (
    currentValue == null ||
    currentValue === "" ||
    options.some((option) => option.value === currentValue)
  ) {
    return options;
  }
  return [{ value: currentValue, label: String(currentValue) }, ...options];
};

export const mapConductedByOptions = (items) =>
  (Array.isArray(items) ? items : [])
    .map((item) => {
      const value = typeof item === "string"
        ? item
        : item?.conductBy ?? item?.name ?? item?.conductedBy ?? item?.value ?? "";
      if (!value) return null;
      const label = typeof item === "string"
        ? item
        : item?.label ?? item?.name ?? item?.conductedBy ?? value;
      return { value, label };
    })
    .filter(Boolean);
