export type ReportType = 'attendance' | 'leave' | 'project' | 'trip' | 'payroll';

export interface ReportFilter {
  type: ReportType;
  start_date: string;
  end_date: string;
  department?: string;
  employee_id?: string;
}

export interface ReportData {
  id: string;
  type: ReportType;
  title: string;
  generated_at: string;
  data: Record<string, unknown>;
  summary: Record<string, number>;
}

export interface ReportExportOptions {
  format: 'pdf' | 'csv' | 'xlsx';
  includeCharts: boolean;
}
