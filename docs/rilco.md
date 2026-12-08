# Product Requirements Document (PRD): RILCO Hub System

## 1. Project Overview

The RILCO Hub is a comprehensive, responsive web application designed to digitize Daily Time Records (DTR), manage employee attendance, and streamline field and administrative operations. The system serves multiple departments—including drivers, warehouse staff, office personnel, safety officers, and administrators—providing tailored dashboards, mobile-first interfaces, and specific module access based on the user's role and employment status.

***

## 2. User Roles & Access Control Matrix

The system uses a strict role-based access control (RBAC) model. Access to modules and specific functionalities is dictated by the rules outlined below:

| Role                | Core Responsibilities                      | Module Access                                                                                           | Special Conditions                                                                                                             |
| :------------------ | :----------------------------------------- | :------------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------- |
| **Admin**           | Full system oversight and management.      | **All modules** (Dashboard, Employees, Projects, Procedures, Attendance, Leave, Drivers, DTR, Reports). | • Exempt from Time In / Out logging.                                                                                           |
| **Office Staff**    | Administrative duties, self-management.    | Dashboard (limited), Own Attendance, Own DTR, Leave.                                                    | • Logs Time In/Out and OT.<br>• Can only apply for Service Incentive Leave (SIL) if employment status is marked as "Regular".  |
| **Warehouse Staff** | Warehouse operations, self-management.     | Own Attendance, Own DTR, Procedures.                                                                    | • Logs Time In/Out and OT.                                                                                                     |
| **Driver**          | Trip execution, self-management.           | **Mobile PWA View:** Driver Dashboard, Own Attendance, Own DTR, Trips/Projects.                         | • Logs Time In/Out and OT.<br>• Requires a mobile-optimized interface for updating trip status (e.g., "DRIVING", "AVAILABLE"). |
| **Safety Officer**  | Site safety, monitoring worker attendance. | Own Attendance, Own DTR, Procedures, Worker Attendance View.                                            | • Logs Time In/Out and OT.<br>• Has supervisory access to view/manage Time In/Out and OT for general workers.                  |

***

## 3. Functional Requirements

### 3.1. General Attendance & DTR Module

* **Standard Punching:** All non-exempt employees must be able to log their standard shift times (AM IN, AM OUT, PM IN, PM OUT) and overtime (O.T. IN, O.T. OUT).
* **Exemptions:** The system must recognize the "Admin" role and automatically exempt them from daily Time In/Out requirements.
* **Weekly Summaries:** Users must be able to view their own calculated weekly summaries (Regular Hours vs. OT Hours).

### 3.2. Driver Portal (Mobile PWA)

* **Trip & Status Management:** Drivers must be provided a mobile-optimized interface to update their current real-time status (e.g., "DRIVING", "AVAILABLE").
* **Project & Location Logging:** Drivers must be able to select assigned projects (e.g., ANNE KLEIN, LACOSTE) and locations (e.g., TRINOMA, MOA) via multi-select dropdowns.
* **Submission Workflow:** Drivers must be able to input trip remarks and finalize their daily logging using a prominent "Complete & Submit Daily DTR" button.

### 3.3. Admin & Supervisory Functions

* **Timesheet Review & Editing:** Admins must have access to a master table to view, filter (by employee and week), and edit missed time punches. Time must be displayed in a 12-hour AM/PM format.
* **Approval & Export:** Admins must be able to approve finalized weekly DTRs and export the data as a CSV file for payroll.
* **Worker Supervision:** Safety Officers must have a dedicated "Worker Attendance View" allowing them to monitor, log, and manage the Time In/Out and OT specifically for general site workers under their supervision.

### 3.4. Leave Management

* **Application Rules:** Employees with access to the Leave module must be able to apply for standard leaves.
* **Status Verification (SIL):** The system must programmatically check the user's HR profile; Service Incentive Leave (SIL) options should only be visible and selectable if the user's status equals "Regular" (specifically for Office Staff).

### 3.5. Procedures & Operations

* **Access:** Warehouse Staff, Safety Officers, and Admins must have access to the Procedures module to view operational guidelines, safety protocols, and standard operating procedures relevant to their environment.

***

## 4. Non-Functional Requirements

* **Progressive Web App (PWA):** The Driver Portal must be built as a PWA or heavily optimized for mobile browsers to ensure usability on the road, featuring fixed bottom navigation and touch-friendly buttons.
* **UI/UX:** The application interface must be styled cleanly and consistently (e.g., using Tailwind CSS), utilizing visual cues like distinct colors for specific actions (Green for Submit, Blue for Regular Time, Orange for Overtime).
* **Data Validation:** The system must prevent overlapping time punches and alert users to missing mandatory fields before allowing a DTR submission.

