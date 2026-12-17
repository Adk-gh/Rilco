-- Workers can be assigned to MULTIPLE safety officers.
-- Replaces the single assigned_safety_officer_id column with a join table.
-- Idempotent: safe to run multiple times.
--
--   worker_safety_officers (worker_id, safety_officer_id)  PK (worker_id, safety_officer_id)
--
-- The single column is NOT dropped here (kept for rollback safety) — the code
-- stops using it. To drop it later, see the commented block at the bottom.

-- 1. Join table
CREATE TABLE IF NOT EXISTS public.worker_safety_officers (
  worker_id UUID NOT NULL REFERENCES public.employee_profiles(id) ON DELETE CASCADE,
  safety_officer_id UUID NOT NULL REFERENCES public.employee_profiles(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT worker_safety_officers_pkey PRIMARY KEY (worker_id, safety_officer_id),
  CONSTRAINT worker_safety_officers_no_self CHECK (worker_id <> safety_officer_id)
);

-- Officers look up their assignments by safety_officer_id; the PK covers worker lookups
CREATE INDEX IF NOT EXISTS idx_wso_safety_officer
  ON public.worker_safety_officers(safety_officer_id);

-- 2. Migrate any existing single-column assignments (no-op if there are none)
INSERT INTO public.worker_safety_officers (worker_id, safety_officer_id)
SELECT ep.id, ep.assigned_safety_officer_id
FROM public.employee_profiles ep
WHERE ep.assigned_safety_officer_id IS NOT NULL
ON CONFLICT DO NOTHING;

-- 3. Replace the employee_profiles RLS policy that referenced the single column.
--    The new policy reads the join table (no self-referencing subquery on
--    employee_profiles itself, so there is no RLS recursion risk).
DROP POLICY IF EXISTS "Safety officers can view assigned workers" ON public.employee_profiles;
CREATE POLICY "Safety officers can view assigned workers" ON public.employee_profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.worker_safety_officers wso
      WHERE wso.worker_id = employee_profiles.id
        AND wso.safety_officer_id = auth.uid()
    )
  );

-- 4. RLS on the join table itself: officers see their own assignments,
--    workers (if they ever could sign in) would see their own rows.
--    No subqueries -> no recursion. Admin/backend writes use the service role,
--    which bypasses RLS.
ALTER TABLE public.worker_safety_officers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Officer and worker can view assignment" ON public.worker_safety_officers;
CREATE POLICY "Officer and worker can view assignment" ON public.worker_safety_officers
  FOR SELECT
  USING (safety_officer_id = auth.uid() OR worker_id = auth.uid());

GRANT SELECT ON public.worker_safety_officers TO authenticated;

-- 5. (LATER, OPTIONAL) Once nothing references the old column anymore, you can drop it:
--
-- DROP POLICY IF EXISTS "Safety officers can view assigned workers (legacy)" ON public.employee_profiles;
-- ALTER TABLE public.employee_profiles DROP COLUMN assigned_safety_officer_id;
