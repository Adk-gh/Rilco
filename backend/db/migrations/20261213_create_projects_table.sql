-- For existing projects table - ensure policies are set correctly
-- This migration handles both new table creation and existing table policy setup

-- Drop existing policies to start fresh (idempotent)
DROP POLICY IF EXISTS "Anyone can view active projects" ON projects;
DROP POLICY IF EXISTS "Admins can manage projects" ON projects;

-- Create permissive policy for active projects selection
-- This allows authenticated users to read active projects
CREATE POLICY "Anyone can view active projects" ON projects
FOR SELECT USING (is_active = true);

-- Admin management policy
CREATE POLICY "Admins can manage projects" ON projects FOR ALL USING (
  EXISTS (
    SELECT 1 FROM employee_profiles
    WHERE id = auth.uid() AND role_id IN (
      SELECT id FROM roles WHERE name = 'Admin'
    )
  )
);

-- Ensure default projects exist (idempotent - won't duplicate)
INSERT INTO projects (name, description) VALUES
  ('Calvin Klein', 'Calvin Klein project'),
  ('Lacoste', 'Lacoste project'),
  ('Warehouse', 'Warehouse operations')
ON CONFLICT (name) DO NOTHING;