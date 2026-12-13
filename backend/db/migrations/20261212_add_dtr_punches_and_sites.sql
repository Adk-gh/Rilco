-- Create sites table for geofencing
CREATE TABLE IF NOT EXISTS sites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  radius_m INTEGER NOT NULL DEFAULT 200,
  type TEXT NOT NULL CHECK (type IN ('driver', 'office')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create driver_trips table for trip tracking
CREATE TABLE IF NOT EXISTS driver_trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID REFERENCES employee_profiles(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id),
  origin VARCHAR(100) NOT NULL,
  destination VARCHAR(100) NOT NULL,
  purpose TEXT,
  departure_date TIMESTAMPTZ NOT NULL,
  departure_time TIME WITH TIME ZONE NOT NULL,
  arrival_date TIMESTAMPTZ,
  arrival_time TIME WITH TIME ZONE,
  distance_km NUMERIC(8, 2),
  fuel_consumed NUMERIC(8, 2),
  status VARCHAR(20) DEFAULT 'scheduled',
  notes TEXT,
  vehicle_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create dtr_punches table
CREATE TABLE IF NOT EXISTS dtr_punches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  work_date DATE NOT NULL,
  label TEXT NOT NULL CHECK (label IN ('AM IN', 'AM OUT', 'PM IN', 'PM OUT', 'OT IN', 'OT OUT', 'TIME IN', 'BREAK OUT', 'BREAK IN', 'TIME OUT')),
  punched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),           -- server timestamp (source of truth)
  client_time TIMESTAMPTZ,                                 -- client-reported time (for audit)
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  accuracy_m DOUBLE PRECISION NOT NULL,
  nearest_site TEXT,
  distance_m DOUBLE PRECISION,
  within_site BOOLEAN NOT NULL DEFAULT FALSE,
  photo_url TEXT,                                          -- Supabase Storage URL
  employee_id TEXT,                                        -- Employee ID
  employee_name TEXT,                                      -- Employee name
  full_location TEXT,                                      -- Reverse-geocoded address
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- One punch per label per user per day
  UNIQUE (user_id, work_date, label)
);

-- Enable RLS (idempotent - won't error if already enabled)
ALTER TABLE sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE dtr_punches ENABLE ROW LEVEL SECURITY;
ALTER TABLE driver_trips ENABLE ROW LEVEL SECURITY;

-- Sites policies: everyone can read, only admins can modify
-- Drop existing policies first to avoid conflicts, then create fresh ones
DROP POLICY IF EXISTS "Anyone can view sites" ON sites;
CREATE POLICY "Anyone can view sites" ON sites FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage sites" ON sites;
CREATE POLICY "Admins can manage sites" ON sites FOR ALL USING (
  EXISTS (
    SELECT 1 FROM employee_profiles
    WHERE id = auth.uid() AND role_id IN (
      SELECT id FROM roles WHERE name = 'Admin'
    )
  )
);

-- DTR Punches policies: users can insert their own, view their own, admins can view all
DROP POLICY IF EXISTS "Users can insert own punches" ON dtr_punches;
CREATE POLICY "Users can insert own punches" ON dtr_punches FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own punches" ON dtr_punches;
CREATE POLICY "Users can view own punches" ON dtr_punches FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all punches" ON dtr_punches;
CREATE POLICY "Admins can view all punches" ON dtr_punches FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM employee_profiles
    WHERE id = auth.uid() AND role_id IN (
      SELECT id FROM roles WHERE name = 'Admin'
    )
  )
);

-- Driver Trips policies: users can insert their own trips, view their own trips, admins can view all
DROP POLICY IF EXISTS "Users can insert own trips" ON driver_trips;
CREATE POLICY "Users can insert own trips" ON driver_trips FOR INSERT WITH CHECK (auth.uid()::text = driver_id::text);

DROP POLICY IF EXISTS "Users can view own trips" ON driver_trips;
CREATE POLICY "Users can view own trips" ON driver_trips FOR SELECT USING (auth.uid()::text = driver_id::text);

DROP POLICY IF EXISTS "Admins can view all trips" ON driver_trips;
CREATE POLICY "Admins can view all trips" ON driver_trips FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM employee_profiles
    WHERE id = auth.uid() AND role_id IN (
      SELECT id FROM roles WHERE name = 'Admin'
    )
  )
);

-- Insert default sites (replace coordinates with real values)
INSERT INTO sites (name, lat, lng, radius_m, type) VALUES
  ('Trinoma', 14.6544, 121.0336, 200, 'driver'),
  ('Mall of Asia', 14.5352, 120.9822, 200, 'driver'),
  ('Uptown Taguig', 14.556, 121.0553, 200, 'driver'),
  ('Head Office', 14.5547, 121.0244, 150, 'office')
ON CONFLICT DO NOTHING;

-- Create Supabase Storage bucket for DTR photos
-- Note: This must be run in Supabase SQL Editor or via Supabase CLI
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES ('dtr-photos', 'dtr-photos', true, 1048576, ARRAY['image/jpeg'])
-- ON CONFLICT (id) DO NOTHING;
--
-- CREATE POLICY "Users can upload their own DTR photos" ON storage.objects
--   FOR INSERT WITH CHECK (bucket_id = 'dtr-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
--
-- CREATE POLICY "Users can view their own DTR photos" ON storage.objects
--   FOR SELECT USING (bucket_id = 'dtr-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
--
-- CREATE POLICY "Admins can view all DTR photos" ON storage.objects
--   FOR SELECT USING (
--     bucket_id = 'dtr-photos' AND
--     EXISTS (
--       SELECT 1 FROM employee_profiles
--       WHERE id = auth.uid() AND role_id IN (
--         SELECT id FROM roles WHERE name = 'Admin'
--       )
--     )
--   );