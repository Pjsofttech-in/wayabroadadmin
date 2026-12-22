// Limits come from AbroadJobCompany: name VARCHAR(50), officialWebsiteLink VARCHAR(75).
export const COMPANY_NAME_MAX = 50;
export const COMPANY_LINK_MAX = 75;

export const isHttpUrl = (value) => {
  try {
    const url = new URL(String(value).trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

// Job.jobApplyLink is optional and has no length limit in the backend (TEXT column).
// Returns an error text, or "" when the value is empty or a valid http(s) link.
export const validateApplyLink = (value) => {
  const link = String(value ?? "").trim();
  if (!link) return "";
  return isHttpUrl(link) ? "" : "Enter a valid link starting with http:// or https://";
};

export const EMPTY_COMPANY_FORM = { name: "", officialWebsiteLink: "", information: "" };

export const companyFormFrom = (company) => ({
  name: company?.name ?? "",
  officialWebsiteLink: company?.officialWebsiteLink ?? "",
  information: company?.information ?? "",
});

export const validateCompanyForm = (form) => {
  const errors = {};
  const name = form.name.trim();
  if (!name) errors.name = "Company name is required.";
  else if (name.length > COMPANY_NAME_MAX) errors.name = `Name cannot exceed ${COMPANY_NAME_MAX} characters.`;
  const link = form.officialWebsiteLink.trim();
  if (link) {
    if (link.length > COMPANY_LINK_MAX) errors.officialWebsiteLink = `Website link cannot exceed ${COMPANY_LINK_MAX} characters.`;
    else if (!isHttpUrl(link)) errors.officialWebsiteLink = "Enter a valid link starting with http:// or https://";
  }
  return errors;
};

// keepLogoUrl: current logo URL only when the logo must be kept (see useImageUpload).
export const buildCompanyPayload = (form, keepLogoUrl = "") => ({
  name: form.name.trim(),
  information: form.information.trim() || null,
  officialWebsiteLink: form.officialWebsiteLink.trim() || null,
  companyLogoImg: keepLogoUrl || "",
});
