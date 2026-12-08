# RILCO Hub System - Development Plan

> **Project:** RILCO Hub - Employee Attendance & Time Tracking System
> **Stack:** React + Ionic (Frontend) | Node.js + Express (Backend) | Supabase/PostgreSQL (Database)

***

## 📋 Project Summary

The **RILCO Hub** is a comprehensive web application for digitizing Daily Time Records (DTR), managing employee attendance, and streamlining field/administrative operations. It serves multiple user roles: **Admin**, **Office Staff**, **Warehouse Staff**, **Driver**, and **Safety Officer**.

***

## 🗂 Database Schema Design (Phase 0)

Before coding, we need to design the PostgreSQL schema in Supabase.

### Core Tables

| Table             | Purpose                                                             |
| ----------------- | ------------------------------------------------------------------- |
| `users`           | Employee profiles (extends Supabase auth.users)                     |
| `roles`           | User roles (Admin, Office Staff, Warehouse, Driver, Safety Officer) |
| `projects`        | Available projects/locations (e.g., ANNE KLEIN, LACOSTE)            |
| `attendance_logs` | Individual time punch records (AM\_IN, AM\_OUT, PM\_IN, PM\_OUT)    |
| `overtime_logs`   | Overtime records                                                    |
| `leaves`          | Leave applications                                                  |
| `procedures`      | SOPs and safety protocols                                           |
| `driver_trips`    | Driver trip logs with status updates                                |

### Relationships

```
users (1) ─── (N) attendance_logs
users (1) ─── (N) overtime_logs
users (1) ─── (N) leaves
users (1) ─── (N) driver_trips
projects (1) ─── (N) driver_trips
users (1) ─── (1) roles
```

***

## 🏗️ Development Phases

### Phase 1: Foundation & Authentication

**Duration:** 2-3 days

**Goals:**

* [ ] Set up Supabase database with all tables
* [ ] Implement Supabase RLS (Row Level Security) policies
* [ ] Complete user authentication (register, login, logout)
* [ ] Create role-based access control (RBAC) middleware
* [ ] Build basic user profile management

**Backend Files to Create:**

* `src/models/user.model.js` - User CRUD with role assignment
* `src/models/role.model.js` - Role management
* `src/middleware/rbac.js` - Role-based access control
* `src/routes/profile.routes.js` - User profile endpoints

**Frontend Files to Create:**

* `src/contexts/UserContext.jsx` - User profile & role state
* `src/pages/profile/ProfilePage.jsx` - User profile view/edit
* `src/components/common/PrivateRoute.jsx` - Protected route wrapper

***

### Phase 2: Core DTR Module (Time Punching)

**Duration:** 3-4 days

**Goals:**

* [ ] Create attendance logging (AM IN/OUT, PM IN/OUT)
* [ ] Create overtime logging (OT IN/OUT)
* [ ] Implement time validation (prevent overlapping punches)
* [ ] Build weekly summary calculation (Regular Hours vs OT Hours)
* [ ] Exempt Admin from time punching

**Backend Files to Create:**

* `src/models/attendance.model.js` - Attendance CRUD
* `src/models/overtime.model.js` - Overtime CRUD
* `src/controllers/attendance.controller.js` - Attendance logic
* `src/validators/attendance.validator.js` - Time validation rules
* `src/routes/attendance.routes.js` - Attendance endpoints

**Frontend Files to Create:**

* `src/pages/attendance/DTRPage.jsx` - Main DTR punching interface
* `src/pages/attendance/WeeklySummaryPage.jsx` - Weekly summary view
* `src/components/attendance/TimePunchCard.jsx` - Time punch button component
* `src/components/attendance/TimePunchHistory.jsx` - History list

**UI Components:**

* Time punch buttons: Blue for Regular Time, Orange for Overtime
* Status display showing current punch state

***

### Phase 3: Leave Management

**Duration:** 2-3 days

**Goals:**

* [ ] Build leave application form
* [ ] Implement SIL (Service Incentive Leave) visibility rule
* [ ] Create leave approval workflow (for admins)
* [ ] View leave history

**Backend Files to Create:**

* `src/models/leave.model.js` - Leave CRUD
* `src/controllers/leave.controller.js` - Leave logic
* `src/routes/leave.routes.js` - Leave endpoints

