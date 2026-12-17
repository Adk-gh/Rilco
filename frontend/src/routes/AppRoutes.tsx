import { Route, Redirect, Switch } from "react-router-dom";

import RoleRoute from "./RoleRoute";
import PortalLayout from "../layouts/PortalLayout";
import DriverLayout from "../layouts/DriverLayout";

import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";
import ForgotPasswordPage from "../pages/auth/ForgotPasswordPage";
import UnauthorizedPage from "../pages/auth/UnauthorizedPage";

import AdminDashboardPage from "../pages/admin/AdminDashboardPage";
import AdminEmployeesPage from "../pages/admin/AdminEmployeesPage";
import AdminTimesheetPage from "../pages/admin/AdminTimesheetPage";
import AdminLeavePage from "../pages/admin/AdminLeavePage";
import AdminProjectsPage from "../pages/admin/AdminProjectsPage";
import AdminProceduresPage from "../pages/admin/AdminProceduresPage";
import AdminReportsPage from "../pages/admin/AdminReportsPage";

// Shared employee components
import EmployeeDTRPage from "../pages/employee/shared/EmployeeDTRPage";
import EmployeeLeavePage from "../pages/employee/shared/EmployeeLeavePage";
import EmployeeProfilePage from "../pages/employee/shared/EmployeeProfilePage";
import EmployeeProceduresPage from "../pages/employee/shared/EmployeeProceduresPage";
import EmployeeWeeklyDTRPage from "../pages/employee/shared/EmployeeWeeklyDTRPage";

import SafetyOfficerDashboardPage from "../pages/employee/safety-officer/SafetyOfficerDashboardPage";

import DriverDTRDashboardPage from "../pages/employee/driver/DriverDTRDashboardPage";
import DriverTripsPage from "../pages/employee/driver/DriverTripsPage";
import DriverWeeklyDTRPage from "../pages/employee/driver/DriverWeeklyDTRPage";
import DriverProfilePage from "../pages/employee/driver/DriverProfilePage";

export default function AppRoutes() {
  return (
    <Switch>
      <Route exact path="/">
        <Redirect to="/login" />
      </Route>

      <Route exact path="/login" component={LoginPage} />
      <Route exact path="/register" component={RegisterPage} />
      <Route exact path="/forgot-password" component={ForgotPasswordPage} />
      <Route exact path="/unauthorized" component={UnauthorizedPage} />

      {/* Admin routes - Admin only */}
      <Route exact path="/admin">
        <RoleRoute roles={['Admin']}>
          <PortalLayout role="admin">
            <AdminDashboardPage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/admin/employees">
        <RoleRoute roles={['Admin']}>
          <PortalLayout role="admin">
            <AdminEmployeesPage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/admin/timesheet">
        <RoleRoute roles={['Admin']}>
          <PortalLayout role="admin">
            <AdminTimesheetPage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/admin/leave">
        <RoleRoute roles={['Admin']}>
          <PortalLayout role="admin">
            <AdminLeavePage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/admin/projects">
        <RoleRoute roles={['Admin']}>
          <PortalLayout role="admin">
            <AdminProjectsPage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/admin/procedures">
        <RoleRoute roles={['Admin', 'Safety Officer']}>
          <PortalLayout role="admin">
            <AdminProceduresPage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/admin/reports">
        <RoleRoute roles={['Admin']}>
          <PortalLayout role="admin">
            <AdminReportsPage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/admin/profile">
        <RoleRoute roles={['Admin']}>
          <PortalLayout role="admin">
            <EmployeeProfilePage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      {/* Employee routes - Office Staff, Warehouse Staff, and Safety Officer (for self clock-in/out) */}
      <Route exact path="/employee/dtr">
        <RoleRoute roles={['Office Staff', 'Warehouse Staff', 'Safety Officer']}>
          <PortalLayout role="employee">
            <EmployeeDTRPage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/employee/weekly-dtr">
        <RoleRoute roles={['Office Staff', 'Warehouse Staff', 'Safety Officer']}>
          <PortalLayout role="employee">
            <EmployeeWeeklyDTRPage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/employee/leave">
        <RoleRoute roles={['Admin', 'Office Staff', 'Warehouse Staff', 'Safety Officer']}>
          <PortalLayout role="employee">
            <EmployeeLeavePage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/employee/procedures">
        <RoleRoute roles={['Admin', 'Office Staff', 'Warehouse Staff', 'Safety Officer']}>
          <PortalLayout role="employee">
            <EmployeeProceduresPage canManageProcedures={false} />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/employee/profile">
        <RoleRoute roles={['Admin', 'Office Staff', 'Warehouse Staff', 'Safety Officer']}>
          <PortalLayout role="employee">
            <EmployeeProfilePage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      {/* Safety officer routes */}
      <Route exact path="/safety">
        <RoleRoute roles={['Safety Officer']}>
          <PortalLayout role="safety">
            <SafetyOfficerDashboardPage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/safety/dtr">
        <RoleRoute roles={['Safety Officer']}>
          <PortalLayout role="safety">
            <EmployeeDTRPage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/safety/weekly-dtr">
        <RoleRoute roles={['Safety Officer']}>
          <PortalLayout role="safety">
            <EmployeeWeeklyDTRPage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/safety/procedures">
        <RoleRoute roles={['Safety Officer', 'Admin']}>
          <PortalLayout role="safety">
            <EmployeeProceduresPage canManageProcedures={true} />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/safety/profile">
        <RoleRoute roles={['Safety Officer']}>
          <PortalLayout role="safety">
            <EmployeeProfilePage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      {/* Driver routes - Driver only */}
      <Route exact path="/driver">
        <RoleRoute roles={['Driver']}>
          <DriverLayout>
            <DriverDTRDashboardPage />
          </DriverLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/driver/simple-dtr">
        <RoleRoute roles={['Driver']}>
          <DriverLayout>
            <DriverDTRDashboardPage />
          </DriverLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/driver/trips">
        <RoleRoute roles={['Driver']}>
          <DriverLayout>
            <DriverTripsPage />
          </DriverLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/driver/weekly-dtr">
        <RoleRoute roles={['Driver']}>
          <DriverLayout>
            <DriverWeeklyDTRPage />
          </DriverLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/driver/profile">
        <RoleRoute roles={['Driver']}>
          <DriverLayout>
            <DriverProfilePage />
          </DriverLayout>
        </RoleRoute>
      </Route>

      <Redirect to="/login" />
    </Switch>
  );
}