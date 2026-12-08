export async function up(knex) {
  await knex.schema.table('employee_profiles', (table) => {
    table.uuid('assigned_safety_officer_id').references('employee_profiles.id').after('role_id');
  });
}

export async function down(knex) {
  await knex.schema.table('employee_profiles', (table) => {
    table.dropColumn('assigned_safety_officer_id');
  });
}
