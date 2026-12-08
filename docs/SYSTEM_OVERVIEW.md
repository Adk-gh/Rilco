# RILCO SYS - System Overview

## Project Summary

**RILCO SYS** is a comprehensive HR and employee management system built to digitize daily time records (DTR), manage employee attendance, and streamline field and administrative operations. The system serves multiple user roles: **Admin**, **Office Staff**, **Warehouse Staff**, **Driver**, and **Safety Officer**.

**Technology Stack:**

* **Frontend**: React + Ionic + TailwindCSS (Vite)
* **Backend**: Node.js + Express + Supabase
* **Database**: Supabase PostgreSQL
* **Authentication**: Supabase Auth
* **PWA**: Mobile-optimized for drivers

***

## Core Features

### 1. Authentication & Authorization

* Supabase Auth (signup, login, logout, password reset)
* JWT token verification via Supabase auth middleware
* Role-based access control (RBAC)
* Protected routes requiring authentication

### 2. Employee Management

* CRUD operations for employees
* Filtering by department, role, status
* Employee records include: full\_name, email, phone, department, position, role, status, date\_hired
* Employment type tracking (Regular, Casual, etc.)

### 3. Attendance & DTR Module

* **Standard Punching**: AM IN, AM OUT, PM IN, PM OUT
* **Overtime Logging**: OT IN, OT OUT
* **Weekly Summaries**: Regular Hours vs. OT Hours calculation
* **Time Validation**: Prevent overlapping punches
* **Role Exemptions**: Admin role exempt from daily time punching
* **12-hour AM/PM time format display**

### 4. Leave Management

* Leave types: vacation, sick, personal, emergency, maternity, paternity
* **Service Incentive Leave (SIL)**: Only visible/selectable for "Regular" employment status (Office Staff)
* Status tracking: pending/approved/rejected/cancelled
* Leave approval workflow (Admin/Supervisor)
* Leave balance tracking
* Leave history tracking

### 5. Driver Portal (Mobile PWA)

* Mobile-optimized Progressive Web App interface
* **Real-time status updates**: DRIVING, AVAILABLE, etc.
* Project and location selection (multi-select dropdowns)
* Trip logging with remarks and timestamps
* "Complete & Submit Daily DTR" button
* Fixed bottom navigation (touch-friendly)
* Touch-friendly interface for road use

### 6. Trip Management

* Trips with vehicles, routes (origin/destination)
* Purpose tracking, departure/arrival times
* Fuel consumption tracking
* Status: scheduled/in\_progress/completed/cancelled

### 7. Timesheet System

* Time entry tracking (clock\_in/clock\_out)
* Break tracking (break\_start, break\_end)
* Overtime calculation
* Status: present/absent/late/half\_day/on\_leave
* Weekly summaries per employee
* Editable timesheet for admin review

### 8. Reporting

* Report types: attendance, leave, project, trip, payroll
* Filters by type, date range, department, employee
* Export options: PDF, CSV, XLSX with charts
* Payroll-ready data export

### 9. Procedures & Operations

* View operational guidelines and SOPs
* Role-based access:
  * Warehouse Staff: View procedures
  * Safety Officer: View + manage
  * Admin: Full CRUD
* Document tags (PDF/Word)
* "View PDF" buttons

### 10. Dashboard & Reports

* Role-specific dashboards:
  * Admin Dashboard: Overview, statistics, quick actions
  * Office Staff: Personal metrics
  * Warehouse: Operations focus
  * Driver: Mobile-optimized
  * Safety Officer: Worker supervision
* Stat cards, summary widgets, charts

***

## User Roles & Access Control Matrix

| Module                     | Admin | Office Staff | Warehouse | Driver | Safety Officer |
| -------------------------- | :---: | :----------: | :-------: | :----: | :------------: |
| **Dashboard**              |   ✅   |    Limited   |     ❌     | Mobile |     Limited    |
| **Employees**              |   ✅   |       ❌      |     ❌     |    ❌   |        ❌       |
| **Projects**               |   ✅   |       ❌      |     ❌     |    ✅   |        ❌       |
| **Procedures**             |   ✅   |       ❌      |     ✅     |    ❌   |        ✅       |
| **Attendance/DTR**         |  Own  |      Own     |    Own    |   Own  |  Own + Workers |
| **Leave**                  |   ✅   |      Own     |     ❌     |    ❌   |        ❌       |
| **Reports**                |   ✅   |       ❌      |     ❌     |    ❌   |        ❌       |
| **Driver Portal**          |   ❌   |       ❌      |     ❌     |    ✅   |        ❌       |
| **Worker Attendance View** |   ❌   |       ❌      |     ❌     |    ❌   |        ✅       |

***

## API Endpoints Summary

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

## Database Schema Core Tables

