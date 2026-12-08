# RILCO SYS - Role-Based Access Control (RBAC) Plan

This document defines the role-based access control for the RILCO SYS system, mapping each of the 5 roles to their respective routes, modules, features, and API endpoints.

***

## Roles Overview

| Role                | Description                                        | Default Route   | Layout Type                             |
| ------------------- | -------------------------------------------------- | --------------- | --------------------------------------- |
| **Admin**           | Full system access - all modules and functions     | `/admin`        | AdminLayout (Sidebar + Header)          |
| **Office Staff**    | Administrative duties, self-management             | `/employee/dtr` | EmployeeLayout (Sidebar + Header)       |
| **Warehouse Staff** | Warehouse operations, self-management              | `/employee/dtr` | EmployeeLayout (Sidebar + Header)       |
| **Driver**          | Trip execution, self-management (mobile-optimized) | `/driver`       | DriverLayout (Mobile-first, Bottom Nav) |
| **Safety Officer**  | Site safety, monitoring worker attendance          | `/safety`       | EmployeeLayout (Sidebar + Header)       |

***

## Route Mapping by Role

### Admin Routes (`/admin/*`)

| Route               | Page Component        | Description                                                            |
| ------------------- | --------------------- | ---------------------------------------------------------------------- |
| `/admin`            | `AdminDashboardPage`  | Overview with stats, quick actions, today's attendance, pending leaves |
| `/admin/employees`  | `AdminEmployeesPage`  | Employee directory with CRUD (add/view/edit/delete)                    |
| `/admin/timesheet`  | `AdminTimesheetPage`  | Master timesheet with per-employee DTR cards, editable ledger          |
| `/admin/leave`      | `AdminLeavePage`      | Leave requests management (pending/approved/rejected tabs)             |
| `/admin/projects`   | `AdminProjectsPage`   | Projects CRUD with employee assignment                                 |
| `/admin/procedures` | `AdminProceduresPage` | Procedures/SOPs management (full CRUD)                                 |
| `/admin/reports`    | `AdminReportsPage`    | Report cards: Payroll Hours Export, Daily DTR Log                      |

### Office Staff Routes (`/employee/*`)

| Route                  | Page Component              | Description                                                      |
| ---------------------- | --------------------------- | ---------------------------------------------------------------- |
| `/employee/dtr`        | `OfficeStaffDTRPage`        | Personal time clock (6 punch buttons), weekly overview, summary  |
| `/employee/leave`      | `OfficeStaffLeavePage`      | Leave balance cards, leave request form, recent requests history |
| `/employee/procedures` | `OfficeStaffProceduresPage` | Read-only procedures table with search, PDF/Word document icons  |
| `/employee/profile`    | `OfficeStaffProfilePage`    | Identity card + settings (contact info, change password)         |

### Warehouse Staff Routes (`/employee/*`)

| Route                  | Page Component              | Description                                                  |
| ---------------------- | --------------------------- | ------------------------------------------------------------ |
| `/employee/dtr`        | `OfficeStaffDTRPage`        | Same as Office Staff - personal time clock & weekly overview |
| `/employee/procedures` | `OfficeStaffProceduresPage` | Read-only procedures table (Warehouse can view procedures)   |
| `/employee/profile`    | `OfficeStaffProfilePage`    | Identity card + settings                                     |

### Driver Routes (`/driver/*`) — Mobile-First PWA

| Route                | Page Component        | Description                                                                |
| -------------------- | --------------------- | -------------------------------------------------------------------------- |
| `/driver`            | `DriverDashboardPage` | Trip-based clock system: active trip card, trip log, daily summary, submit |
| `/driver/trips`      | `DriverTripsPage`     | Active trip card (blue accent), recent completed trips list                |
| `/driver/weekly-dtr` | `DriverWeeklyDTRPage` | Dark summary card (total/regular/OT hours), daily log list (Mon-Fri)       |
| `/driver/profile`    | `DriverProfilePage`   | Avatar, name, role, info list (email, contact, license expiry), settings   |

### Safety Officer Routes (`/safety/*`)

| Route                | Page Component               | Description                                                            |
| -------------------- | ---------------------------- | ---------------------------------------------------------------------- |
| `/safety`            | `SafetyOfficerDashboardPage` | Hybrid: personal time clock + site overview stats + live worker roster |
| `/safety/procedures` | `AdminProceduresPage`        | Full CRUD on procedures (Safety Officer can manage)                    |
| `/safety/profile`    | `OfficeStaffProfilePage`     | Identity card + settings                                               |

***

## Module Access Matrix