**Frontend Files to Create:**

* `src/pages/leave/LeavePage.jsx` - Leave application
* `src/pages/leave/LeaveHistoryPage.jsx` - Leave history
* `src/components/leave/LeaveTypeSelector.jsx` - Leave type selection (with SIL logic)

***

### Phase 4: Driver Portal (Mobile PWA)

**Duration:** 3-4 days

**Goals:**

* [ ] Create mobile-optimized PWA interface
* [ ] Implement driver status updates (DRIVING, AVAILABLE, etc.)
* [ ] Build project/location multi-select dropdowns
* [ ] Create trip logging with remarks
* [ ] Add "Complete & Submit Daily DTR" button
* [ ] Implement fixed bottom navigation

**Backend Files to Create:**

* `src/models/trip.model.js` - Trip CRUD
* `src/controllers/driver.controller.js` - Driver-specific logic
* `src/routes/driver.routes.js` - Driver endpoints

**Frontend Files to Create:**

* `src/pages/driver/DriverDashboard.jsx` - Mobile driver home
* `src/pages/driver/TripLogPage.jsx` - Trip logging
* `src/pages/driver/DriverDTRPage.jsx` - Driver DTR submission
* `src/components/driver/StatusButton.jsx` - Status toggle buttons
* `src/components/driver/ProjectSelector.jsx` - Project/location multi-select
* `src/layouts/DriverLayout.jsx` - Mobile-optimized layout with bottom nav

**PWA Configuration:**

* `manifest.json` - PWA manifest
* Service worker registration
* Offline capability

***

### Phase 5: Admin & Supervisory Functions

**Duration:** 3-4 days

**Goals:**

* [ ] Build master timesheet table (Admin view)
* [ ] Filter by employee and week
* [ ] Edit missed time punches
* [ ] 12-hour AM/PM time format display
* [ ] Approve/reject weekly DTRs
* [ ] CSV export for payroll
* [ ] Safety Officer worker attendance view

**Backend Files to Create:**

* `src/controllers/admin.controller.js` - Admin-only operations
* `src/routes/admin.routes.js` - Admin endpoints
* `src/services/export.service.js` - CSV generation

**Frontend Files to Create:**

* `src/pages/admin/TimesheetPage.jsx` - Master timesheet
* `src/pages/admin/EmployeeListPage.jsx` - Employee management
* `src/pages/admin/ReportsPage.jsx` - Reports & export
* `src/pages/safety/WorkerAttendancePage.jsx` - Worker supervision
* `src/components/admin/TimesheetTable.jsx` - Editable timesheet
* `src/components/admin/EmployeeRow.jsx` - Employee row component
* `src/utils/timeFormatter.js` - Time formatting utilities

***

### Phase 6: Projects & Procedures

**Duration:** 2-3 days

**Goals:**

* [ ] Manage projects/locations (CRUD for Admin)
* [ ] Display procedures/SOPs
* [ ] Role-based access to procedures (Warehouse, Safety, Admin)

**Backend Files to Create:**

* `src/models/project.model.js` - Project/location CRUD
* `src/models/procedure.model.js` - Procedures CRUD
* `src/routes/project.routes.js` - Project endpoints
* `src/routes/procedure.routes.js` - Procedure endpoints

**Frontend Files to Create:**

* `src/pages/admin/ProjectsPage.jsx` - Project management
* `src/pages/admin/ProceduresPage.jsx` - Procedure management
* `src/pages/shared/ProceduresViewPage.jsx` - View procedures

***

### Phase 7: Dashboard & Reports

**Duration:** 2-3 days

**Goals:**

* [ ] Role-specific dashboards
* [ ] Attendance statistics/charts
* [ ] Quick action buttons
* [ ] Summary widgets

**Frontend Files to Create:**

* `src/pages/dashboard/AdminDashboard.jsx` - Admin overview
* `src/pages/dashboard/OfficeDashboard.jsx` - Office staff dashboard
* `src/pages/dashboard/WarehouseDashboard.jsx` - Warehouse dashboard
* `src/pages/dashboard/SafetyDashboard.jsx` - Safety officer dashboard
* `src/components/dashboard/StatCard.jsx` - Statistic card
* `src/components/dashboard/QuickActions.jsx` - Quick action buttons

***

