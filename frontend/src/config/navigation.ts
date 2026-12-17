export type Role = "admin" | "employee" | "safety" | "driver";
export type NavItem = { label: string; to: string; icon: string };
export const navigation: Record<Role, NavItem[]> = {
  admin: [
    ["Dashboard", "/admin", "fa-chart-pie"],
    ["Employees", "/admin/employees", "fa-users"],
    ["Timesheet", "/admin/timesheet", "fa-clock"],
    ["Leave Requests", "/admin/leave", "fa-calendar-check"],
    ["Projects", "/admin/projects", "fa-building"],
    ["Procedures", "/admin/procedures", "fa-file-lines"],
    ["Reports", "/admin/reports", "fa-chart-column"],
  ].map(([label, to, icon]) => ({ label, to, icon })),
  // Profile lives in the header's user menu — not in the sidebar.
  employee: [
    ["My DTR", "/employee/dtr", "fa-clock"],
    ["Weekly DTR", "/employee/weekly-dtr", "fa-calendar-week"],
    ["Leave Application", "/employee/leave", "fa-calendar-plus"],
    ["Company Procedures", "/employee/procedures", "fa-file-lines"],
  ].map(([label, to, icon]) => ({ label, to, icon })),
  safety: [
    ["Live Roster", "/safety", "fa-helmet-safety"],
    ["My DTR", "/safety/dtr", "fa-clock"],
    ["Weekly DTR", "/safety/weekly-dtr", "fa-calendar-week"],
    ["Safety Procedures", "/safety/procedures", "fa-shield-halved"],
  ].map(([label, to, icon]) => ({ label, to, icon })),
  driver: [
    ["Home", "/driver", "fa-house"],
    ["Trips", "/driver/trips", "fa-route"],
    ["Weekly DTR", "/driver/weekly-dtr", "fa-clock"],
    ["Profile", "/driver/profile", "fa-user"],
  ].map(([label, to, icon]) => ({ label, to, icon })),
};

/**
 * Header metadata per route. The sticky header renders the entry matching the
 * current pathname, so every page gets a consistent title + description at the
 * top of the app (drivers keep their own in-page headers).
 */
export const pageHeaders: Record<string, { title: string; description: string }> = {
  // ── Admin ──────────────────────────────────────────────────────────────
  "/admin": {
    title: "Dashboard",
    description: "Company-wide attendance, hours, and workforce overview",
  },
  "/admin/employees": {
    title: "Employees",
    description: "Manage employee records, roles, and portal access",
  },
  "/admin/timesheet": {
    title: "Employee Timesheet",
    description: "Review, edit, and approve weekly DTR records",
  },
  "/admin/leave": {
    title: "Leave Requests",
    description: "Review and manage employee leave applications",
  },
  "/admin/projects": {
    title: "Projects",
    description: "Manage project sites and crew assignments",
  },
  "/admin/procedures": {
    title: "Procedures",
    description: "Publish and maintain company procedures",
  },
  "/admin/reports": {
    title: "Reports & Exports",
    description: "Generate operational and payroll-ready reports",
  },
  "/admin/profile": {
    title: "My Profile",
    description: "Manage your personal information and account",
  },

  // ── Employee (office / warehouse staff) ────────────────────────────────
  "/employee/dtr": {
    title: "Daily Time Record",
    description: "Clock in and out with selfie and site verification",
  },
  "/employee/weekly-dtr": {
    title: "Weekly DTR",
    description: "Track your daily hours and overtime for the week",
  },
  "/employee/leave": {
    title: "Leave Application",
    description: "Submit and track your leave requests",
  },
  "/employee/procedures": {
    title: "Company Procedures",
    description: "Access current policies and operating procedures",
  },
  "/employee/profile": {
    title: "My Profile",
    description: "Manage your personal information and account",
  },

  // ── Safety officer ─────────────────────────────────────────────────────
  "/safety": {
    title: "Live Site Roster",
    description: "Monitor attendance and workforce status across project sites",
  },
  "/safety/dtr": {
    title: "My Time Clock",
    description: "Clock in and out with selfie and site verification",
  },
  "/safety/weekly-dtr": {
    title: "Weekly DTR",
    description: "Track your daily hours and overtime for the week",
  },
  "/safety/procedures": {
    title: "Safety Procedures",
    description: "Create, manage, and distribute safety protocols and procedures",
  },
  "/safety/profile": {
    title: "My Profile",
    description: "Manage your personal information and safety certifications",
  },
};

/** Header metadata for the current pathname (falls back to a generic entry). */
export const getPageHeader = (pathname: string) =>
  pageHeaders[pathname] ?? { title: "RILCO Builders", description: "Workforce management portal" };
