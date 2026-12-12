/**
 * Is someone signed in on this browser? Supabase keeps the session in localStorage as
 * sb-<project>-auth-token; reading the key directly keeps the Supabase library off public pages.
 * For use with useSyncExternalStore. The session may still have expired: check before relying on it.
 */
export const hasStoredSession = () =>
  Object.keys(localStorage).some((k) => k.startsWith("sb-") && k.endsWith("-auth-token"));

export const subscribeToSession = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
