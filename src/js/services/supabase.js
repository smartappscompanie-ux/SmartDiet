import { SUPABASE_URL, SUPABASE_ANON_KEY } from "../config.js";

if (!window.supabase) {
  throw new Error("A biblioteca do Supabase não carregou (CDN bloqueada ou sem internet).");
}

export const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
