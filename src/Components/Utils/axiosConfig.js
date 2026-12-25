import axios from "axios";
import { guardRequest, endSession } from "../Common/sessionGuard";

const BASE_URL =
  import.meta.env.VITE_ADMIN_API_BASE_URL || "http://localhost:8080";

const axiosInstance = axios.create({
  baseURL: BASE_URL,
});

// Never fall back to a hardcoded JWT. Attach only the current user's token.
axiosInstance.interceptors.request.use((config) => {
  config.headers = config.headers || {};
  const token = sessionStorage.getItem("authToken");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
    delete config.headers.authorization;
  }

  return guardRequest(config);
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && sessionStorage.getItem("authToken")) {
      endSession();
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
