import { createClient } from '@supabase/supabase-js'

// Both values are meant to be public: the database's row rules are what protect the data.
const url = import.meta.env.NEXT_PUBLIC_SUPABASE_URL ?? import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY

/** Null until a database is set up; the planner then stays on this device only. */
export const cloud = url && key ? createClient(url, key) : null
