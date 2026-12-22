import { useEffect, useState } from "react";

// Frontend guard only: the server's multipart limit is not visible in the backend code.
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

// Returns an error text, or "" when the file is acceptable.
export const validateImageFile = (file) => {
  if (!file) return "";
  if (!String(file.type || "").startsWith("image/")) return "Choose an image file (JPG, PNG or WebP).";
  if (file.size > IMAGE_MAX_BYTES) return "Image must be 5 MB or smaller.";
  return "";
};

/**
 * Image state for forms that upload one optional image together with a JSON body
 * (Seminar image, Company logo).
 * - `file`    new file chosen by the admin
 * - `keepUrl` current image URL to send back as the "keep" URL so the backend keeps it
 *             (blank when the image is replaced or removed). The backend deletes the stored
 *             image whenever that URL is blank, and ignores an uploaded file whenever it is not.
 */
export default function useImageUpload(initialUrl = "") {
  const [existingUrl, setExistingUrl] = useState(initialUrl || "");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [removed, setRemoved] = useState(false);
  const [error, setError] = useState("");

  // Release the previous object URL when it changes and on unmount.
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const pick = (selected) => {
    const problem = validateImageFile(selected);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    setFile(selected);
    setRemoved(false);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const remove = () => {
    setFile(null);
    setPreviewUrl("");
    setRemoved(true);
    setError("");
  };

  const reset = (url = "") => {
    setExistingUrl(url || "");
    setFile(null);
    setPreviewUrl("");
    setRemoved(false);
    setError("");
  };

  return {
    file,
    error,
    pick,
    remove,
    reset,
    shownUrl: previewUrl || (removed ? "" : existingUrl),
    keepUrl: !file && !removed ? existingUrl : "",
  };
}
