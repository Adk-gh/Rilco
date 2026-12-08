const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function fixRLS() {
  console.log('Fixing RLS policies...');

  // First, drop the problematic policies
  const policiesToDrop = [
    'Admins can view all employees',
    'Admins can view all attendance',
    'Admins can view all leaves',
    'Admins can view all trips',
    'Admins can view all overtime',
    'Admins can view all time_entries',
    'Admins can view all leave_balances',
    'Admins can view all procedures',
    'Admins can view all driver_trips',
    'Admins can view all projects'
  ];

  const tables = ['employee_profiles', 'attendance_logs', 'leaves', 'driver_trips', 'overtime_logs', 'time_entries', 'leave_balances', 'procedures', 'projects'];

  for (const policyName of policiesToDrop) {
    for (const table of tables) {
      try {
        const { error } = await supabaseAdmin.rpc('exec_sql', { sql: `DROP POLICY IF EXISTS "${policyName}" ON ${table};` });
        if (!error) console.log(`Dropped: ${policyName} on ${table}`);
      } catch (e) {
        // ignore
      }
    }
  }

  // Now create fixed policies using auth.jwt() user_metadata
  const fixedPolicies = [
    // Employee profiles - Admins can view all
    `CREATE POLICY "Admins can view all employees" ON employee_profiles
      FOR SELECT USING (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,
    `CREATE POLICY "Admins can insert employees" ON employee_profiles
      FOR INSERT WITH CHECK (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,
    `CREATE POLICY "Admins can update employees" ON employee_profiles
      FOR UPDATE USING (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,
    `CREATE POLICY "Admins can delete employees" ON employee_profiles
      FOR DELETE USING (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,

    // Attendance logs - Admins can view all
    `CREATE POLICY "Admins can view all attendance" ON attendance_logs
      FOR SELECT USING (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,
    `CREATE POLICY "Admins can insert attendance" ON attendance_logs
      FOR INSERT WITH CHECK (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,

    // Leaves - Admins can view all
    `CREATE POLICY "Admins can view all leaves" ON leaves
      FOR SELECT USING (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,
    `CREATE POLICY "Admins can insert leaves" ON leaves
      FOR INSERT WITH CHECK (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,
    `CREATE POLICY "Admins can update leaves" ON leaves
      FOR UPDATE USING (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,

    // Driver trips - Admins can view all
    `CREATE POLICY "Admins can view all trips" ON driver_trips
      FOR SELECT USING (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,
    `CREATE POLICY "Admins can insert trips" ON driver_trips
      FOR INSERT WITH CHECK (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,

    // Overtime logs - Admins can view all
    `CREATE POLICY "Admins can view all overtime" ON overtime_logs
      FOR SELECT USING (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,

    // Time entries - Admins can view all
    `CREATE POLICY "Admins can view all time_entries" ON time_entries
      FOR SELECT USING (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,

    // Leave balances - Admins can view all
    `CREATE POLICY "Admins can view all leave_balances" ON leave_balances
      FOR SELECT USING (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,

    // Procedures - Admins can view all
    `CREATE POLICY "Admins can view all procedures" ON procedures
      FOR SELECT USING (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,

    // Projects - Admins can view all
    `CREATE POLICY "Admins can view all projects" ON projects
      FOR SELECT USING (
        (auth.jwt() -> 'user_metadata' ->> 'role_id') = (SELECT id FROM roles WHERE name = 'Admin')
      );`,
  ];

  for (const sql of fixedPolicies) {
    try {
      const { error } = await supabaseAdmin.rpc('exec_sql', { sql });
      if (error) {
        console.log('Error:', error.message);
      } else {
        console.log('Created policy');
      }
    } catch (e) {
      console.log('Exception:', e.message);
    }
  }

  console.log('RLS fix complete!');
}

fixRLS().catch(console.error);