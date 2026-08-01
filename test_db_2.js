const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'http://192.168.1.145:54321';
const supabaseAnonKey = 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function run() {
  const sampleTc = '86812589651'; 
  
  const { data, error } = await supabase
      .from('tutanaklar')
      .select('detaylar')
      .or(`detaylar->>tcKimlikNo.eq.${sampleTc},detaylar->>tcKimlik.eq.${sampleTc},detaylar->>sucluTCKN.eq.${sampleTc},detaylar->>muhatapTc.eq.${sampleTc},detaylar->>isyeriSahibiTc.eq.${sampleTc},detaylar->>sahibiTcKimlik.eq.${sampleTc},detaylar->>muhurlenenTCKN.eq.${sampleTc},detaylar->>tebellugTc.eq.${sampleTc},detaylar->>tebellugEdenTc.eq.${sampleTc}`)
      .order('eklenme_tarihi', { ascending: false })
      .limit(1);
      
  if (error) console.error("Error:", error);
  else console.log("Success! Data:", data);
}
run();
