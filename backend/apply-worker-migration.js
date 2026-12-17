/**
 * One-off: apply the 20261218 worker migration to the live DB via exec_sql rpc.
 * Read the SQL file and run its statements one at a time (exec_sql runs a single
 * statement per call in some setups, so split on ; at top level).
 * DELETE THIS FILE after it has run.
 */
const { createClient } = require('@supabase/supabase-js');
const { readFileSync } = require('fs');
const path = require('path');
require('dotenv').config();

const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Split SQL into statements on semicolons that are not inside $$ ... $$ blocks.
function splitStatements(sql) {
  const statements = [];
  let current = '';
  let inDollar = false;
  for (let i = 0; i < sql.length; i++) {
    const two = sql.slice(i, i + 2);
    if (two === '$$') {
      inDollar = !inDollar;
      current += two;
      i++;
      continue;
    }
    if (sql[i] === ';' && !inDollar) {
      if (current.trim()) statements.push(current.trim());
      current = '';
      continue;
    }
    current += sql[i];
  }
  if (current.trim()) statements.push(current.trim());
  return statements;
}

async function main() {
  const files = [
    '20261218_add_worker_role_and_assignment.sql',
    '20261218_add_project_id_to_employee_profiles.sql',
  ];

  let total = 0;
  for (const file of files) {
    const sql = readFileSync(path.join(__dirname, 'db', 'migrations', file), 'utf8');
    const statements = splitStatements(sql);

    console.log(`\n=== ${file}: ${statements.length} statements ===\n`);
    total += statements.length;

    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i];
      const preview = stmt.replace(/\s+/g, ' ').slice(0, 80);
      const { error } = await supabaseAdmin.rpc('exec_sql', { sql: stmt });
      if (error) {
        console.error(`[${i + 1}] FAILED: ${preview}`);
        console.error(`    ${error.message}`);
        process.exitCode = 1;
      } else {
        console.log(`[${i + 1}] ok: ${preview}`);
      }
    }
  }

  // Verify
  console.log('\nVerifying...');
  const { data: roleRow, error: roleErr } = await supabaseAdmin
    .from('roles')
    .select('id, name')
    .eq('name', 'Worker')
    .maybeSingle();
  console.log('Worker role:', roleErr ? `ERROR ${roleErr.message}` : roleRow ? `present (${roleRow.id})` : 'MISSING');

  const { error: colErr } = await supabaseAdmin
    .from('employee_profiles')
    .select('project_id')
    .limit(1);
  console.log('employee_profiles.project_id:', colErr ? `ERROR ${colErr.message}` : 'present');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
