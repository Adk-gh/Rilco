-- Add UPDATE policy for driver_trips to allow users to end their own trips
DROP POLICY IF EXISTS "Users can update own trips" ON driver_trips;
CREATE POLICY "Users can update own trips" ON driver_trips FOR UPDATE USING (auth.uid()::text = driver_id::text) WITH CHECK (auth.uid()::text = driver_id::text);