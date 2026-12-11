import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

let cachedClient = null;

export function getSupabaseClient() {
  if (!isSupabaseConfigured) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseKey);
  }

  return cachedClient;
}

export function extractBearerToken(request) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

export async function getAuthenticatedSupabase(request) {
  if (!isSupabaseConfigured) {
    return { user: null, supabase: null };
  }

  const token = extractBearerToken(request);
  if (!token) {
    return { user: null, supabase: null };
  }

  const baseClient = getSupabaseClient();
  if (!baseClient) {
    return { user: null, supabase: null };
  }

  const { data, error } = await baseClient.auth.getUser(token);
  if (error || !data?.user) {
    return { user: null, supabase: null };
  }

  const scopedClient = createClient(supabaseUrl, supabaseKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return { user: data.user, supabase: scopedClient };
}

export const supabase = getSupabaseClient();
