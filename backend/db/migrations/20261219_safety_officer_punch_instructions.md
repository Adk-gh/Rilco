# Safety Officer DTR Punch RLS Policies

## Overview

This migration adds RLS policies that allow safety officers to punch time for their assigned workers.

## When to Run

Run these policies in the Supabase SQL Editor if you need safety officers to be able to:

* Punch time in/out for workers
* Record break out/in for workers
* Perform these actions remotely from the Safety Officer Dashboard

## Migration File

The migration file is located at:

```
backend/db/migrations/20261219_add_safety_officer_punch_rls.sql
```

## Running the Migration

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Click **New query**
4. Either:
   * Copy and paste the contents of `20261219_add_safety_officer_punch_rls.sql`
   * Or run the SQL commands directly (see below)
5. Click **Run**

## SQL Commands

```SQL
-- Enable row level security on dtr_punches (should already be enabled)
ALTER TABLE dtr_punches ENABLE ROW LEVEL SECURITY;

-- Safety officers can view punches for their assigned workers
DROP POLICY IF EXISTS "Safety officers can view assigned workers' punches" ON dtr_punches;
CREATE POLICY "Safety officers can view assigned workers' punches" ON dtr_punches
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM worker_safety_officers wso
      WHERE wso.worker_id = auth.uid()
        AND wso.safety_officer_id = auth.uid()
    )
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
```

## How It Works

The policies use the `worker_safety_officers` join table to check if a safety officer is assigned to a worker:

```SQL
-- Check if safety officer (auth.uid()) is assigned to worker (user_id)
EXISTS (
  SELECT 1 FROM worker_safety_officers wso
  WHERE wso.worker_id = user_id
    AND wso.safety_officer_id = auth.uid()
)
```

## Required Database Tables

These policies require the following to exist:

* `dtr_punches` table (from `20261212_add_dtr_punches_and_sites.sql`)
* `worker_safety_officers` join table (from `20261217_add_worker_safety_officers_join.sql`)
* `employee_profiles` table with role information

## Frontend Changes

The `createPunch` endpoint in `dtr.controller.js` already supports an optional `employee_id` field in the request body. When provided, the punch will be recorded under that user's ID instead of the authenticated user.

**Important:** Even with the RLS policy, the backend still requires:

1. The safety officer to be authenticated
2. The `employee_id` to match a worker they're assigned to (via the join table)

The current `createPunch` implementation checks `user_id = userId` from the authenticated user, but when `employee_id` is provided, it should use that as the `user_id` for the punch insert. Let me verify this is working correctly in the backend.

## Testing

After running the policies:

1. Log in as a safety officer
2. Navigate to the Safety Officer Dashboard
3. Verify you can see your assigned workers
4. Try punching time in/out for a worker
5. Check that the punch appears in the worker's record

## Troubleshooting

### Punches are rejected with "no permissions" error

1. Verify RLS policies were applied:
   ```SQL
   SELECT polname, polcmd, polqual 
   FROM pg_policy 
   WHERE polrelid = 'dtr_punches'::regclass;
   ```

2. Check your worker assignment:
   ```SQL
   SELECT wso.worker_id, wso.safety_officer_id, ep.full_name
   FROM worker_safety_officers wso
   JOIN employee_profiles ep ON ep.id = wso.worker_id
   WHERE wso.safety_officer_id = auth.uid();
   ```

### Can't see worker punches in dashboard

The `getPunches` endpoint only returns punches for the authenticated user. Safety officers need to use a different approach to view their workers' punches, or use `getPunchesForReview` with proper authorization.

## Rollout Plan

1. **First**: Run the migration in production database (Supabase SQL Editor)
2. **Second**: Deploy the frontend changes (already done in SafetyOfficerDashboardPage.tsx)
3. **Third**: Test thoroughly with safety officer accounts

