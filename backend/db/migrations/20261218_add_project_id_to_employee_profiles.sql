-- Workers feature: link a worker (or employee) to a project
-- Idempotent: safe to run multiple times.
--
-- Workers are assigned to a project when added in the admin employee modal.
-- The dropdown reads from the existing projects table.

ALTER TABLE employee_profiles
  ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES projects(id);
