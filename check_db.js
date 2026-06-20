const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Read the supabase config file to extract url and key
const configPath = path.join('D:', 'E-Zabıta', 'EZabita', 'src', 'config', 'supabase.js');
const configContent = fs.readFileSync(configPath, 'utf8');

const urlMatch = configContent.match(/const SUPABASE_URL = '([^']+)'/);
const keyMatch = configContent.match(/const SUPABASE_ANON_KEY = '([^']+)'/);

if (urlMatch && keyMatch) {
  const supabase = createClient(urlMatch[1], keyMatch[1]);
  
  async function check() {
    const { data, error } = await supabase.from('users').select('profile_picture').limit(1);
    if (error) {
      console.log('Error:', error.message);
    } else {
      console.log('Success, profile_picture exists!');
    }
  }
  check();
} else {
  console.log('Could not find supabase url/key in config.');
}
