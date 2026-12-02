import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && anonKey);
if (!supabaseConfigured) {
  console.warn("Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY — copy .env.example to .env.local and fill them in.");
}

// Falls back to a placeholder so the client can construct even when env vars
// are missing; callers check supabaseConfigured to show a real error instead
// of letting every query fail silently against a fake host.
export const supabase = createClient(url || "https://placeholder.supabase.co", anonKey || "placeholder");
