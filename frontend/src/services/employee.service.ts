import api from './api';
import type { Employee, EmployeeFormData, EmployeeFilters, Role } from '../types/employee.types';

export const employeeService = {
  async getAll(filters?: EmployeeFilters): Promise<Employee[]> {
    const { employees } = await api.getEmployees();

    // Apply client-side filters for now (can be moved to server-side later)
    let filtered = employees || [];

    if (filters?.search) {
      const search = filters.search.toLowerCase();
      filtered = filtered.filter(e =>
        e.full_name.toLowerCase().includes(search) ||
        e.employee_id.toLowerCase().includes(search) ||
        e.email.toLowerCase().includes(search)
      );
    }
    if (filters?.department) {
      filtered = filtered.filter(e => e.department === filters.department);
    }
    if (filters?.role_id) {
      filtered = filtered.filter(e => e.role_id === filters.role_id);
    }
    if (filters?.status) {
      filtered = filtered.filter(e => e.status === filters.status);
    }

    return filtered;
  },

  async getById(id: string): Promise<Employee> {
    const { employee } = await api.getEmployee(id);
    return employee;
  },

  async create(employee: EmployeeFormData): Promise<Employee> {
    const { employee: newEmployee } = await api.createEmployee(employee);
    return newEmployee;
  },

  async update(id: string, updates: Partial<EmployeeFormData>): Promise<Employee> {
    const { employee } = await api.updateEmployee(id, updates);
    return employee;
  },

  async delete(id: string): Promise<void> {
    await api.deleteEmployee(id);
  },

  async getRoles(): Promise<Role[]> {
    const { roles } = await api.getRoles();
    return roles || [];
  },

  /** Next auto-assigned ID from the server (EMP-###### / WRK-######) */
  async getNextId(prefix: 'EMP' | 'WRK'): Promise<string> {
    const { next_id } = await api.getNextEmployeeId(prefix);
    return next_id;
  },

  /** Workers roster — Admin gets all, Safety Officer gets their assigned workers */
  async getSafetyWorkers(): Promise<Employee[]> {
    const { workers } = await api.getSafetyWorkers();
    return workers || [];
  },
};

export default employeeService;