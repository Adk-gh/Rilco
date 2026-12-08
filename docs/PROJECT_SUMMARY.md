# RILCO SYS - Project Summary

## Overview

**RILCO SYS** is a comprehensive, cross-platform employee management and time tracking system designed to digitize daily operations for RILCO organization. The system replaces manual paper-based processes with an automated, efficient digital solution.

## Mission

To modernize RILCO's employee attendance tracking, Daily Time Record (DTR) management, and field operations through a web application that serves all employee categories with role-specific interfaces and functionalities.

## Core Objectives

1. **Digital DTR Management** - Automated time punching and record-keeping replacing paper forms
2. **Role-Based Access** - Customized dashboards and functionalities for each employee type
3. **Mobile Efficiency** - Drivers can log trips and status on-the-go via PWA
4. **Faster Payroll** - CSV export ready for payroll processing
5. **Paperless Operations** - Reduces printing and physical storage needs
6. **Real-Time Visibility** - Management can view attendance and operations instantly
7. **Transparency** - Employees can view their own records and history

## User Roles

| Role                | Primary Focus                                                             |
| ------------------- | ------------------------------------------------------------------------- |
| **Admin**           | Full system oversight, employee management, timesheet editing, CSV export |
| **Office Staff**    | Self-management, leave applications, personal DTR, company procedures     |
| **Warehouse Staff** | Self-management, attendance, DTR, procedures                              |
| **Driver**          | Trip execution, status updates, mobile DTR submission                     |
| **Safety Officer**  | Worker attendance monitoring, safety procedures, site oversight           |

## Technology Stack

| Component          | Technology                 |
| ------------------ | -------------------------- |
| **Frontend**       | React.js + Ionic Framework |
| **Styling**        | TailwindCSS                |
| **Backend**        | Node.js + Express          |
| **Database**       | Supabase (PostgreSQL)      |
| **Authentication** | Supabase Auth              |
| **Deployment**     | Web (PWA for mobile)       |

## Key Features by Module

### 📊 Attendance & DTR

* Standard punching: AM IN, AM OUT, PM IN, PM OUT
* Overtime logging: OT IN, OT OUT
* Weekly summaries (Regular Hours vs. OT Hours)
* Time validation (prevent overlapping punches)
* Role exemptions (Admin exempt from time punching)
* 12-hour AM/PM time format display

### ✈️ Driver Portal (Mobile PWA)

* Real-time status updates (DRIVING, AVAILABLE, etc.)
* Project and location selection (multi-select)
* Trip logging with remarks
* "Complete & Submit Daily DTR" button
* Touch-friendly mobile interface
* Fixed bottom navigation
* PWA installable on mobile devices

### 🏖️ Leave Management

* Online leave application
* Service Incentive Leave (SIL) eligibility check
* Approval workflow for supervisors
* Leave history tracking
* Leave balance display
* SIL only visible for "Regular" employment status

### 👥 Employee Management

* Employee profiles with photos/avatars
* Department and role assignment
* Employment status tracking
* Contact information and details

### 📋 Procedures & Operations

* View SOPs and safety protocols
* Role-based access to procedures
* Document links (PDF/Word)
* Department tags

### 📈 Reporting

* Report types: attendance, leave, project, trip, payroll
* Filters by type, date range, department, employee
* Export options: PDF, CSV, XLSX with charts
* Payroll-ready data export

### 📱 Trip Management

* Vehicle assignment
* Route tracking (origin/destination)
* Purpose and notes
* Fuel consumption tracking
* Status: scheduled/in\_progress/completed/cancelled

## Design System

### Visual Design Tokens

* **Primary Color**: Zinc palette
* **Status Colors**:
  * Emerald: Active/on-time
  * Amber: Late/pending/on-leave
  * Rose: Absent/rejected
  * Orange: Overtime
  * Blue: In-transit/regular
* **Font**: Inter (400, 500, 600, 700), IBM Plex Mono for numbers
* **Icons**: Font Awesome 6.4
* **Card Radius**: rounded-\[24px] (large), rounded-\[20px] (medium), rounded-xl (inputs/buttons)
* **Shadows**: shadow-sm for cards, shadow-lg for modals
* **Body**: bg-zinc-50 text-zinc-900
* **Labels**: text-\[10px]/\[11px] font-bold uppercase tracking-widest text-zinc-400/500

### UI Components (prototype-derived)

* Badge, Button, Card, EmptyState, Input, Modal, SearchInput, Select, Table
* StatCard, AttendanceSummary
* EmployeeTable, EmployeeDetailsModal, EmployeeForm
* LeaveTable, LeaveStatusBadge, LeaveRequestForm
* ProjectTable, ProjectForm
* ProcedureList
* TimesheetTable, WeeklySummary, DTRCard
* TripCard, TripTable
* ReportCard, ExportButton

## Development Roadmap

| Phase   | Duration | Key Deliverables                                                   |
| ------- | -------- | ------------------------------------------------------------------ |
| Phase 0 | 1 day    | Database schema design, Supabase tables, RLS policies              |
| Phase 1 | 2-3 days | Foundation, authentication, user roles, RBAC middleware            |
| Phase 2 | 3-4 days | Core DTR module: time punching, weekly summaries, overtime         |
| Phase 3 | 2-3 days | Leave management: applications, SIL check, approval workflow       |
| Phase 4 | 3-4 days | Driver portal: mobile PWA, trip logging, status updates            |
| Phase 5 | 3-4 days | Admin functions: timesheet editing, CSV export, worker supervision |
| Phase 6 | 2-3 days | Projects & procedures management, CRUD operations                  |
| Phase 7 | 2-3 days | Dashboards & reports, role-specific views, charts                  |
| Phase 8 | 2 days   | Polish & optimization, loading states, error boundaries, PWA setup |

**Total Estimated Timeline**: \~20-25 days (8-10 weeks)

## API Endpoints (Key)

### Authentication

* `POST /api/auth/register` - Register new user
* `POST /api/auth/login` - Login
* `POST /api/auth/logout` - Logout
* `GET /api/auth/me` - Get current user

### Attendance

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

### Projects

* `GET /api/projects` - List projects
* `POST /api/projects` - Create project (Admin)

## Success Metrics

* ✅ Eliminate manual data entry and reduce errors
* ✅ Enable real-time attendance visibility for management
* ✅ Allow drivers to log trips and status on-the-go
* ✅ Generate CSV exports ready for payroll processing
* ✅ Reduce paper usage and physical storage needs
* ✅ Increase transparency - employees view their own records
* ✅ Ensure proper logging for labor law compliance

## Contact & Support

**Project**: RILCO SYS\
**Purpose**: Cross-platform HR & Employee Management System\
**Built With**: React, Ionic, TailwindCSS, Node.js, Express, Supabase PostgreSQL\
**Current Status**: Active development with prototype-based UI implementation

***

