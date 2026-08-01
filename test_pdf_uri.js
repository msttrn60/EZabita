const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://zizyaiuqkvkypurqmqrw.supabase.co';
const supabaseAnonKey = 'sb_publishable_dGU4B9fENgn9lzQNvT30Tw_VX-Qt4go';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function test() {
  const { data, error } = await supabase.from('tutanaklar').select('pdf_uri').not('pdf_uri', 'is', null).limit(5);
  console.log("Data:", JSON.stringify(data, null, 2));
}
test();
