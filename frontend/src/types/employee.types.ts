export interface Employee {
  id: string;
  employee_id: string;
  full_name: string;
  email: string;
  phone?: string;
  department?: string;
  position?: string;
  role_id?: string;
  role?: Role;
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
  password?: string; // Required for creating new employees
  phone?: string;
  department?: string;
  position?: string;
  role_id?: string;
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
