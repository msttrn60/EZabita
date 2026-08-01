const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://zizyaiuqkvkypurqmqrw.supabase.co';
const supabaseAnonKey = 'sb_publishable_dGU4B9fENgn9lzQNvT30Tw_VX-Qt4go';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function test() {
  const { data, error } = await supabase.from('users').select('*').limit(3);
  if (error) console.log("Error:", error);
  console.log("Data:", JSON.stringify(data, null, 2));
}
test();