### Phase 8: Polish & Optimization

**Duration:** 2 days

**Goals:**

* [ ] Add loading states and skeleton loaders
* [ ] Implement error boundaries
* [ ] Add toast notifications for actions
* [ ] Form validation with helpful messages
* [ ] Responsive design testing
* [ ] PWA install prompt
* [ ] Performance optimization

**Frontend Files to Create:**

* `src/components/common/LoadingSpinner.jsx` - Loading indicator
* `src/components/common/ErrorBoundary.jsx` - Error boundary
* `src/components/common/Toast.jsx` - Toast notifications
* `src/hooks/useToast.js` - Toast hook

***

## 📅 Recommended Timeline

| Phase   | Duration | Description            |
| ------- | -------- | ---------------------- |
| Phase 0 | 1 day    | Database schema design |
| Phase 1 | 2-3 days | Foundation & Auth      |
| Phase 2 | 3-4 days | Core DTR Module        |
| Phase 3 | 2-3 days | Leave Management       |
| Phase 4 | 3-4 days | Driver Portal (PWA)    |
| Phase 5 | 3-4 days | Admin Functions        |
| Phase 6 | 2-3 days | Projects & Procedures  |
| Phase 7 | 2-3 days | Dashboard & Reports    |
| Phase 8 | 2 days   | Polish & Optimization  |

**Total Estimated Time:** \~20-25 days

***

## 🔐 Access Control Matrix

| Module        | Admin |  Office | Warehouse | Driver |     Safety    |
| ------------- | :---: | :-----: | :-------: | :----: | :-----------: |
| Dashboard     |   ✅   | Limited |     ❌     | Mobile |    Limited    |
| Employees     |   ✅   |    ❌    |     ❌     |    ❌   |       ❌       |
| Projects      |   ✅   |    ❌    |     ❌     |    ✅   |       ❌       |
| Procedures    |   ✅   |    ❌    |     ✅     |    ❌   |       ✅       |
| Attendance    |  Own  |   Own   |    Own    |   Own  | Own + Workers |
| Leave         |   ✅   |   Own   |     ❌     |    ❌   |       ❌       |
| DTR           |  Own  |   Own   |    Own    |   Own  |      Own      |
| Reports       |   ✅   |    ❌    |     ❌     |    ❌   |       ❌       |
| Driver Portal |   ❌   |    ❌    |     ❌     |    ✅   |       ❌       |

***

## 🛠 API Endpoints Summary

### Authentication

* `POST /api/auth/register` - Register new user
* `POST /api/auth/login` - Login
* `POST /api/auth/logout` - Logout
* `GET /api/auth/me` - Get current user

### Users & Roles

* `GET /api/users` - List all users (Admin)
* `GET /api/users/:id` - Get user
* `PUT /api/users/:id` - Update user (Admin)
* `PUT /api/users/:id/role` - Assign role (Admin)

### Attendance & DTR

* `GET /api/attendance` - Get attendance logs
* `POST /api/attendance/punch` - Time punch
* `GET /api/attendance/summary` - Weekly summary
* `POST /api/overtime/punch` - OT punch

### Leave

* `GET /api/leave` - Get leave requests
* `POST /api/leave/apply` - Apply for leave
* `PUT /api/leave/:id/approve` - Approve (Admin)
* `PUT /api/leave/:id/reject` - Reject (Admin)

### Driver

* `GET /api/driver/status` - Get current status
* `PUT /api/driver/status` - Update status
* `POST /api/driver/trip` - Log trip
* `POST /api/driver/submit-dtr` - Submit daily DTR

### Admin

* `GET /api/admin/timesheet` - Master timesheet
* `PUT /api/admin/timesheet/:id` - Edit time punch
* `GET /api/admin/export` - Export CSV
* `GET /api/safety/workers` - Worker attendance (Safety)

### Projects & Procedures

* `GET /api/projects` - List projects
* `POST /api/projects` - Create project (Admin)
* `GET /api/procedures` - List procedures
* `POST /api/procedures` - Create procedure (Admin)

***

## ⚙️ Next Steps

1. **Start Phase 0:** Review this plan and confirm database schema
2. **Set up Supabase:** Create tables and RLS policies
3. **Begin Phase 1:** Foundation and authentication

***

*Last Updated: 2026-07-06*
