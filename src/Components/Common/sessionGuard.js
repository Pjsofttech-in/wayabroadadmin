// Request checks shared by both API clients: expired sessions, and the
// Branch / Staff permission flags before any create, update or delete.
import axios from "axios";
import { message } from "antd";
import { isTokenValid } from "./authUtils";

const AUTH_BASE_URL =
  import.meta.env.VITE_ADMIN_API_BASE_URL || "http://localhost:8080";

// These use POST but only read data.
const READ_ONLY_POSTS = [
  "/getAllPartners",
  "/filterBecomePartner",
  "/job-applications/admin/search",
  "/filter",
];

const ACTIONS = { post: "Post", put: "Put", patch: "Put", delete: "Delete" };
const LABELS = { Post: "create", Put: "update", Delete: "delete" };
const CACHE_MS = 60 * 1000;

let cache = { token: null, at: 0, request: null };
let expiring = false;

export const endSession = () => {
  if (expiring) return;
  expiring = true;
  sessionStorage.clear();
  message.warning("Session expired. Please login again.");
  setTimeout(() => window.location.assign("/wayabroadadmin"), 800);
};

const loadPermissions = (role, token) => {
  const fresh = cache.token === token && Date.now() - cache.at < CACHE_MS;
  if (fresh) return cache.request;

  const email = sessionStorage.getItem("email");
  const url = role === "branch" ? "/permissionForBranch" : "/permissionForStaff";
  const params = role === "branch" ? { branchEmail: email } : { staffEmail: email };

  const request = axios
    .get(`${AUTH_BASE_URL}${url}`, {
      params,
      headers: { Authorization: `Bearer ${token}` },
    })
    .then((response) => response.data)
    .catch((error) => {
      cache = { token: null, at: 0, request: null };
      throw error;
    });

  cache = { token, at: Date.now(), request };
  return request;
};

const reject = (config, status, text) => {
  message.error(text);
  const error = new Error(text);
  error.config = config;
  // Same shape as a server error, so existing screens can read the message.
  error.response = { status, data: { message: text }, config };
  return Promise.reject(error);
};

export const guardRequest = async (config) => {
  if (config.skipAuth === true) return config;

  const token = sessionStorage.getItem("authToken");
  if (!token) return config;

  if (!isTokenValid()) {
    endSession();
    return reject(config, 401, "Session expired. Please login again.");
  }

  const role = sessionStorage.getItem("role");
  const action = ACTIONS[(config.method || "get").toLowerCase()];
  if (!action || (role !== "branch" && role !== "staff")) return config;

  const path = (config.url || "").split("?")[0];
  if (action === "Post" && READ_ONLY_POSTS.includes(path)) return config;

  let permissions;
  try {
    permissions = await loadPermissions(role, token);
  } catch {
    return reject(config, 403, "Could not check your permissions. Please try again.");
  }

  const flag = `${role === "branch" ? "cand" : "cans"}${action}`;
  if (permissions?.[flag] !== true) {
    return reject(config, 403, `You do not have permission to ${LABELS[action]} records.`);
  }
  return config;
};
