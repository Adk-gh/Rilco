const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const { data, error } = await supabaseAdmin
  .from('users')
  .insert([
    {
      email: 'ly.jxnny@gmail.com',
      created_at: new Date().toISOString()
    }
  ])
  .select();

if (error) {
  console.error('Error:', error);
  process.exit(1);
} else {
  console.log('Success:', data);
}