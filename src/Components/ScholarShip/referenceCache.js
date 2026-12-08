import axiosInstance from "../Common/axiosConfig";

// Small cache for the Scholarship reference lists (study location, scholarship for, type,
// category). Every Scholarship tab needs the same lists, so without this each tab switch
// downloaded them all again. Requests for the same URL that are already running are shared,
// finished results are reused for a short time, and any create/update/delete made through
// `refApi` clears the cache so edits show up immediately.
const store = new Map();
const DEFAULT_TTL_MS = 2 * 60 * 1000;

const copy = (data) =>
  typeof structuredClone === "function" && data !== undefined ? structuredClone(data) : data;

export const cachedGet = (key, fetcher, ttlMs = DEFAULT_TTL_MS) => {
  const hit = store.get(key);
  if (hit?.promise) return hit.promise.then(copy);
  if (hit && Date.now() - hit.time < ttlMs) return Promise.resolve(copy(hit.data));

  const promise = fetcher().then(
    (data) => {
      store.set(key, { time: Date.now(), data });
      return data;
    },
    (error) => {
      store.delete(key);
      throw error;
    },
  );
  store.set(key, { promise });
  return promise.then(copy);
};

export const clearReferenceCache = () => store.clear();

// Same as axiosInstance for writes, but clears the cache once the request has finished.
const afterWrite = (request) => request.finally(clearReferenceCache);
export const refApi = {
  post: (...args) => afterWrite(axiosInstance.post(...args)),
  put: (...args) => afterWrite(axiosInstance.put(...args)),
  delete: (...args) => afterWrite(axiosInstance.delete(...args)),
};

// Auth-aware cache key so another login never sees the previous user's lists.
export const refKey = (path, role, email) => `ref:${path.replace(/^\/?/, "/")}|${role}|${email}`;
