-- Run this in the Supabase SQL editor.
--
-- 1) DROP the old "one punch per label per user per day" UNIQUE constraint.
--    Split shifts need multiple TIME IN / TIME OUT rows per user per work_date,
--    and admin override (close shift) may insert a second same-day TIME OUT.
--    The controller-level guard already prevents duplicate labels *within an
--    open shift*, so this constraint is now redundant and harmful.
-- 2) Add admin-override audit columns: admin_inserted / inserted_by / inserted_at.
--
-- Idempotent: safe to run more than once.

ALTER TABLE dtr_punches
  DROP CONSTRAINT IF EXISTS dtr_punches_user_id_work_date_label_key;

ALTER TABLE dtr_punches
  ADD COLUMN IF NOT EXISTS admin_inserted BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS inserted_by UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS inserted_at TIMESTAMPTZ;
