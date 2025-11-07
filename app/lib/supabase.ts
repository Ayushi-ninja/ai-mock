import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const service = process.env.SUPABASE_SERVICE_ROLE!;

export const supabaseBrowser = () =>
  createClient(supabaseUrl, anon);

export const supabaseService = () =>
  createClient(supabaseUrl, service, {
    auth: { persistSession: false },
    global: { headers: { "X-Client-Info": "ai-mock/1.0" } },
  });
