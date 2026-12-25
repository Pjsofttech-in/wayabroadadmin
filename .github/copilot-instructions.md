# WayAbroad Admin Panel (React 18, Vite, MUI, Ant Design)

- Roles in sessionStorage "role": superAdmin, branch, staff.
- Two backends: auth (Components/Utils/axiosConfig.js) and
  core (Components/Common/axiosConfig.js). Use the matching client.
- Route access rules: Components/Common/accessControl.js.
  Menu roles: Components/Layouts/SidebarNavigation.jsx. Keep both in step.
- Branch/Staff write permissions: Components/Common/sessionGuard.js.
- Never invent APIs, request fields or dummy data. If an API is missing,
  say so.
- Change only what the task needs. Keep existing patterns and working features.
- After changes, run `npm run build` and list the files changed.