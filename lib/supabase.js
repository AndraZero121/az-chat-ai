import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

let browserClient = null;
let serverVerifierClient = null;

/**
 * Returns a browser-persisted Supabase client on the client side, or a
 * stateless non-persisting verifier client on the server.
 */
export function getSupabaseClient() {
  if (!isSupabaseConfigured) {
    return null;
  }

  if (typeof window === "undefined") {
    if (!serverVerifierClient) {
      serverVerifierClient = createClient(supabaseUrl, supabaseKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });
    }
    return serverVerifierClient;
  }

  if (!browserClient) {
    browserClient = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  return browserClient;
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
      detectSessionInUrl: false,
    },
  });

  return { user: data.user, supabase: scopedClient };
}

export const supabase = typeof window === "undefined" ? null : getSupabaseClient();
