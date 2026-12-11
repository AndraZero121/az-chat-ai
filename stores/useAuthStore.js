"use client";

import { create } from "zustand";
import { toast } from "sonner";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

let authUnsubscribe = null;

export const useAuthStore = create((set, get) => ({
  user: null,
  accessToken: null,
  isConfigured: isSupabaseConfigured,
  isAuthReady: !isSupabaseConfigured,
  isSubmitting: false,
  authDialogOpen: false,
  authReason: "manual",

  openAuthDialog: (reason = "manual") => {
    set({ authDialogOpen: true, authReason: reason });
  },

  closeAuthDialog: () => {
    set({ authDialogOpen: false, authReason: "manual" });
  },

  setAuthDialogOpen: (open) => {
    set({
      authDialogOpen: open,
      ...(open ? {} : { authReason: "manual" }),
    });
  },

  initAuth: async () => {
    if (!isSupabaseConfigured) {
      set({ isAuthReady: true, user: null, accessToken: null });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      set({ isAuthReady: true, user: null, accessToken: null });
      return;
    }

    if (!authUnsubscribe) {
      const { data: listener } = supabase.auth.onAuthStateChange(
        (_event, session) => {
          set({
            user: session?.user ?? null,
            accessToken: session?.access_token ?? null,
            isAuthReady: true,
          });
        }
      );
      authUnsubscribe = () => listener.subscription.unsubscribe();
    }

    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        console.error("Supabase getSession warning:", error.message);
      }
      set({
        user: data?.session?.user ?? null,
        accessToken: data?.session?.access_token ?? null,
        isAuthReady: true,
      });
    } catch {
      set({ isAuthReady: true });
    }
  },

  signInWithPassword: async (email, password) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { ok: false, error: "Supabase Auth belum dikonfigurasi." };
    }

    set({ isSubmitting: true });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        set({ isSubmitting: false });
        return { ok: false, error: error.message };
      }

      set({
        user: data.user ?? null,
        accessToken: data.session?.access_token ?? null,
        isSubmitting: false,
        authDialogOpen: false,
        authReason: "manual",
      });
      toast.success("Selamat datang kembali di NovaChat!");
      return { ok: true };
    } catch (error) {
      set({ isSubmitting: false });
      return {
        ok: false,
        error:
          error instanceof Error ? error.message : "Gagal masuk ke akun.",
      };
    }
  },

  signUp: async (email, password) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { ok: false, error: "Supabase Auth belum dikonfigurasi." };
    }

    set({ isSubmitting: true });
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (error) {
        set({ isSubmitting: false });
        return { ok: false, error: error.message };
      }

      const hasSession = Boolean(data.session);
      set({
        user: data.user ?? null,
        accessToken: data.session?.access_token ?? null,
        isSubmitting: false,
        authDialogOpen: false,
        authReason: "manual",
      });

      if (hasSession) {
        toast.success("Akun berhasil dibuat! Sekarang semua riwayat Anda tersimpan.");
      } else {
        toast.success(
          "Pendaftaran berhasil! Cek email Anda untuk verifikasi sebelum masuk."
        );
      }

      return { ok: true, needsConfirmation: !hasSession };
    } catch (error) {
      set({ isSubmitting: false });
      return {
        ok: false,
        error:
          error instanceof Error ? error.message : "Gagal membuat akun.",
      };
    }
  },

  signOut: async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    if (get().isSubmitting) return;
    set({ isSubmitting: true });
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        toast.error(error.message);
      } else {
        set({ user: null, accessToken: null });
        toast.success("Anda telah keluar dari akun.");
      }
    } finally {
      set({ isSubmitting: false });
    }
  },
}));
