"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowUpRightIcon,
  CalendarCheck2Icon,
  CoffeeIcon,
  LightbulbIcon,
  PenLineIcon,
} from "lucide-react";

const STARTER_ICONS = [
  PenLineIcon,
  CoffeeIcon,
  LightbulbIcon,
  CalendarCheck2Icon,
];

export function WelcomeScreen({ title, description, starters, onSelectPrompt }) {
  return (
    <div className="relative mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-8 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-1/2 h-64 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,oklch(0.55_0.2_260/0.12),transparent_70%)] blur-2xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex w-full flex-col items-center gap-8"
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="relative">
            <motion.div
              aria-hidden="true"
              animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.15, 0.35] }}
              transition={{
                duration: 3.6,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute -inset-2 rounded-3xl bg-primary/25 blur-md"
            />
            <motion.div
              animate={{ y: [0, -3, 0] }}
              transition={{
                duration: 3.6,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="relative"
            >
              <Image
                src="/nova.jpeg"
                alt="NovaChat"
                width={56}
                height={56}
                className="size-14 rounded-2xl object-cover shadow-sm ring-1 ring-border"
              />
            </motion.div>
          </div>

          <div className="flex max-w-lg flex-col gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          </div>
        </div>

        <div className="grid w-full gap-3 sm:grid-cols-2">
          {starters.map((item, idx) => {
            const PromptIcon = STARTER_ICONS[idx % STARTER_ICONS.length];
            return (
              <motion.button
                key={item.title}
                type="button"
                onClick={() => onSelectPrompt(item.prompt)}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: 0.08 + idx * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.985 }}
                className="group relative flex flex-col gap-3 rounded-2xl border bg-card/75 p-4 text-left shadow-xs backdrop-blur-xs transition-colors hover:border-primary/40 hover:bg-card hover:shadow-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <PromptIcon className="size-4" aria-hidden="true" />
                  </span>
                  <ArrowUpRightIcon
                    className="size-4 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-sm font-semibold tracking-tight text-foreground">
                    {item.title}
                  </span>
                  <span className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {item.prompt}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
