/**
 * One-off diagnostic: list this week's punches with label, work_date,
 * punched_at and whether photo_url is set. Reads .env itself; prints
 * only non-sensitive rows.
 */
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
if (!url || !key) {
  console.error('Missing SUPABASE_URL or key in backend/.env');
  process.exit(1);
}

const supabase = createClient(url, key);

const weekStart = process.argv[2]; // YYYY-MM-DD Monday
if (!weekStart) {
  console.error('Usage: node scripts/check-break-photos.mjs <weekStart YYYY-MM-DD>');
  process.exit(1);
}
const d = new Date(`${weekStart}T00:00:00`);
d.setDate(d.getDate() + 6);
const weekEnd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const { data, error } = await supabase
  .from('dtr_punches')
  .select('label, work_date, punched_at, photo_url, within_site, employee_name')
  .gte('work_date', weekStart)
  .lte('work_date', weekEnd)
  .order('punched_at', { ascending: true });

if (error) {
  console.error('Query error:', error.message);
  process.exit(1);
}

if (!data || data.length === 0) {
  console.log(`No punches found for ${weekStart} .. ${weekEnd}`);
  process.exit(0);
}

console.log(`Punches ${weekStart} .. ${weekEnd}: ${data.length}`);
for (const p of data) {
  console.log(
    `${p.work_date} | ${String(p.employee_name ?? '?').padEnd(20)} | ${p.label.padEnd(10)} | ${p.punched_at} | photo: ${p.photo_url ? 'YES' : 'NO —'} | within_site: ${p.within_site}`,
  );
}

const labels = {};
for (const p of data) labels[p.label] = (labels[p.label] ?? 0) + 1;
console.log('\nLabel counts:', JSON.stringify(labels, null, 2));
const noPhoto = data.filter((p) => !p.photo_url && p.label !== 'TRIP START');
console.log(`Punches missing photo (excluding TRIP START): ${noPhoto.length}`);
for (const p of noPhoto) {
  console.log(`  - ${p.work_date} ${p.label} ${p.punched_at} (${p.employee_name ?? '?'})`);
}
