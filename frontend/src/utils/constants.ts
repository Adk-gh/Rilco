export const APP_NAME = 'RILCO SYS';
export const APP_VERSION = '1.0.0';

export const DEPARTMENTS = [
  'Administration',
  'Operations',
  'Logistics',
  'Safety',
  'Human Resources',
  'Finance',
  'IT',
] as const;

export const POSITIONS = [
  'Manager',
  'Supervisor',
  'Staff',
  'Driver',
  'Safety Officer',
  'Admin',
] as const;

export const LEAVE_TYPES = [
  { value: 'vacation', label: 'Vacation Leave' },
  { value: 'sick', label: 'Sick Leave' },
  { value: 'personal', label: 'Personal Leave' },
  { value: 'emergency', label: 'Emergency Leave' },
  { value: 'maternity', label: 'Maternity Leave' },
  { value: 'paternity', label: 'Paternity Leave' },
] as const;

export const PROJECT_STATUSES = [
  { value: 'planning', label: 'Planning' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
] as const;

export const ITEMS_PER_PAGE = 10;
