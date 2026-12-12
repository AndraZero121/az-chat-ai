"use client";

import { create } from "zustand";
import { toast } from "sonner";
import { getDictionary } from "@/lib/i18n";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { useLocaleStore } from "@/stores/useLocaleStore";

let authUnsubscribe = null;
let initPromise = null;

function getT() {
  return getDictionary(useLocaleStore.getState().locale);
}

function getEmailRedirectUrl() {
  if (typeof window === "undefined") return undefined;
  return `${window.location.origin}/auth`;
}

function isUnconfirmedError(error) {
  const code = error?.code || "";
  const msg = (error?.message || "").toLowerCase();
  return code === "email_not_confirmed" || msg.includes("email not confirmed");
}

function mapAuthError(error, fallback, t) {
  const code = error?.code || "";
  const rawMessage = error?.message || "";
  const lower = rawMessage.toLowerCase();

  if (
    code === "invalid_credentials" ||
    lower.includes("invalid login credentials")
  ) {
    return t.authInvalidCredentials;
  }

  if (isUnconfirmedError(error)) {
    return t.authEmailNotConfirmed;
  }

  if (
    code === "user_already_exists" ||
    lower.includes("already registered") ||
    lower.includes("already exists")
  ) {
    return t.authEmailExists;
  }

  if (
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    error?.status === 429 ||
    lower.includes("rate limit")
  ) {
    return t.authRateLimited;
  }

  if (
    code === "weak_password" ||
    lower.includes("password should be at least")
  ) {
    return t.authPasswordMin;
  }

  return rawMessage || fallback;
}

function cleanAuthCallbackUrl() {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  let changed = false;

  for (const param of ["code", "token_hash", "type"]) {
    if (url.searchParams.has(param)) {
      url.searchParams.delete(param);
      changed = true;
    }
  }

  if (
    url.hash.includes("access_token=") ||
    url.hash.includes("refresh_token=")
  ) {
    url.hash = "";
    changed = true;
  }

  if (changed) {
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState(null, "", nextUrl);
  }
}

