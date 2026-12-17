import config from '../config';

const API_URL = config.apiUrl;

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchWithAuth<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('supabase.auth.token');

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(
      data.message || data.error || `HTTP error ${response.status}`,
      response.status,
      data
    );
  }

  return data as T;
}

export const api = {
  // Employees
  async getEmployees() {
    return fetchWithAuth<{ employees: Employee[] }>('/employees');
  },

  async getEmployee(id: string) {
    return fetchWithAuth<{ employee: Employee }>(`/employees/${id}`);
  },

  async createEmployee(employee: EmployeeFormData) {
    return fetchWithAuth<{ employee: Employee }>('/employees', {
      method: 'POST',
      body: JSON.stringify(employee),
    });
  },

  async updateEmployee(id: string, updates: Partial<EmployeeFormData>) {
    return fetchWithAuth<{ employee: Employee }>(`/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  },

  async deleteEmployee(id: string) {
    return fetchWithAuth<{ message: string }>(`/employees/${id}`, {
      method: 'DELETE',
    });
  },

  async getRoles() {
    return fetchWithAuth<{ roles: Role[] }>('/employees/roles');
  },

  async getNextEmployeeId(prefix: 'EMP' | 'WRK') {
    return fetchWithAuth<{ next_id: string }>(
      `/employees/next-id?prefix=${encodeURIComponent(prefix)}`
    );
  },

  async getSafetyWorkers() {
    return fetchWithAuth<{ workers: Employee[] }>('/employees/safety/workers');
  },
};

// Type imports to avoid circular dependencies
import type { Employee, EmployeeFormData, Role } from '../types/employee.types';

export default api;
export { ApiError };