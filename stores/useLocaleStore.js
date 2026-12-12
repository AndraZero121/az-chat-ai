"use client";

import { create } from "zustand";
import { SUPPORTED_LOCALES } from "@/lib/i18n";

const LOCALE_STORAGE_KEY = "novachat-locale";
const LOCALE_AUTO_KEY = "novachat-locale-auto";

export const useLocaleStore = create((set) => ({
  locale: "id",
  hasInitialized: false,

  initLocale: async () => {
    if (typeof window === "undefined") return;

    try {
      const manual = localStorage.getItem(LOCALE_STORAGE_KEY);
      if (manual && SUPPORTED_LOCALES.includes(manual)) {
        set({ locale: manual, hasInitialized: true });
        return;
      }

      const cachedAuto = sessionStorage.getItem(LOCALE_AUTO_KEY);
      if (cachedAuto && SUPPORTED_LOCALES.includes(cachedAuto)) {
        set({ locale: cachedAuto, hasInitialized: true });
        return;
      }
    } catch {
      // Ignore storage errors
    }

    try {
      const response = await fetch("/api/locale");
      const data = await response.json().catch(() => ({}));
      const detected = data?.locale;
      if (detected && SUPPORTED_LOCALES.includes(detected)) {
        try {
          if (!localStorage.getItem(LOCALE_STORAGE_KEY)) {
            sessionStorage.setItem(LOCALE_AUTO_KEY, detected);
            set({ locale: detected, hasInitialized: true });
            return;
          }
        } catch {
          set({ locale: detected, hasInitialized: true });
          return;
        }
      }
    } catch {
      // Keep default locale if detection fails
    }

    set({ hasInitialized: true });
  },

  setLocale: (nextLocale) => {
    if (!SUPPORTED_LOCALES.includes(nextLocale)) return;
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
      } catch {
        // Ignore storage errors
      }
    }
    set({ locale: nextLocale });
  },
}));
