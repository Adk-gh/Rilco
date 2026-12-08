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
  employee: [
    ["My DTR", "/employee/dtr", "fa-clock"],
    ["Leave Application", "/employee/leave", "fa-calendar-plus"],
    ["Company Procedures", "/employee/procedures", "fa-file-lines"],
    ["My Profile", "/employee/profile", "fa-user"],
  ].map(([label, to, icon]) => ({ label, to, icon })),
  safety: [
    ["Live Roster", "/safety", "fa-helmet-safety"],
    ["My DTR", "/employee/dtr", "fa-clock"],
    ["Safety Procedures", "/employee/procedures", "fa-shield-halved"],
    ["My Profile", "/employee/profile", "fa-user"],
  ].map(([label, to, icon]) => ({ label, to, icon })),
  driver: [
    ["Home", "/driver", "fa-house"],
    ["Trips", "/driver/trips", "fa-route"],
    ["Weekly DTR", "/driver/weekly-dtr", "fa-clock"],
    ["Profile", "/driver/profile", "fa-user"],
  ].map(([label, to, icon]) => ({ label, to, icon })),
};
