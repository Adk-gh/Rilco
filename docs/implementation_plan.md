# Convert Frontend from Generic Scaffold to Prototype-Based React Components

The frontend files currently contain generic placeholder code. The actual UI exists as 18 detailed HTML prototypes in `prototype/`. This plan rewrites every React component/page to faithfully match those prototypes.

## User Review Required

> \[!IMPORTANT]
> This is a **major rewrite** of \~60+ files. Every page and component will be overwritten with prototype-derived code. The existing generic scaffold content will be **completely replaced**.

> \[!IMPORTANT]
> **Font Awesome dependency** — Your prototypes use Font Awesome 6.4. I'll add `@fortawesome/fontawesome-free` to `package.json` and import it in `global.css` instead of the CDN `<script>` tag used in the prototypes.

> \[!IMPORTANT]
> **TailwindCSS** — Your prototypes use Tailwind via CDN. The existing Vite project already has Tailwind configured. I'll use the same Tailwind classes from your prototypes directly.

## Open Questions

> \[!NOTE]
> **Driver layout: Mobile-first vs Desktop?** Your driver prototypes use a mobile-first layout with a floating bottom nav bar (no sidebar). Should the driver pages remain mobile-only, or should I add a responsive desktop sidebar too? I'll default to matching the prototype exactly (mobile-first with bottom nav).

> \[!NOTE]
> **Two driver dashboard versions** — You have `driver/drivers-dashboard.html` (simple punch grid) and `driver/dtr/drivers-dashboard.html` (trip-based clock-in with leg tracking). Which one should be the primary `DriverDashboardPage`? I'll use the **dtr version** (trip-based) as it's more complete, and map the simpler one to `DriverDTRDashboardPage`.

## Proposed Changes

### Design System Analysis from Prototypes

| Token       | Value                                                                                                                                                       |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Font        | `Inter` (weights 400,500,600,700), `IBM Plex Mono` for timesheet numbers                                                                                    |
| Icons       | Font Awesome 6.4 (`fas fa-*`)                                                                                                                               |
| Card radius | `rounded-[24px]` (large), `rounded-[20px]` (medium), `rounded-xl` (inputs/buttons)                                                                          |
| Shadows     | `shadow-sm` for cards, `shadow-lg` for modals                                                                                                               |
| Colors      | Zinc palette primary. Status: emerald (active/on-time), amber (late/pending/on-leave), rose (absent/rejected), orange (overtime), blue (in-transit/regular) |
| Body        | `bg-zinc-50 text-zinc-900`                                                                                                                                  |
| Sidebar     | `w-64 bg-white border-r border-zinc-200` — Admin says "Admin Panel", Employee says "Employee Portal", Safety says "Safety Portal"                           |
| Header      | `bg-zinc-50/80 backdrop-blur-md border-b border-zinc-200/60` with user avatar (initials circle)                                                             |
| Labels      | `text-[10px]/[11px] font-bold uppercase tracking-widest text-zinc-400/500`                                                                                  |

***

### Phase 1: Dependencies & Global Styles

#### \[MODIFY] [package.json](file:///c:/Users/HP/RILCO%20SYS/frontend/package.json)

* Add `@fortawesome/fontawesome-free`
* Add `@types/react-router-dom` to devDependencies

#### \[MODIFY] [global.css](file:///c:/Users/HP/RILCO%20SYS/frontend/src/styles/global.css)

* Import Inter + IBM Plex Mono from Google Fonts
* Import Font Awesome CSS
* Add custom scrollbar styles, `.mono` utility, animation keyframes from prototypes

#### \[MODIFY] [index.html](file:///c:/Users/HP/RILCO%20SYS/frontend/index.html)

* Add Google Fonts preconnect links in `<head>`

***

### Phase 2: Shared Layout Components

#### \[MODIFY] [Sidebar.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/components/layout/Sidebar.tsx)

Rewrite to match prototype sidebar exactly:

* RILCO Builder logo with `fa-building` icon in zinc-900 rounded box
* Role-based subtitle ("Admin Panel" / "Employee Portal" / "Safety Portal")
* Nav items with `rounded-xl` pill style, active item = `bg-zinc-100 text-zinc-900 font-semibold`
* Logout link at bottom with `hover:text-red-600 hover:bg-red-50`
* Different nav items per role (admin has 7 items, employee has 3+profile, safety has 3+profile)

#### \[MODIFY] [Header.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/components/layout/Header.tsx)

