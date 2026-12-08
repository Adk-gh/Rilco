export interface TimeEntry {
  id: string;
  employee_id: string;
  date: string;
  clock_in: string;
  clock_out?: string;
  break_start?: string;
  break_end?: string;
  total_hours: number;
  overtime_hours: number;
  status: 'present' | 'absent' | 'late' | 'half_day' | 'on_leave';
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface WeeklySummary {
  week_start: string;
  week_end: string;
  total_hours: number;
  regular_hours: number;
  overtime_hours: number;
  days_present: number;
  days_absent: number;
  days_late: number;
}

export interface DTRRecord {
  id: string;
  employee_id: string;
  employee_name: string;
  date: string;
  time_in: string;
  time_out: string;
  total_hours: number;
  status: string;
}
