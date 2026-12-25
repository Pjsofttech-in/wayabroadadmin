// Role based access for the three logins: superAdmin, branch, staff.
// Route and action checks here are a UI safeguard only. The backends must
// enforce the same rules, because anything in the browser can be changed.

const BASE = "/wayabroadadmin/admin";
const ALL = ["superAdmin", "branch", "staff"];
const ADMIN_BRANCH = ["superAdmin", "branch"];

// First matching prefix wins, so keep specific paths above general ones.
// superAdmin can open everything; a path missing here is superAdmin only.
const ROUTE_RULES = [
  ["dashboard", ALL],
  ["profile", ALL],
  ["abroadinquiry", ALL],
  ["application", ALL],
  ["registration/list", ["superAdmin"]],
  ["registration/edit", ["superAdmin"]],
  ["registration", ALL],
  ["incomeexpense", ALL],
  ["seminars/dashboard", ["superAdmin"]],
  ["seminars/create", ["superAdmin"]],
  ["seminars", ALL],
  ["courcefinder", ALL],
  ["jobs/create", ["superAdmin"]],
  ["jobs/settings", ["superAdmin"]],
  ["jobs", ADMIN_BRANCH],
];

export const canAccessPath = (pathname, role) => {
  if (!ALL.includes(role)) return false;
  if (role === "superAdmin") return true;

  // React Router matches case-insensitively and on the decoded path.
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return false;
  }
  path = path.toLowerCase().replace(/\/{2,}/g, "/").replace(/\/+$/, "");

  const base = BASE.toLowerCase();
  if (path === base) return true;
  if (!path.startsWith(`${base}/`)) return false;

  const rest = path.slice(base.length + 1);
  const rule = ROUTE_RULES.find(
    ([prefix]) => rest === prefix || rest.startsWith(`${prefix}/`)
  );
  return Boolean(rule && rule[1].includes(role));
};
