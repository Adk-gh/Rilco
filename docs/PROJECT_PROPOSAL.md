# Project Proposal: RILCO Hub System

## Digital Employee Attendance & Time Tracking Solution

***

**Prepared for:** RILCO Management
**Prepared by:** \[Your Name]
**Date:** July 6, 2026

***

## 1. Executive Summary

The **RILCO Hub System** is a comprehensive web-based application designed to modernize and digitize RILCO's employee attendance tracking, Daily Time Record (DTR) management, and field operations. This system will replace manual and paper-based processes with an automated, efficient, and transparent digital solution.

The proposed system will serve all employee categories—including drivers, warehouse staff, office personnel, safety officers, and administrators—providing role-specific interfaces and functionalities to meet each department's unique needs.

***

## 2. Problem Statement

RILCO currently faces challenges in managing employee attendance and time records:

* **Manual Time Tracking:** Reliance on paper-based DTR forms and manual logging
* **Delayed Processing:** Payroll and attendance data processed with significant delays
* **Limited Visibility:** Difficulty in monitoring real-time employee attendance
* **Inconsistent Records:** Risk of human error in time recording and calculations
* **Mobile Workforce Challenges:** No optimized solution for field drivers to log their daily activities
* **Leave Management:** No streamlined process for leave applications and approvals

***

## 3. Proposed Solution

We will build the **RILCO Hub System**, a web application that provides:

* ✅ **Digital DTR Management** - Automated time punching and record-keeping
* ✅ **Role-Based Access** - Customized dashboards for each employee type
* ✅ **Mobile Driver Portal** - PWA-optimized interface for drivers on the road
* ✅ **Leave Management** - Online leave applications with approval workflows
* ✅ **Admin Dashboard** - Complete oversight with timesheet editing and export
* ✅ **Real-Time Reports** - Instant attendance summaries and payroll-ready exports

***

## 4. System Features

### 4.1 User Roles & Access

| Role                | Access Level                                         |
| :------------------ | :--------------------------------------------------- |
| **Admin**           | Full system access - all modules and functions       |
| **Office Staff**    | Own attendance, DTR, and leave management            |
| **Warehouse Staff** | Own attendance, DTR, and procedures                  |
| **Driver**          | Mobile-optimized portal for trips and status updates |
| **Safety Officer**  | Own records + Worker Attendance monitoring           |

### 4.2 Core Features

1. **Attendance & DTR Module**
   * Standard punches: AM IN, AM OUT, PM IN, PM OUT
   * Overtime logging: OT IN, OT OUT
   * Weekly summary (Regular Hours vs. OT Hours)
   * Admin exemptions for managerial staff
   * Overlap prevention and validation

2. **Driver Portal (Mobile PWA)**
   * Real-time status updates (DRIVING, AVAILABLE, etc.)
   * Project and location selection
   * Trip logging with remarks
   * One-tap "Complete & Submit Daily DTR" button
   * Touch-friendly mobile interface

3. **Leave Management**
   * Online leave application
   * Service Incentive Leave (SIL) eligibility check
   * Approval workflow for supervisors
   * Leave history tracking

4. **Admin & Supervisory Functions**
   * Master timesheet with filtering (by employee, week)
   * Edit missed time punches
   * 12-hour AM/PM time format
   * Weekly DTR approval
   * CSV export for payroll
   * Safety Officer worker attendance view

5. **Procedures & Operations**
   * View operational guidelines and SOPs
   * Role-based access to relevant procedures

***

## 5. Technology Stack

To ensure a modern, scalable, and cross-platform solution, we will use:

| Component          | Technology                 |
| :----------------- | :------------------------- |
| **Frontend**       | React.js + Ionic Framework |
| **Styling**        | TailwindCSS                |
| **Backend**        | Node.js + Express          |
| **Database**       | Supabase (PostgreSQL)      |
| **Authentication** | Supabase Auth              |
| **Deployment**     | Web (PWA for mobile)       |

### Why This Stack?

* **Cross-Platform:** Ionic allows the same codebase to run on web, iOS, and Android
* **PWA Ready:** The Driver Portal will function as a Progressive Web App, installable on mobile devices
* **Real-Time:** Supabase provides instant database updates and real-time subscriptions
* **Scalable:** Node.js + PostgreSQL handles growing data volume
* **Cost-Effective:** Open-source technologies minimize licensing costs

***

## 6. Project Timeline

| Phase       | Duration | Deliverables                               |
| :---------- | :------- | :----------------------------------------- |
| **Phase 1** | Week 1   | Database setup, Authentication, User roles |
| **Phase 2** | Week 2-3 | Core DTR Module (Time punching)            |
| **Phase 3** | Week 3-4 | Leave Management                           |
| **Phase 4** | Week 4-5 | Driver Portal (Mobile PWA)                 |
| **Phase 5** | Week 5-6 | Admin Functions & Timesheet                |
| **Phase 6** | Week 6-7 | Projects & Procedures                      |
| **Phase 7** | Week 7-8 | Dashboards & Reports                       |
| **Phase 8** | Week 8-9 | Testing, Polish & Deployment               |

**Estimated Completion:** 8-10 weeks

***

## 7. Benefits

| Benefit                  | Impact                                          |
| :----------------------- | :---------------------------------------------- |
| **Automation**           | Eliminates manual data entry and reduces errors |
| **Real-Time Visibility** | Management can view attendance instantly        |
| **Mobile Efficiency**    | Drivers can log trips and status on-the-go      |
| **Faster Payroll**       | CSV export ready for payroll processing         |
| **Paperless**            | Reduces printing and physical storage needs     |
| **Transparency**         | Employees can view their own records            |
| **Compliance**           | Proper logging for labor law requirements       |

***

## 8. Budget

| Item                 | Cost                                      |
| :------------------- | :---------------------------------------- |
| **Development**      | \[To be discussed]                        |
| **Supabase Hosting** | Free tier available / \$25+/month for Pro |
| **Domain & SSL**     | \~₱1,500/year                             |
| **Maintenance**      | \[Annual support contract]                |

*Detailed pricing available upon request.*

***

## 9. Next Steps

1. **Approval** - Review and approve this proposal
2. **Kickoff Meeting** - Gather detailed requirements from department heads
3. **Database Design** - Finalize schema and RILCO-specific fields
4. **Development Begins** - Start with Phase 1

***

## 10. Conclusion

The **RILCO Hub System** will transform how RILCO manages employee attendance, time tracking, and field operations. By implementing this digital solution, RILCO will achieve greater efficiency, transparency, and operational control.

We are confident this system will deliver significant value to the organization and its employees.

***

**For questions or clarifications, please contact:**
Aderik Bermas, <itsmeaderik@gmail.com>, 09150646936

***

*This proposal is confidential and intended solely for RILCO management.*
