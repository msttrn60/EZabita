const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

// Read config
const code = fs.readFileSync('./src/config/supabase.js', 'utf8');
const urlMatch = code.match(/supabaseUrl = '([^']+)'/);
const keyMatch = code.match(/supabaseAnonKey = '([^']+)'/);

const supabase = createClient(urlMatch[1], keyMatch[1]);

async function test() {
  const { data, error } = await supabase.from('tutanaklar').select('detaylar');
  console.log("All records:", data?.length, error);

  // Take one TC to test
  if (data && data.length > 0) {
    const sample = data.find(d => d.detaylar.tcKimlikNo || d.detaylar.sucluTCKN);
    if (sample) {
      const tc = sample.detaylar.tcKimlikNo || sample.detaylar.sucluTCKN;
      console.log("Testing with TC:", tc);
      const { data: qData, error: qErr } = await supabase
        .from('tutanaklar')
        .select('detaylar')
        .or(`detaylar->>tcKimlikNo.eq.${tc},detaylar->>sucluTCKN.eq.${tc},detaylar->>muhatapTc.eq.${tc}`);
      console.log("Query result:", qData, qErr);
    }
  }
}

test();
