import supabase from './supabase';
import type { ReportFilter, ReportData } from '../types/report.types';

export const reportService = {
  async generate(filter: ReportFilter): Promise<ReportData> {
    // In a real app, this would call a backend endpoint or aggregate data
    const { data, error } = await supabase.rpc('generate_report', {
      report_type: filter.type,
      start_date: filter.start_date,
      end_date: filter.end_date,
      department: filter.department || null,
    });
    if (error) throw error;
    return data;
  },

  async getReportHistory(): Promise<ReportData[]> {
    const { data, error } = await supabase.from('reports').select('*').order('generated_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  async exportReport(reportId: string, format: 'pdf' | 'csv' | 'xlsx'): Promise<Blob> {
    const response = await fetch(`/api/reports/${reportId}/export?format=${format}`);
    if (!response.ok) throw new Error('Export failed');
    return response.blob();
  },
};

export default reportService;