export const useAuthStore = create((set, get) => ({
  user: null,
  accessToken: null,
  isConfigured: isSupabaseConfigured,
  isAuthReady: !isSupabaseConfigured,
  isSubmitting: false,

  initAuth: async () => {
    if (!isSupabaseConfigured) {
      set({ isAuthReady: true, user: null, accessToken: null });
      return;
    }

    if (initPromise) {
      return initPromise;
    }

    initPromise = (async () => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        set({ isAuthReady: true, user: null, accessToken: null });
        return;
      }

      if (!authUnsubscribe) {
        const { data: listener } = supabase.auth.onAuthStateChange(
          (event, session) => {
            if (event === "SIGNED_OUT" || !session) {
              set({
                user: null,
                accessToken: null,
                isAuthReady: true,
              });
              return;
            }

            set({
              user: session.user ?? null,
              accessToken: session.access_token ?? null,
              isAuthReady: true,
            });
          }
        );
        authUnsubscribe = () => listener.subscription.unsubscribe();
      }

      try {
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          const code = params.get("code");
          if (code) {
            const { error: exchangeError } =
              await supabase.auth.exchangeCodeForSession(code);
            if (exchangeError) {
              console.error(
                "Supabase code exchange warning:",
                exchangeError.message
              );
            }
            cleanAuthCallbackUrl();
          }
        }

        const { data, error } = await supabase.auth.getSession();
        if (error) {
          console.error("Supabase getSession warning:", error.message);
          await supabase.auth.signOut({ scope: "local" }).catch(() => {});
          set({ user: null, accessToken: null, isAuthReady: true });
          return;
        }

        const session = data?.session ?? null;
        if (!session) {
          set({ user: null, accessToken: null, isAuthReady: true });
          return;
        }

        const { data: userCheck, error: userError } =
          await supabase.auth.getUser();
        if (userError) {
          if (
            userError.status === 401 ||
            userError.status === 403 ||
            userError.code === "user_not_found"
          ) {
            await supabase.auth.signOut({ scope: "local" }).catch(() => {});
            set({ user: null, accessToken: null, isAuthReady: true });
            return;
          }
        }

        set({
          user: userCheck?.user ?? session.user ?? null,
          accessToken: session.access_token ?? null,
          isAuthReady: true,
        });
        cleanAuthCallbackUrl();
      } catch {
        set({ isAuthReady: true });
      }
    })();

    try {
      await initPromise;
    } finally {
      initPromise = null;
    }
  },

  refreshSession: async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      set({ user: null, accessToken: null });
      return null;
    }

    try {
      const { data, error } = await supabase.auth.refreshSession();
      if (error || !data?.session?.access_token) {
        await supabase.auth.signOut({ scope: "local" }).catch(() => {});
        set({ user: null, accessToken: null });
        return null;
      }

      set({
        user: data.session.user ?? null,
        accessToken: data.session.access_token,
      });
      return data.session.access_token;
    } catch {
      return null;
    }
  },

  getValidAccessToken: async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return null;

    try {
      const { data, error } = await supabase.auth.getSession();
      if (!error && data?.session?.access_token) {
        if (data.session.access_token !== get().accessToken) {
          set({
            user: data.session.user ?? get().user,
            accessToken: data.session.access_token,
          });
        }
        return data.session.access_token;
      }
    } catch {
      // Fall through to refresh attempt
    }

    return get().refreshSession();
  },

  clearStaleSession: async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut({ scope: "local" }).catch(() => {});
    }
    set({ user: null, accessToken: null });
  },

  signInWithPassword: async (email, password) => {
    const t = getT();
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { ok: false, error: t.authNotConfigured };
    }

    set({ isSubmitting: true });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        set({ isSubmitting: false });
        return {
          ok: false,
          error: mapAuthError(error, t.authSignInFailed, t),
          unconfirmed: isUnconfirmedError(error),
        };
      }

      if (!data?.session?.access_token || !data?.session?.user) {
        set({ isSubmitting: false });
        return { ok: false, error: t.authSignInFailed };
      }

      set({
        user: data.session.user,
        accessToken: data.session.access_token,
        isSubmitting: false,
      });
      toast.success(t.authWelcomeBack);
      return { ok: true };
    } catch (error) {
      set({ isSubmitting: false });
      return {
        ok: false,
        error: mapAuthError(error, t.authSignInFailed, t),
      };
    }
  },

  signUp: async (email, password, fullName = "") => {
    const t = getT();
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { ok: false, error: t.authNotConfigured };
    }

    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();

    set({ isSubmitting: true });
    try {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo: getEmailRedirectUrl(),
          ...(trimmedName ? { data: { full_name: trimmedName } } : {}),
        },
      });

      if (error) {
        set({ isSubmitting: false });
        return {
          ok: false,
          error: mapAuthError(error, t.authSignUpFailed, t),
        };
      }

      // When email confirmation is enabled, Supabase hides duplicate-email errors
      // by returning a user object with an empty identities array and no session.
      if (
        data?.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        set({ isSubmitting: false });
        return {
          ok: false,
          error: t.authEmailExists,
        };
      }

      const session = data?.session ?? null;
      const hasSession = Boolean(session?.access_token && session?.user);

      set({
        user: hasSession ? session.user : null,
        accessToken: hasSession ? session.access_token : null,
        isSubmitting: false,
      });

      if (hasSession) {
        toast.success(t.authSignUpSuccess);
      } else {
        toast.success(t.authSignUpConfirmEmail);
      }

      return { ok: true, needsConfirmation: !hasSession, email: trimmedEmail };
    } catch (error) {
      set({ isSubmitting: false });
      return {
        ok: false,
        error: mapAuthError(error, t.authSignUpFailed, t),
      };
    }
  },

  resendConfirmation: async (email) => {
    const t = getT();
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { ok: false, error: t.authNotConfigured };
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      return { ok: false, error: t.authInvalidEmail };
    }

    set({ isSubmitting: true });
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: trimmedEmail,
        options: {
          emailRedirectTo: getEmailRedirectUrl(),
        },
      });

      set({ isSubmitting: false });
      if (error) {
        const message = mapAuthError(error, t.authResendFailed, t);
        toast.error(message);
        return { ok: false, error: message };
      }

      toast.success(t.authResendSuccess);
      return { ok: true };
    } catch (error) {
      set({ isSubmitting: false });
      const message = mapAuthError(error, t.authResendFailed, t);
      toast.error(message);
      return { ok: false, error: message };
    }
  },

  updateProfile: async ({ fullName, bio, preferredModel }) => {
    const t = getT();
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { ok: false, error: t.authNotConfigured };
    }

    set({ isSubmitting: true });
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: {
          full_name: fullName.trim(),
          bio: bio.trim(),
          preferred_model: preferredModel,
        },
      });

      if (error) {
        set({ isSubmitting: false });
        return {
          ok: false,
          error: mapAuthError(error, t.profileUpdateFailed, t),
        };
      }

      set({
        user: data.user ?? get().user,
        isSubmitting: false,
      });
      toast.success(t.profileUpdated);
      return { ok: true };
    } catch (error) {
      set({ isSubmitting: false });
      return {
        ok: false,
        error: mapAuthError(error, t.profileUpdateFailed, t),
      };
    }
  },

  updatePassword: async (newPassword) => {
    const t = getT();
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { ok: false, error: t.authNotConfigured };
    }

    set({ isSubmitting: true });
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        set({ isSubmitting: false });
        return {
          ok: false,
          error: mapAuthError(error, t.passwordUpdateFailed, t),
        };
      }

      set({ isSubmitting: false });
      toast.success(t.passwordUpdated);
      return { ok: true };
    } catch (error) {
      set({ isSubmitting: false });
      return {
        ok: false,
        error: mapAuthError(error, t.passwordUpdateFailed, t),
      };
    }
  },

  signOut: async () => {
    const t = getT();
    const supabase = getSupabaseClient();
    if (!supabase) {
      set({ user: null, accessToken: null });
      return;
    }

    if (get().isSubmitting) return;
    set({ isSubmitting: true });
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        await supabase.auth.signOut({ scope: "local" }).catch(() => {});
      }
      set({ user: null, accessToken: null });
      toast.success(t.signedOut);
    } catch {
      await supabase.auth.signOut({ scope: "local" }).catch(() => {});
      set({ user: null, accessToken: null });
      toast.success(t.signedOut);
    } finally {
      set({ isSubmitting: false });
    }
  },
}));