* Backdrop-blur header with page title + subtitle
* User avatar circle (initials, zinc-900 bg for admin, blue-100 for employee, amber-100 for safety)
* User name + role label

#### \[MODIFY] [AdminLayout.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/layouts/AdminLayout.tsx)

* `flex h-screen overflow-hidden` wrapper → Sidebar + Main content area with header

#### \[MODIFY] [EmployeeLayout.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/layouts/EmployeeLayout.tsx)

* Same desktop sidebar layout but with Employee Portal nav items (My DTR, Leave Application, Company Procedures, My Profile)

#### \[MODIFY] [DriverLayout.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/layouts/DriverLayout.tsx)

* Mobile-first layout: sticky header + floating bottom nav (pill-shaped, `rounded-full`, icons only: home, route, clock, user)
* No sidebar — matches driver prototype exactly

***

### Phase 3: Admin Pages (7 pages from prototypes)

Each page will be rewritten to match the exact HTML structure and Tailwind classes from the prototype.

#### \[MODIFY] [AdminDashboardPage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/admin/AdminDashboardPage.tsx)

From `admin/admin-dashboard.html`: 4 stat cards (Total Employees, Present Today, Absent Today, Pending Leaves), Quick Actions bar, Today's Attendance table, Pending Leave Requests list with approve/reject buttons.

#### \[MODIFY] [AdminEmployeesPage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/admin/AdminEmployeesPage.tsx)

From `admin/admin-employees.html`: Search + department filter, "Add Employee" button, employee directory table (initials avatar, name, ID, contact, department, employment type badge, status badge, view/edit actions), Employee Details Modal, Add Employee Modal with full form.

#### \[MODIFY] [AdminTimesheetPage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/admin/AdminTimesheetPage.tsx)

From `admin/admin-timesheet.html`: Complex timesheet with search, period selector, expand/export/approve controls, summary strip, collapsible per-employee DTR cards with editable ledger table, detail modal with morning/afternoon/OT shifts.

#### \[MODIFY] [AdminLeavePage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/admin/AdminLeavePage.tsx)

From `admin/admin-leave.html`: Tab bar (Pending/Approved/Rejected with counts), grid of leave request cards, approve/reject actions, empty state.

#### \[MODIFY] [AdminProjectsPage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/admin/AdminProjectsPage.tsx)

From `admin/admin-projects.html`: Search + "New Project" button, projects table (name, client, location, status, edit/delete), Add/Edit Project modal with category, dates, multi-select employees.

#### \[MODIFY] [AdminProceduresPage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/admin/AdminProceduresPage.tsx)

From `admin/admin-procedures.html`: "Add New Procedure" inline form, search bar, procedure list table with dark header row, edit/delete per row.

#### \[MODIFY] [AdminReportsPage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/admin/AdminReportsPage.tsx)

From `admin/admin-reports.html`: Grid of report cards (Payroll Hours Export, Daily DTR Log) with icons, descriptions, date pickers, download buttons.

***

### Phase 4: Auth Pages (1 page from prototype)

#### \[MODIFY] [LoginPage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/auth/LoginPage.tsx)

From `admin/login.html`: Centered card layout, RILCO Builder logo with building icon, email/password inputs with zinc styling, sign-in button, demo quick-login chips (Admin, Driver, Office Staff, Safety Officer), footer copyright.

***

### Phase 5: Driver Pages (5 pages from prototypes)

#### \[MODIFY] [DriverDashboardPage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/driver/DriverDashboardPage.tsx)

From `driver/drivers-dashboard.html`: Simple 4-button punch grid (AM IN/OUT, PM IN/OUT) + OT buttons, trip details section (projects multi-select, locations multi-select, notes textarea), "Submit Daily Record" button.

#### \[MODIFY] [DriverDTRDashboardPage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/driver/DriverDTRDashboardPage.tsx)

From `driver/dtr/drivers-dashboard.html`: Trip-based clock system with active trip card (live elapsed time, project/location, switch site/clock out), trip log list with inline edit, daily summary, submit button.

#### \[MODIFY] [DriverTripsPage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/driver/DriverTripsPage.tsx)

From `driver/drivers-trips.html`: Active trip card (blue accent, in-transit badge), recent completed trips list.

#### \[MODIFY] [DriverWeeklyDTRPage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/driver/DriverWeeklyDTRPage.tsx)

