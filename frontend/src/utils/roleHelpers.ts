import { ROLES, type Role } from '../config/roles';

export const isAdmin = (role: string): boolean => role === ROLES.ADMIN;
export const isDriver = (role: string): boolean => role === ROLES.DRIVER;
export const isOfficeStaff = (role: string): boolean => role === ROLES.OFFICE_STAFF;
export const isSafetyOfficer = (role: string): boolean => role === ROLES.SAFETY_OFFICER;

export const hasRole = (userRole: string, allowedRoles: string[]): boolean => {
  return allowedRoles.includes(userRole);
};

export const getHomePath = (role: string): string => {
  switch (role) {
    case ROLES.ADMIN:
      return '/admin/dashboard';
    case ROLES.DRIVER:
      return '/driver/dashboard';
    case ROLES.OFFICE_STAFF:
      return '/employee/dtr';
    case ROLES.SAFETY_OFFICER:
      return '/safety-officer/dashboard';
    default:
      return '/';
  }
};

export const getRoleColor = (role: string): string => {
  switch (role) {
    case ROLES.ADMIN:
      return 'danger';
    case ROLES.DRIVER:
      return 'primary';
    case ROLES.OFFICE_STAFF:
      return 'success';
    case ROLES.SAFETY_OFFICER:
      return 'warning';
    default:
      return 'medium';
  }
};
