/**
 * One-off READ-ONLY schema introspection (information_schema + pg_catalog).
 * Uses the same exec_sql rpc as fix-rls.js. No writes are performed.
 */
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const queries = {
  employee_profiles_columns: `SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_name = 'employee_profiles' ORDER BY ordinal_position;`,
  employee_profiles_constraints: `SELECT conname, pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conrelid = 'employee_profiles'::regclass;`,
  time_entries_columns: `SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'time_entries' ORDER BY ordinal_position;`,
  time_entries_constraints: `SELECT conname, pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conrelid = 'time_entries'::regclass;`,
  roles_rows: `SELECT id, name FROM roles ORDER BY name;`,
  existing_ids: `SELECT employee_id, role_id IS NOT NULL AS has_role, email FROM employee_profiles ORDER BY employee_id;`,
  sites_rows: `SELECT id, name FROM sites ORDER BY name;`,
};

(async () => {
  for (const [name, sql] of Object.entries(queries)) {
    const { data, error } = await supabaseAdmin.rpc('exec_sql', { sql });
    console.log(`=== ${name} ===`);
    if (error) console.log('ERROR:', error.message);
    else console.log(JSON.stringify(data, null, 1));
    console.log('');
  }
})();
