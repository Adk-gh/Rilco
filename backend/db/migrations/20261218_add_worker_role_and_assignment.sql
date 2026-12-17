-- Workers feature: Worker role, safety-officer assignment column, worker site
-- Idempotent: safe to run multiple times.
--
-- Workers are recorded on the system but never sign in:
--   - they get a Worker role row, a synthetic email and a random password they never see
--   - each worker is assigned to a safety officer who records their DTR
--   - their home site/location is stored as the site name (matches dtr_punches.nearest_site)

-- 1. Worker role (no login; DTR recorded by the assigned safety officer)
INSERT INTO roles (name, description)
VALUES ('Worker', 'Field worker record - no system login; DTR recorded by assigned safety officer')
ON CONFLICT (name) DO NOTHING;

-- 2. assigned_safety_officer_id on employee_profiles (references the officer's profile)
ALTER TABLE employee_profiles
  ADD COLUMN IF NOT EXISTS assigned_safety_officer_id UUID REFERENCES employee_profiles(id);

-- 3. Worker home site (text name from the sites table)
ALTER TABLE employee_profiles
  ADD COLUMN IF NOT EXISTS site TEXT;

-- 4. RLS policy so (if/when RLS is enabled on this table) safety officers can read
--    their assigned workers. Single-clause policy - no self-referencing EXISTS,
--    so there is no infinite-recursion risk.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'employee_profiles'
      AND policyname = 'Safety officers can view assigned workers'
  ) THEN
    CREATE POLICY "Safety officers can view assigned workers" ON employee_profiles
      FOR SELECT
      USING (auth.uid() = assigned_safety_officer_id);
  END IF;
END $$;
