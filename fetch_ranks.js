const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://zizyaiuqkvkypurqmqrw.supabase.co';
const supabaseAnonKey = 'sb_publishable_dGU4B9fENgn9lzQNvT30Tw_VX-Qt4go';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function run() {
  const { data, error } = await supabase.from('users').select('username, firstName, lastName, rank');
  if (error) {
    console.error(error);
  } else {
    console.log(JSON.stringify(data, null, 2));
  }
}
run();
