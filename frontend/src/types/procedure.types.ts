export interface Procedure {
  id: string;
  title: string;
  description: string;
  category: string;
  content: string;
  version: string;
  status: 'draft' | 'published' | 'archived';
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ProcedureCategory {
  id: string;
  name: string;
  description: string;
  count: number;
}