| Table             | Purpose                                                             |
| ----------------- | ------------------------------------------------------------------- |
| `users`           | Employee profiles (extends Supabase auth.users)                     |
| `roles`           | User roles (Admin, Office Staff, Warehouse, Driver, Safety Officer) |
| `projects`        | Available projects/locations                                        |
| `attendance_logs` | Individual time punch records (AM\_IN, AM\_OUT, PM\_IN, PM\_OUT)    |
| `overtime_logs`   | Overtime records                                                    |
| `leaves`          | Leave applications                                                  |
| `procedures`      | SOPs and safety protocols                                           |
| `driver_trips`    | Driver trip logs with status updates                                |
| `time_entries`    | Time entry records with break tracking                              |

### Key Relationships

```
users (1) ─── (N) attendance_logs
users (1) ─── (N) overtime_logs
users (1) ─── (N) leaves
users (1) ─── (N) driver_trips
users (1) ─── (N) time_entries
projects (1) ─── (N) driver_trips
users (1) ─── (1) roles
```

***

## Development Phases (from Project Plan)

| Phase   | Duration | Focus                           |
| ------- | -------- | ------------------------------- |
| Phase 0 | 1 day    | Database schema design          |
| Phase 1 | 2-3 days | Foundation & Authentication     |
| Phase 2 | 3-4 days | Core DTR Module (Time Punching) |
| Phase 3 | 2-3 days | Leave Management                |
| Phase 4 | 3-4 days | Driver Portal (PWA)             |
| Phase 5 | 3-4 days | Admin Functions & Timesheet     |
| Phase 6 | 2-3 days | Projects & Procedures           |
| Phase 7 | 2-3 days | Dashboard & Reports             |
| Phase 8 | 2 days   | Polish & Optimization           |

**Total Estimated Time**: \~20-25 days

***

## Design System & UI Components

### Design Tokens

* **Font**: `Inter` (weights 400,500,600,700), `IBM Plex Mono` for numbers
* **Icons**: Font Awesome 6.4 (`fas fa-*`)
* **Card radius**: `rounded-[24px]` (large), `rounded-[20px]` (medium), `rounded-xl` (inputs/buttons)
* **Shadows**: `shadow-sm` for cards, `shadow-lg` for modals
* **Colors**: Zinc palette primary
  * Status: emerald (active/on-time), amber (late/pending/on-leave), rose (absent/rejected), orange (overtime), blue (in-transit/regular)
* **Body**: `bg-zinc-50 text-zinc-900`
* **Labels**: `text-[10px]/[11px] font-bold uppercase tracking-widest text-zinc-400/500`

### Common Components

* Badge, Button, Card, EmptyState, Input, Modal, SearchInput, Select, Table
* StatCard, AttendanceSummary
* EmployeeTable, EmployeeDetailsModal, EmployeeForm
* LeaveTable, LeaveStatusBadge, LeaveRequestForm
* ProjectTable, ProjectForm
* ProcedureList
* TimesheetTable, WeeklySummary, DTRCard
* TripCard, TripTable
* ReportCard, ExportButton

***

## Key Files Structure

### Backend (`backend/src/`)

* `index.js` - Express server entry point
* `config/supabase.js` - Supabase clients (public + admin)
* `middleware/auth.js` - JWT authentication middleware
* `middleware/errorHandler.js` - Error handling middleware
* `routes/` - Route handlers (auth, user, attendance, leave, driver, admin)
* `controllers/` - Business logic controllers
* `models/` - Database models (planned)
* `services/` - Service modules (employee, leave, project, trip, timesheet, report)

### Frontend (`frontend/src/`)

* `contexts/AuthContext.tsx` - Auth state management
* `contexts/UserContext.jsx` - User profile & role state
* `layouts/` - AdminLayout, EmployeeLayout, DriverLayout
* `pages/` - All page components by role/module
* `services/` - Service modules for API calls
* `types/` - TypeScript interfaces for all entities
* `config/` - navigation.ts, roles.ts
* `components/` - Reusable UI components

***

## Prototypes & Design Reference

The system has 18 detailed HTML prototypes in `prototype/` directory that serve as the exact UI reference for the React rewrite, including:

* Admin dashboard with 4 stat cards and timesheet table
* Driver mobile PWA with bottom navigation
* Employee offices staff pages (DTR, Leave, Procedures, Profile)
* Safety officer dashboard with live worker roster
* Login page with demo quick-login chips
* And many more detailed pages matching the prototype HTML structure and Tailwind classes

***

## Next Steps

1. **Database Setup**: Create Supabase tables and RLS policies
2. **Authentication**: Implement full auth flow (register, login, logout, session management)
3. **Phase 1**: Foundation and authentication
4. **Phase 2**: Core DTR Module - time punching and weekly summaries
5. **Phase 3**: Leave Management - applications and approvals
6. **Phase 4**: Driver Portal - mobile PWA with trip logging
7. **Phase 5**: Admin Functions - timesheet editing and CSV export
8. **Phase 6**: Projects & Procedures management
9. **Phase 7**: Dashboards and reports
10. **Phase 8**: Polish, optimization, and deployment

***

*Last Updated: 2026-12-07*

*Project: RILCO SYS - Cross-platform HR & Employee Management System*

*Built with: React, Ionic, TailwindCSS, Node.js, Express, Supabase PostgreSQL*
