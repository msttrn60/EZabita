const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseFile = fs.readFileSync(path.join(__dirname, 'src/config/supabase.js'), 'utf8');
const urlMatch = supabaseFile.match(/const supabaseUrl = '([^']+)'/);
const keyMatch = supabaseFile.match(/const supabaseAnonKey = '([^']+)'/);

if (urlMatch && keyMatch) {
  const supabase = createClient(urlMatch[1], keyMatch[1]);
  
  async function test() {
    console.log("Testing .or syntax...");
    const { data, error } = await supabase
      .from('tutanaklar')
      .select('id, turu, status:detaylar->>status')
      .eq('turu', 'İhtarname')
      .or('detaylar->>status.neq.Tamamlandı,detaylar->>status.is.null');
      
    if (error) {
      console.error("Error:", error);
    } else {
      console.log("Data count:", data.length);
    }
  }
  
  test();
}
