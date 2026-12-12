"use client";

import { useEffect, useSyncExternalStore } from "react";
import { MotionConfig } from "framer-motion";
import { ReactLenis } from "lenis/react";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuthStore } from "@/stores/useAuthStore";
import { useLocaleStore } from "@/stores/useLocaleStore";
import "lenis/dist/lenis.css";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(callback) {
  const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  mediaQuery.addEventListener("change", callback);
  return () => mediaQuery.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

export function AppProviders({ children }) {
  const initLocale = useLocaleStore((state) => state.initLocale);
  const initAuth = useAuthStore((state) => state.initAuth);

  useEffect(() => {
    initLocale();
    initAuth();
  }, [initLocale, initAuth]);

  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const content = (
    <MotionConfig reducedMotion="user">
      <TooltipProvider>
        {children}
        <Toaster richColors position="top-right" closeButton />
      </TooltipProvider>
    </MotionConfig>
  );

  if (prefersReducedMotion) {
    return content;
  }

  return (
    <ReactLenis
      root
      options={{
        lerp: 0.1,
        duration: 1.1,
        smoothWheel: true,
      }}
    >
      {content}
    </ReactLenis>
  );
}