| Module                     |      Admin      |  Office Staff | Warehouse |     Driver    |      Safety Officer     |
| -------------------------- | :-------------: | :-----------: | :-------: | :-----------: | :---------------------: |
| **Dashboard**              |      ✅ Full     | Limited (own) |     ❌     |  Mobile (own) | Limited (own + workers) |
| **Employees**              |   ✅ Full CRUD   |       ❌       |     ❌     |       ❌       |            ❌            |
| **Projects**               |   ✅ Full CRUD   |       ❌       |     ❌     | ✅ View/Select |            ❌            |
| **Procedures**             |   ✅ Full CRUD   |     ❌ View    |   ✅ View  |       ❌       |       ✅ Full CRUD       |
| **Attendance/DTR**         |   ✅ All + Edit  |    Own only   |  Own only |    Own only   |    Own + All Workers    |
| **Leave**                  | ✅ All + Approve |    Own only   |     ❌     |       ❌       |            ❌            |
| **Reports**                |      ✅ Full     |       ❌       |     ❌     |       ❌       |            ❌            |
| **Driver Portal**          |        ❌        |       ❌       |     ❌     |     ✅ Full    |            ❌            |
| **Worker Attendance View** |        ❌        |       ❌       |     ❌     |       ❌       |          ✅ Full         |

**Legend:** ✅ = Full Access, Limited = Own data only + restricted view, ❌ = No Access

***

## API Endpoint Access by Role

### Authentication (All Roles)

| Endpoint             | Method | Roles                        |
| -------------------- | ------ | ---------------------------- |
| `/api/auth/register` | POST   | Public (Admin creates users) |
| `/api/auth/login`    | POST   | All                          |
| `/api/auth/logout`   | POST   | All                          |
| `/api/auth/me`       | GET    | All                          |

### Users & Roles (Admin Only)

| Endpoint              | Method | Roles |
| --------------------- | ------ | ----- |
| `/api/users`          | GET    | Admin |
| `/api/users/:id`      | GET    | Admin |
| `/api/users/:id`      | PUT    | Admin |
| `/api/users/:id/role` | PUT    | Admin |

### Attendance & DTR

| Endpoint                  | Method | Admin | Office Staff | Warehouse | Driver | Safety Officer |
| ------------------------- | ------ | :---: | :----------: | :-------: | :----: | :------------: |
| `/api/attendance`         | GET    | ✅ All |     ✅ Own    |   ✅ Own   |  ✅ Own |      ✅ All     |
| `/api/attendance/punch`   | POST   |   ✅   |       ✅      |     ✅     |    ✅   |        ✅       |
| `/api/attendance/summary` | GET    | ✅ All |     ✅ Own    |   ✅ Own   |  ✅ Own |      ✅ All     |
| `/api/overtime/punch`     | POST   |   ✅   |       ✅      |     ✅     |    ✅   |        ✅       |

### Leave

| Endpoint                 | Method | Admin | Office Staff | Warehouse | Driver | Safety Officer |
| ------------------------ | ------ | :---: | :----------: | :-------: | :----: | :------------: |
| `/api/leave`             | GET    | ✅ All |     ✅ Own    |     ❌     |    ❌   |        ❌       |
| `/api/leave/apply`       | POST   |   ✅   |       ✅      |     ❌     |    ❌   |        ❌       |
| `/api/leave/:id/approve` | PUT    |   ✅   |       ❌      |     ❌     |    ❌   |        ❌       |
| `/api/leave/:id/reject`  | PUT    |   ✅   |       ❌      |     ❌     |    ❌   |        ❌       |

### Driver

| Endpoint                 | Method | Admin | Office Staff | Warehouse | Driver | Safety Officer |
| ------------------------ | ------ | :---: | :----------: | :-------: | :----: | :------------: |
| `/api/driver/status`     | GET    |   ✅   |       ❌      |     ❌     |  ✅ Own |        ❌       |
| `/api/driver/status`     | PUT    |   ✅   |       ❌      |     ❌     |  ✅ Own |        ❌       |
| `/api/driver/trip`       | POST   |   ✅   |       ❌      |     ❌     |    ✅   |        ❌       |
| `/api/driver/submit-dtr` | POST   |   ✅   |       ❌      |     ❌     |    ✅   |        ❌       |

### Admin

| Endpoint                   | Method | Roles                 |
| -------------------------- | ------ | --------------------- |
| `/api/admin/timesheet`     | GET    | Admin                 |
| `/api/admin/timesheet/:id` | PUT    | Admin                 |
| `/api/admin/export`        | GET    | Admin                 |
| `/api/safety/workers`      | GET    | Admin, Safety Officer |

### Projects & Procedures

| Endpoint          | Method | Admin | Office Staff | Warehouse | Driver | Safety Officer |
| ----------------- | ------ | :---: | :----------: | :-------: | :----: | :------------: |
| `/api/projects`   | GET    |   ✅   |       ❌      |     ❌     |    ✅   |        ❌       |
| `/api/projects`   | POST   |   ✅   |       ❌      |     ❌     |    ❌   |        ❌       |
| `/api/procedures` | GET    |   ✅   |    ✅ View    |   ✅ View  |    ❌   |        ✅       |
| `/api/procedures` | POST   |   ✅   |       ❌      |     ❌     |    ❌   |        ✅       |

