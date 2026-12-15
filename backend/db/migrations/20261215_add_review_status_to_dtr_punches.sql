-- Add review tracking to dtr_punches so admin approvals persist.
-- Run this in the Supabase SQL editor.

ALTER TABLE dtr_punches
  ADD COLUMN IF NOT EXISTS review_status TEXT CHECK (review_status IN ('approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_dtr_punches_review_status
  ON dtr_punches (review_status)
  WHERE review_status IS NOT NULL;
