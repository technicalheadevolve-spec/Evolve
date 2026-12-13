"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { supabaseAnonKey as anonKey, supabaseUrl as url } from "./supabase-config";

export { accountsEnabled } from "./supabase-config";

let client: SupabaseClient | null = null;

/** The browser Supabase client, or null when accounts are not configured yet. */
export function getSupabase(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  client ??= createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}
