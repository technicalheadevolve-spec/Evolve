"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Public values: the anon key only allows what the Row Level Security policies allow.
// Set them in .env.local and as repository Variables (see docs/accounts.md).
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;

/** The browser Supabase client, or null when accounts are not configured yet. */
export function getSupabase(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  client ??= createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}

export const accountsEnabled = Boolean(url && anonKey);
