export type ProjectStatus = 'planning' | 'in_progress' | 'on_hold' | 'completed' | 'cancelled';

export interface Project {
  id: string;
  name: string;
  description: string;
  client?: string;
  status: ProjectStatus;
  start_date: string;
  end_date?: string;
  budget?: number;
  progress: number;
  manager_id: string;
  manager_name?: string;
  team_members: string[];
  created_at: string;
  updated_at: string;
}

export interface ProjectFormData {
  name: string;
  description: string;
  client?: string;
  status: ProjectStatus;
  start_date: string;
  end_date?: string;
  budget?: number;
  manager_id: string;
}
