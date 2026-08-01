const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseFile = fs.readFileSync(path.join(__dirname, 'src/config/supabase.js'), 'utf8');
const urlMatch = supabaseFile.match(/const supabaseUrl = '([^']+)'/);
const keyMatch = supabaseFile.match(/const supabaseAnonKey = '([^']+)'/);

if (urlMatch && keyMatch) {
  const supabase = createClient(urlMatch[1], keyMatch[1]);
  
  async function test() {
    const { data, error } = await supabase.from('users').select('*').limit(1);
    if (error) {
      console.error(error);
    } else {
      console.log(Object.keys(data[0] || {}));
    }
  }
  
  test();
}
