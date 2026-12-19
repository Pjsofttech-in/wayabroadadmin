import { useEffect, useState } from "react";
import { validateImageFile } from "./seminarUtils";

/**
 * Image state for the seminar form.
 * - `file`    new file chosen by the admin (sent as "seminar-image")
 * - `keepUrl` current image URL to send back as imageS3Url so the backend keeps it
 *             (blank when the image is replaced or removed)
 */
export default function useSeminarImage(initialUrl = "") {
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
