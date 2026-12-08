import supabase from './supabase';
import type { LeaveRequest, LeaveFormData } from '../types/leave.types';

export const leaveService = {
  async getAll(): Promise<LeaveRequest[]> {
    const { data, error } = await supabase.from('leave_requests').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async getByEmployee(employeeId: string): Promise<LeaveRequest[]> {
    const { data, error } = await supabase.from('leave_requests').select('*').eq('employee_id', employeeId).order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async create(request: LeaveFormData & { employee_id: string }): Promise<LeaveRequest> {
    const { data, error } = await supabase.from('leave_requests').insert({ ...request, status: 'pending' }).select().single();
    if (error) throw error;
    return data;
  },

  async updateStatus(id: string, status: string, remarks?: string): Promise<LeaveRequest> {
    const { data, error } = await supabase.from('leave_requests').update({ status, remarks, approved_at: new Date().toISOString() }).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('leave_requests').delete().eq('id', id);
    if (error) throw error;
  },
};

export default leaveService;
