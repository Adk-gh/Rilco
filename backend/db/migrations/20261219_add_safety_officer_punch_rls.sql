-- RLS policies for safety officers to punch time for assigned workers
-- This migration grants safety officers permission to insert punches on behalf
-- of their assigned workers via the worker_safety_officers join table.
--
-- Run this in Supabase SQL Editor or via Supabase CLI.
--
-- Related:
--   - 20261217_add_worker_safety_officers_join.sql (creates the join table)
--   - 20261212_add_dtr_punches_and_sites.sql (initial DTR RLS policies)

-- Enable row level security on dtr_punches (should already be enabled)
ALTER TABLE dtr_punches ENABLE ROW LEVEL SECURITY;

-- Safety officers can view punches for their assigned workers
DROP POLICY IF EXISTS "Safety officers can view assigned workers' punches" ON dtr_punches;
CREATE POLICY "Safety officers can view assigned workers' punches" ON dtr_punches
  FOR SELECT
  USING (
    -- Safety officers can view their own punches
    auth.uid() = dtr_punches.user_id
    OR EXISTS (
      SELECT 1 FROM worker_safety_officers wso
      WHERE wso.worker_id = dtr_punches.user_id
        AND wso.safety_officer_id = auth.uid()
    )
  );

-- Safety officers can insert punches for their assigned workers
DROP POLICY IF EXISTS "Safety officers can punch for assigned workers" ON dtr_punches;
CREATE POLICY "Safety officers can punch for assigned workers" ON dtr_punches
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM worker_safety_officers wso
      WHERE wso.worker_id = user_id
        AND wso.safety_officer_id = auth.uid()
    )
  );

-- Safety officers can update punches for their assigned workers (for corrections)
DROP POLICY IF EXISTS "Safety officers can update assigned workers' punches" ON dtr_punches;
CREATE POLICY "Safety officers can update assigned workers' punches" ON dtr_punches
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM worker_safety_officers wso
      WHERE wso.worker_id = dtr_punches.user_id
        AND wso.safety_officer_id = auth.uid()
    )
  );

-- Safety officers can view all punches for their site (via worker assignment)
-- This policy is already covered by "Safety officers can view assigned workers' punches"
-- but we add it explicitly for clarity when viewing via review endpoints

-- Optional: Create a dedicated view for safety officers to see their workers' punches
DROP VIEW IF EXISTS safety_officer_punches;
CREATE VIEW safety_officer_punches AS
SELECT
  dp.*,
  ep.full_name as worker_name,
  ep.employee_id as worker_employee_id,
  ep.site as worker_site
FROM dtr_punches dp
JOIN worker_safety_officers wso ON wso.worker_id = dp.user_id
JOIN employee_profiles ep ON ep.id = dp.user_id
WHERE wso.safety_officer_id = auth.uid();

-- Grant access to the view for authenticated users
GRANT SELECT ON safety_officer_punches TO authenticated;