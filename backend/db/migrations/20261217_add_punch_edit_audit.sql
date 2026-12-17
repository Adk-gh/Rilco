-- Run this in the Supabase SQL editor.
--
-- Admin punch editing:
-- 1) dtr_edit_log — append-only audit trail for every punch edit.
--    One row per edited punch per edit action: who edited, when, what
--    changed (old -> new values), and why (admin's note).
-- 2) dtr_punches.edited_at / edited_by — quick "this punch was touched"
--    marker on the punch row itself (full history lives in dtr_edit_log).
--
-- Idempotent: safe to run more than once.

CREATE TABLE IF NOT EXISTS dtr_edit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  punch_id UUID NOT NULL REFERENCES dtr_punches(id) ON DELETE CASCADE,
  edited_by UUID NOT NULL REFERENCES auth.users(id),
  edited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- What kind of edit: 'edit_time' (punched_at change), 'label_change',
  -- 'delete' (punch removed), 'insert' (admin-created punch)
  action TEXT NOT NULL,
  -- Human-readable summary, e.g. 'TIME IN 08:05 -> 08:00'
  summary TEXT NOT NULL,
  -- Structured before/after (JSONB): { punched_at, label } before -> after
  old_value JSONB,
  new_value JSONB,
  -- Admin's free-text reason (required in the UI for edits)
  notes TEXT
);

ALTER TABLE dtr_edit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view edit log" ON dtr_edit_log;
CREATE POLICY "Admins can view edit log" ON dtr_edit_log
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM employee_profiles ep
      WHERE ep.id = auth.uid() AND ep.role = 'Admin'
    )
  );

-- Only the backend (service role, RLS bypassed) writes to the log —
-- no INSERT/UPDATE/DELETE policies for anyone else.

ALTER TABLE dtr_punches
  ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS edited_by UUID REFERENCES auth.users(id);
