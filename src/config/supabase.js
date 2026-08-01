import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = 'https://zizyaiuqkvkypurqmqrw.supabase.co';
const supabaseAnonKey = 'sb_publishable_dGU4B9fENgn9lzQNvT30Tw_VX-Qt4go';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});