const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'http://100.91.109.20:54321';
const supabaseAnonKey = 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function check() {
  const { data, error } = await supabase.from('users').select('profile_picture').limit(1);
  if (error) {
    console.log('Error:', error.message);
  } else {
    console.log('Success, profile_picture exists!');
  }
}
check();
