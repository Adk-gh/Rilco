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

import OfficeStaffDTRPage from "../pages/employee/office-staff/OfficeStaffDTRPage";
import OfficeStaffLeavePage from "../pages/employee/office-staff/OfficeStaffLeavePage";
import OfficeStaffProceduresPage from "../pages/employee/office-staff/OfficeStaffProceduresPage";
import OfficeStaffProfilePage from "../pages/employee/office-staff/OfficeStaffProfilePage";

import SafetyOfficerDashboardPage from "../pages/employee/safety-officer/SafetyOfficerDashboardPage";
import SafetyOfficerDTRPage from "../pages/employee/safety-officer/SafetyOfficerDTRPage";
import SafetyOfficerProceduresPage from "../pages/employee/safety-officer/SafetyOfficerProceduresPage";
import SafetyOfficerProfilePage from "../pages/employee/safety-officer/SafetyOfficerProfilePage";

import DriverDashboardPage from "../pages/employee/driver/DriverDashboardPage";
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

      {/* Employee routes - Office Staff and Warehouse Staff */}
      <Route exact path="/employee/dtr">
        <RoleRoute roles={['Office Staff', 'Warehouse Staff', 'Safety Officer']}>
          <PortalLayout role="employee">
            <SafetyOfficerDTRPage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/employee/leave">
        <RoleRoute roles={['Admin', 'Office Staff', 'Safety Officer']}>
          <PortalLayout role="employee">
            <OfficeStaffLeavePage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/employee/procedures">
        <RoleRoute roles={['Admin', 'Warehouse Staff', 'Safety Officer']}>
          <PortalLayout role="employee">
            <SafetyOfficerProceduresPage />
          </PortalLayout>
        </RoleRoute>
      </Route>

      <Route exact path="/employee/profile">
        <RoleRoute roles={['Admin', 'Office Staff', 'Warehouse Staff', 'Safety Officer']}>
          <PortalLayout role="employee">
            <SafetyOfficerProfilePage />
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

      <Route exact path="/safety/procedures">
        <RoleRoute roles={['Safety Officer']}>
          <PortalLayout role="employee">
            <SafetyOfficerProceduresPage />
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