From `driver/drivers-weeklyDTR.html`: Dark summary card (total hours, regular/OT breakdown), daily log list (Mon-Fri).

#### \[MODIFY] [DriverProfilePage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/driver/DriverProfilePage.tsx)

From `driver/drivers-profile.html`: Centered avatar with initials, name, role, info list (email, contact, license expiry), settings (change password, company policies), sign-out button.

***

### Phase 6: Employee Pages (5 pages from prototypes)

#### \[MODIFY] [OfficeStaffDTRPage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/employee/office-staff/OfficeStaffDTRPage.tsx)

From `employee/office-staffs/office-staffs-DTR.html`: Two-column layout — left: time clock (6 punch buttons) + dark summary card, right: weekly overview table with totals.

#### \[MODIFY] [OfficeStaffLeavePage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/employee/office-staff/OfficeStaffLeavePage.tsx)

From `employee/office-staffs/office-staffs-leave.html`: Leave balance cards (SIL, Vacation, Sick, Emergency), two-column: leave request form (radio-button type selector, dates, reason, attachment upload) + recent requests history.

#### \[MODIFY] [OfficeStaffProceduresPage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/employee/office-staff/OfficeStaffProceduresPage.tsx)

From `employee/office-staffs/office-staffs-procedures.html`: Read-only procedure table with search, document icons (PDF/Word), department tags, "View PDF" buttons.

#### \[MODIFY] [OfficeStaffProfilePage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/employee/office-staff/OfficeStaffProfilePage.tsx)

From `employee/office-staffs/office-staffs-profile.html`: Two-column: identity card (avatar, name, ID, department, employment, date hired) + settings form (contact info, change password).

#### \[MODIFY] [SafetyOfficerDashboardPage.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/pages/employee/safety-officer/SafetyOfficerDashboardPage.tsx)

From `employee/safety-officers/safety-officer-dashboard.html`: Hybrid layout — personal time clock + site overview stats (On-Site Now dark card, Active Overtime, Missing/Absent), live worker roster table with search/filter.

***

### Phase 7: Supporting Components

Rewrite the reusable components to match the exact patterns used in prototypes:

* **Common components**: Badge, Button, Card, EmptyState, Input, Modal, SearchInput, Select, Table — all updated to use the prototype's zinc-based design tokens
* **Dashboard components**: StatCard, AttendanceSummary — from admin-dashboard.html patterns
* **Employee components**: EmployeeTable, EmployeeDetailsModal, EmployeeForm — from admin-employees.html
* **Leave components**: LeaveTable, LeaveStatusBadge, LeaveRequestForm — from admin-leave.html and office-staffs-leave.html
* **Project components**: ProjectTable, ProjectForm — from admin-projects.html
* **Procedure components**: ProcedureList — from admin-procedures.html
* **Timesheet components**: TimesheetTable, WeeklySummary, DTRCard — from admin-timesheet.html
* **Trip components**: TripCard, TripTable — from drivers-trips.html
* **Report components**: ReportCard, ExportButton — from admin-reports.html

***

### Phase 8: Config & Navigation

#### \[MODIFY] [navigation.ts](file:///c:/Users/HP/RILCO%20SYS/frontend/src/config/navigation.ts)

Update to match exact nav items per role from prototypes:

* **Admin**: Dashboard, Employees, Timesheet, Leave Requests, Projects, Procedures, Reports
* **Employee**: My DTR, Leave Application, Company Procedures (+ My Profile in footer)
* **Safety Officer**: Live Roster, My DTR, Safety Procedures (+ My Profile in footer)
* **Driver**: Dashboard, Trips, Weekly DTR, Profile (bottom nav icons)

#### \[MODIFY] [roles.ts](file:///c:/Users/HP/RILCO%20SYS/frontend/src/config/roles.ts)

Update role definitions matching the login page demo accounts: admin, driver, employee (office staff), safety officer.

#### \[MODIFY] [AppRoutes.tsx](file:///c:/Users/HP/RILCO%20SYS/frontend/src/routes/AppRoutes.tsx)

Wire all routes to the correct layout + page combos.

***

## Verification Plan

### Manual Verification

1. Run `npm install` to install new dependencies
2. Run `npm run dev` to start the dev server
3. Verify each page renders without errors
4. Compare visually against prototype HTML files opened in browser side-by-side
5. Test navigation between pages via sidebar/bottom nav

### Build Check

* Run `npx tsc --noEmit` to check TypeScript compilation

