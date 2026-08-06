import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.SUPABASE_ANON_KEY || 'placeholder_anon_key';

export const supabase = createClient(supabaseUrl, supabaseKey);

const connectSupabase = async () => {
  try {
    if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
      console.log(`Supabase client initialized: ${supabaseUrl}`);
    } else {
      console.log('Supabase config loaded (set SUPABASE_URL and SUPABASE_ANON_KEY for live Supabase Auth/DB connection).');
    }
  } catch (error) {
    console.warn(`Supabase notice: ${error.message}`);
  }
};

export default connectSupabase;
