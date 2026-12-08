import supabase from './supabase';
import type { TimeEntry } from '../types/timesheet.types';

export const timesheetService = {
  async getAll(): Promise<TimeEntry[]> {
    const { data, error } = await supabase.from('time_entries').select('*').order('date', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async getByEmployee(employeeId: string, startDate?: string, endDate?: string): Promise<TimeEntry[]> {
    let query = supabase.from('time_entries').select('*').eq('employee_id', employeeId);
    if (startDate) query = query.gte('date', startDate);
    if (endDate) query = query.lte('date', endDate);
    const { data, error } = await query.order('date', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async clockIn(employeeId: string): Promise<TimeEntry> {
    const now = new Date();
    const { data, error } = await supabase
      .from('time_entries')
      .insert({
        employee_id: employeeId,
        date: now.toISOString().split('T')[0],
        clock_in: now.toISOString(),
        status: 'present',
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async clockOut(entryId: string): Promise<TimeEntry> {
    const { data, error } = await supabase
      .from('time_entries')
      .update({ clock_out: new Date().toISOString() })
      .eq('id', entryId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};

export default timesheetService;