***

## Navigation Configuration by Role

### Admin Sidebar Navigation

```TypeScript
[
  { path: '/admin', label: 'Dashboard', icon: 'fa-gauge' },
  { path: '/admin/employees', label: 'Employees', icon: 'fa-users' },
  { path: '/admin/timesheet', label: 'Timesheet', icon: 'fa-table-cells' },
  { path: '/admin/leave', label: 'Leave Requests', icon: 'fa-calendar-check' },
  { path: '/admin/projects', label: 'Projects', icon: 'fa-folder-tree' },
  { path: '/admin/procedures', label: 'Procedures', icon: 'fa-book' },
  { path: '/admin/reports', label: 'Reports', icon: 'fa-chart-bar' },
  // Footer
  { path: '/admin/profile', label: 'My Profile', icon: 'fa-user' },
  { path: '/logout', label: 'Sign Out', icon: 'fa-right-from-bracket', danger: true }
]
```

### Office Staff / Warehouse Sidebar Navigation

```TypeScript
[
  { path: '/employee/dtr', label: 'My DTR', icon: 'fa-clock' },
  { path: '/employee/leave', label: 'Leave Application', icon: 'fa-calendar-plus' },
  { path: '/employee/procedures', label: 'Company Procedures', icon: 'fa-book' },
  // Footer
  { path: '/employee/profile', label: 'My Profile', icon: 'fa-user' },
  { path: '/logout', label: 'Sign Out', icon: 'fa-right-from-bracket', danger: true }
]
```

### Safety Officer Sidebar Navigation

```TypeScript
[
  { path: '/safety', label: 'Live Roster', icon: 'fa-clipboard-list' },
  { path: '/employee/dtr', label: 'My DTR', icon: 'fa-clock' },
  { path: '/safety/procedures', label: 'Safety Procedures', icon: 'fa-shield-halved' },
  // Footer
  { path: '/employee/profile', label: 'My Profile', icon: 'fa-user' },
  { path: '/logout', label: 'Sign Out', icon: 'fa-right-from-bracket', danger: true }
]
```

### Driver Bottom Navigation (Mobile PWA)

```TypeScript
[
  { path: '/driver', label: 'Dashboard', icon: 'fa-house', active: true },
  { path: '/driver/trips', label: 'Trips', icon: 'fa-route' },
  { path: '/driver/weekly-dtr', label: 'Weekly DTR', icon: 'fa-calendar-days' },
  { path: '/driver/profile', label: 'Profile', icon: 'fa-user' }
]
```

***

## Role-Based UI Behavior Rules

### Admin

* Sees all data across all modules
* Can create, read, update, delete employees
* Can approve/reject leave requests
* Can edit any timesheet entry
* Can export reports (CSV/PDF/XLSX)
* Exempt from daily time punching requirement

### Office Staff

* Sees only own data (DTR, leaves, profile)
* Can apply for all leave types including SIL (Service Incentive Leave) — only for "Regular" employment
* Can view company procedures (read-only)
* Must punch AM\_IN, AM\_OUT, PM\_IN, PM\_OUT daily
* Can log overtime

### Warehouse Staff

* Same as Office Staff for DTR and profile
* Can view procedures (read-only) — department restricted to 'Warehouse'
* Cannot apply for leave (per access matrix)
* Must punch daily

### Driver

* Mobile-optimized interface with bottom navigation
* Trip-based clock system (switch site, clock out)
* Project and location multi-select dropdowns
* Real-time status updates (DRIVING, AVAILABLE)
* "Complete & Submit Daily DTR" workflow
* Fuel consumption tracking
* Touch-friendly, large tap targets

### Safety Officer

* Hybrid dashboard: personal time clock + site oversight
* Live worker roster table with search/filter
* Site overview stats: On-Site Now, Active Overtime, Missing/Absent
* Full CRUD on procedures (safety protocols)
* Can view all workers' attendance (worker attendance view)
* Must punch own time

***

## RLS Policy Strategy

All tables have Row Level Security enabled. Policies use `auth.jwt() -> 'user_metadata' ->> 'role_id'` pattern to avoid infinite recursion:

```SQL
-- Example: Admin access to employee_profiles
CREATE POLICY "Admins can view all employees" ON employee_profiles
  FOR SELECT USING (
    (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
  );

-- Example: Users can view own profile
CREATE POLICY "Users can view own profile" ON employee_profiles
  FOR SELECT USING (auth.uid() = id);
```

### Role IDs in JWT user\_metadata

When users log in, their `role_id` is stored in `user_metadata`:

