export interface Employee {
  id: string;
  employee_id: string;
  full_name: string;
  email: string;
  phone?: string;
  department?: string;
  position?: string;
  site?: string;
  role_id?: string;
  role?: Role;
  project_id?: string | null;
  project?: { id: string; name: string } | null;
  assigned_safety_officer_id?: string | null; // legacy single assignment (read-only back-compat)
  assigned_safety_officer?: { id: string; full_name: string } | null; // legacy
  assigned_safety_officer_ids?: string[]; // multi-assignment via worker_safety_officers
  assigned_safety_officers?: { id: string; full_name: string; employee_id?: string }[] | null;
  employment_type: 'Regular' | 'Casual' | 'Contract' | 'Part-time';
  status: 'active' | 'inactive' | 'on_leave';
  date_hired?: string;
  date_left?: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface EmployeeFormData {
  employee_id: string;
  full_name: string;
  email: string;
  password?: string; // Required for creating new employees (not workers)
  phone?: string;
  department?: string;
  position?: string;
  site?: string;
  role_id?: string;
  project_id?: string | null;
  assigned_safety_officer_id?: string | null; // legacy single assignment
  assigned_safety_officer_ids: string[]; // multi-assignment via worker_safety_officers
  employment_type: 'Regular' | 'Casual' | 'Contract' | 'Part-time';
  status: 'active' | 'inactive' | 'on_leave';
  date_hired?: string;
}

export interface EmployeeFilters {
  search?: string;
  department?: string;
  role_id?: string;
  status?: string;
}
