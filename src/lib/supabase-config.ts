// Public values: the anon key only allows what the Row Level Security policies allow.
// Set them in .env.local and as repository Variables (see docs/accounts.md).
// Kept apart from supabase.ts so a page can check them without loading the Supabase library.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const accountsEnabled = Boolean(supabaseUrl && supabaseAnonKey);