* Set during user creation in `createEmployee` controller
* Updated via `updateEmployee` if role changes
* Used by RLS policies for authorization

***

## Frontend Route Guards

### ProtectedRoute Component Pattern

```TypeScript
// Pseudocode for route protection
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, userRole } = useAuth();
  
  if (!user) return <Navigate to="/login" />;
  
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    return <Navigate to={getDefaultRoute(userRole)} />;
  }
  
  return children;
};

// Usage in AppRoutes.tsx
<Route path="/admin/*" element={
  <ProtectedRoute allowedRoles={['Admin']}>
    <AdminLayout />
  </ProtectedRoute>
} />
<Route path="/employee/*" element={
  <ProtectedRoute allowedRoles={['Office Staff', 'Warehouse']}>
    <EmployeeLayout />
  </ProtectedRoute>
} />
<Route path="/driver/*" element={
  <ProtectedRoute allowedRoles={['Driver']}>
    <DriverLayout />
  </ProtectedRoute>
} />
<Route path="/safety/*" element={
  <ProtectedRoute allowedRoles={['Safety Officer']}>
    <EmployeeLayout />
  </ProtectedRoute>
} />
```

### Default Route Redirects (Post-Login)

```TypeScript
const getDefaultRoute = (role: string): string => {
  switch (role) {
    case 'Admin': return '/admin';
    case 'Office Staff': return '/employee/dtr';
    case 'Warehouse': return '/employee/dtr';
    case 'Driver': return '/driver';
    case 'Safety Officer': return '/safety';
    default: return '/login';
  }
};
```

***

## Backend Authorization Middleware

```JavaScript
// middleware/requireRole.js
export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    const userRole = req.user?.user_metadata?.role_id;
    // Resolve role_id to role name via roles table or cache
    const roleName = getRoleName(userRole);
    
    if (!allowedRoles.includes(roleName)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};

// Usage in routes
router.get('/admin/timesheet', requireRole('Admin'), adminController.getTimesheet);
router.get('/safety/workers', requireRole('Admin', 'Safety Officer'), safetyController.getWorkers);
router.post('/driver/trip', requireRole('Driver'), driverController.createTrip);
```

***

## Database Role Seeding

```SQL
-- Run in Supabase SQL Editor
INSERT INTO roles (name, description) VALUES
  ('Admin', 'Full system access - all modules and functions'),
  ('Office Staff', 'Administrative duties, self-management'),
  ('Warehouse Staff', 'Warehouse operations, self-management'),
  ('Driver', 'Trip execution, self-management'),
  ('Safety Officer', 'Site safety, monitoring worker attendance')
ON CONFLICT (name) DO NOTHING;
```

***

## Implementation Checklist

### Phase 1: Foundation ✅

* [x] Roles table created with 5 roles
* [x] Employee profiles with role\_id FK
* [x] JWT user\_metadata stores role\_id on login/user creation
* [x] RLS policies fixed (using auth.jwt() pattern)

### Phase 2: Route Guards

* [ ] Implement `ProtectedRoute` component
* [ ] Add role-based redirects in `AppRoutes.tsx`
* [ ] Configure navigation per role in `config/navigation.ts`

### Phase 3: Backend Authorization

* [ ] Create `requireRole` middleware
* [ ] Apply to all route files
* [ ] Test 403 responses for unauthorized access

### Phase 4: Frontend Layouts

* [ ] `AdminLayout` with full sidebar (7 items)
* [ ] `EmployeeLayout` with employee sidebar (3 items + profile)
* [ ] `DriverLayout` with bottom nav (4 icons, mobile-first)

### Phase 5: Page-Level Access

* [ ] Admin pages: all 7 pages accessible
* [ ] Employee pages: DTR, Leave, Procedures, Profile
* [ ] Warehouse pages: DTR, Procedures, Profile
* [ ] Driver pages: Dashboard, Trips, Weekly DTR, Profile
* [ ] Safety pages: Live Roster, My DTR, Safety Procedures, Profile

### Phase 6: API Integration

* [ ] Connect all frontend services to backend endpoints
* [ ] Handle 401/403 responses gracefully (redirect to login/default route)
* [ ] Token refresh on 401

***

## Future Considerations

1. **Permission Granularity**: Consider adding permissions table for finer control (e.g., "can\_approve\_leave", "can\_export\_reports")
2. **Department-Based Access**: Warehouse/Safety could have department-restricted data access
3. **Audit Logging**: Log all role-based actions for compliance
4. **Dynamic Role Assignment**: Admin UI for assigning/removing roles with immediate JWT update
5. **Session Invalidation**: Force re-login on role change for security

***

*Last Updated: 2026-12-08*
*Project: RILCO SYS - Cross-platform HR & Employee Management System*
*Based on: database.md, role, SYSTEM\_OVERVIEW\.md, implementation\_plan.md*
