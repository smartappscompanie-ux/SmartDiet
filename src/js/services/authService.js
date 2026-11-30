import { sb } from "./supabase.js";

export async function getSession() {
  const { data: { session } } = await sb.auth.getSession();
  return session;
}

// Devolve { error } — volta a esta mesma página depois do login.
export function signInWithGoogle() {
  return sb.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: location.origin + location.pathname }
  });
}

export function signOut() {
  return sb.auth.signOut();
}

export function onAuthChange(callback) {
  sb.auth.onAuthStateChange(callback);
}
