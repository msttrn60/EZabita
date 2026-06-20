import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'http://100.91.109.20:54321';
const supabaseAnonKey = 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);