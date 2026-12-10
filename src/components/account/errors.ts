import type { AuthError } from "@supabase/supabase-js";

export type AuthErrorKey =
  | "invalidCredentials"
  | "notConfirmed"
  | "alreadyRegistered"
  | "weakPassword"
  | "rateLimited"
  | "samePassword"
  | "notUniversityEmail"
  | "generic";

/** Maps a Supabase auth error to a key in the Account.errors messages. */
export function authErrorKey(error: AuthError | Error | null | undefined): AuthErrorKey {
  if (!error) return "generic";
  const code = "code" in error ? error.code : undefined;
  const msg = error.message.toLowerCase();
  if (code === "invalid_credentials" || msg.includes("invalid login")) return "invalidCredentials";
  if (code === "email_not_confirmed" || msg.includes("not confirmed")) return "notConfirmed";
  if (code === "user_already_exists" || msg.includes("already registered"))
    return "alreadyRegistered";
  if (code === "weak_password" || msg.includes("password should")) return "weakPassword";
  if (code?.startsWith("over_") || msg.includes("rate limit")) return "rateLimited";
  if (code === "same_password") return "samePassword";
  // the database trigger rejects non-university emails; Supabase reports it as a save error
  if (msg.includes("database error saving new user") || msg.includes("horus.edu.eg"))
    return "notUniversityEmail";
  return "generic";
}
