import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Creăm conexiunea pe care o vom refolosi în tot proiectul
export const supabase = createClient(supabaseUrl, supabaseAnonKey)