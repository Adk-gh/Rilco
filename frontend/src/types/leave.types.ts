export type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type LeaveType = 'vacation' | 'sick' | 'personal' | 'emergency' | 'maternity' | 'paternity';

export interface LeaveRequest {
  id: string;
  employee_id: string;
  employee_name: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  status: LeaveStatus;
  approved_by?: string;
  approved_at?: string;
  remarks?: string;
  created_at: string;
  updated_at: string;
}

export interface LeaveFormData {
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
}

export interface LeaveBalance {
  vacation: number;
  sick: number;
  personal: number;
  used_vacation: number;
  used_sick: number;
  used_personal: number;
}
