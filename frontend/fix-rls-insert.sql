-- Fix RLS policies for employee_profiles to allow admin inserts
-- Run this in Supabase SQL Editor

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own profile" ON employee_profiles;
DROP POLICY IF EXISTS "Admins can view all employees" ON employee_profiles;
DROP POLICY IF EXISTS "Admins can insert employees" ON employee_profiles;
DROP POLICY IF EXISTS "Admins can update employees" ON employee_profiles;
DROP POLICY IF EXISTS "Admins can delete employees" ON employee_profiles;

-- Recreate with correct logic
-- Users can view their own profile
CREATE POLICY "Users can view own profile" ON employee_profiles
  FOR SELECT USING (auth.uid() = id);

-- Admins can view all employees - check via roles join
CREATE POLICY "Admins can view all employees" ON employee_profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM roles r
      JOIN employee_profiles ep ON ep.role_id = r.id
      WHERE ep.id = auth.uid() AND r.name = 'Admin'
    )
  );

-- Admins can INSERT employees - FIX: use WITH CHECK for INSERT
CREATE POLICY "Admins can insert employees" ON employee_profiles
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM roles r
      JOIN employee_profiles ep ON ep.role_id = r.id
      WHERE ep.id = auth.uid() AND r.name = 'Admin'
    )
  );

-- Admins can UPDATE employees
CREATE POLICY "Admins can update employees" ON employee_profiles
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM roles r
      JOIN employee_profiles ep ON ep.role_id = r.id
      WHERE ep.id = auth.uid() AND r.name = 'Admin'
    )
  );

-- Admins can DELETE employees
CREATE POLICY "Admins can delete employees" ON employee_profiles
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM roles r
      JOIN employee_profiles ep ON ep.role_id = r.id
      WHERE ep.id = auth.uid() AND r.name = 'Admin'
    )
  );

-- Ensure roles table is readable
DROP POLICY IF EXISTS "Roles are publicly viewable" ON roles;
CREATE POLICY "Roles are publicly viewable" ON roles
  FOR SELECT USING (true);
