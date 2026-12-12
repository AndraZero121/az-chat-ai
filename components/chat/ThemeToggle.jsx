"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MoonIcon, SunIcon } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { useLocaleStore } from "@/stores/useLocaleStore";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const STORAGE_KEY = "novachat-theme";
const THEME_EVENT = "novachat-theme-change";

function resolveIsDark(theme) {
  if (typeof window === "undefined") return false;
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  return theme === "dark" || (theme === "system" && prefersDark);
}

function applyTheme(theme) {
  const isDark = resolveIsDark(theme);
  document.documentElement.classList.toggle("dark", isDark);
}

function subscribeTheme(callback) {
  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const handleSystemChange = () => {
    applyTheme(getThemeSnapshot());
    callback();
  };

  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener("storage", callback);
  mediaQuery.addEventListener("change", handleSystemChange);

  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener("storage", callback);
    mediaQuery.removeEventListener("change", handleSystemChange);
  };
}

function getThemeSnapshot() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return "system";
}

function getThemeServerSnapshot() {
  return "system";
}

const emptySubscribe = () => () => {};

export function ThemeToggle() {
  const locale = useLocaleStore((state) => state.locale);
  const t = getDictionary(locale);

  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const theme = React.useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );

  const isDark = isClient ? resolveIsDark(theme) : false;

  function handleToggle() {
    const nextTheme = isDark ? "light" : "dark";
    try {
      localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage errors
    }
    applyTheme(nextTheme);
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={handleToggle}
          aria-label={t.toggleTheme}
          aria-pressed={isDark}
        >
          <AnimatePresence mode="wait" initial={false}>
            {isDark ? (
              <motion.span
                key="sun"
                initial={{ rotate: -45, scale: 0.7, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                exit={{ rotate: 45, scale: 0.7, opacity: 0 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="inline-flex items-center justify-center"
              >
                <SunIcon />
              </motion.span>
            ) : (
              <motion.span
                key="moon"
                initial={{ rotate: 45, scale: 0.7, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                exit={{ rotate: -45, scale: 0.7, opacity: 0 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="inline-flex items-center justify-center"
              >
                <MoonIcon />
              </motion.span>
            )}
          </AnimatePresence>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{t.toggleTheme}</TooltipContent>
    </Tooltip>
  );
}
