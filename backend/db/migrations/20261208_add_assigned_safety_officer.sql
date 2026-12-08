-- Add assigned_safety_officer_id to employee_profiles
ALTER TABLE employee_profiles ADD COLUMN assigned_safety_officer_id UUID REFERENCES employee_profiles(id);

-- Update RLS policies to allow safety officers to see their assigned workers
CREATE POLICY "Safety officers can view assigned workers" ON employee_profiles
  FOR SELECT USING (
    auth.uid() = assigned_safety_officer_id OR
    EXISTS (
      SELECT 1 FROM employee_profiles officer
      WHERE officer.assigned_safety_officer_id = auth.uid()
    )
  );

-- Grant access to the new column
GRANT SELECT ON employee_profiles(assigned_safety_officer_id) TO authenticated;
