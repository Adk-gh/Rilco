-- Add missing columns to dtr_punches if they don't exist
ALTER TABLE dtr_punches
ADD COLUMN IF NOT EXISTS employee_id TEXT,
ADD COLUMN IF NOT EXISTS employee_name TEXT,
ADD COLUMN IF NOT EXISTS full_location TEXT;
