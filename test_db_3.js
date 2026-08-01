const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

// app.json'dan veya env'den url ve key'i bulalim
const code = fs.readFileSync('./src/config/supabase.js', 'utf8');
const urlMatch = code.match(/supabaseUrl\s*=\s*['"]([^'"]+)['"]/);
const keyMatch = code.match(/supabaseAnonKey\s*=\s*['"]([^'"]+)['"]/);

if (urlMatch && keyMatch) {
  const supabase = createClient(urlMatch[1], keyMatch[1]);
  supabase.from('personel_izinleri').select('*').limit(1).then(({data, error}) => {
    if (error) console.error(error);
    else console.log("Columns:", data && data.length > 0 ? Object.keys(data[0]) : "No data");
    process.exit();
  });
} else {
  console.log("Supabase config not found");
  process.exit();
}
