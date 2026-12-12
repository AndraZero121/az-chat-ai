"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { CheckIcon, CopyIcon, CpuIcon, UserIcon } from "lucide-react";
import { toast } from "sonner";
import { getDictionary } from "@/lib/i18n";
import { useLocaleStore } from "@/stores/useLocaleStore";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
} from "@/components/ui/message";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MarkdownContent } from "@/components/chat/MarkdownContent";

function formatTimestamp(isoString, locale) {
  if (!isoString) return "";
  try {
    const intlLocale =
      locale === "ja" ? "ja-JP" : locale === "en" ? "en-US" : "id-ID";
    return new Intl.DateTimeFormat(intlLocale, {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoString));
  } catch {
    return "";
  }
}

export function MessageRow({ message }) {
  const [copied, setCopied] = React.useState(false);
  const locale = useLocaleStore((state) => state.locale);
  const t = getDictionary(locale);
  const isUser = message.role === "user";

  const totalTokens =
    typeof message.totalTokens === "number"
      ? message.totalTokens
      : typeof message.usage?.total_tokens === "number"
        ? message.usage.total_tokens
        : null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      toast.success(t.copiedToast);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error(t.copyFailedToast);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      <Message align={isUser ? "end" : "start"}>
        <MessageAvatar>
          <Avatar>
            {!isUser && <AvatarImage src="/nova.jpeg" alt="NovaChat" />}
            <AvatarFallback>
              {isUser ? <UserIcon /> : "NC"}
            </AvatarFallback>
          </Avatar>
        </MessageAvatar>

        <MessageContent>
          <Bubble
            variant={isUser ? "default" : "ghost"}
            align={isUser ? "end" : "start"}
          >
            <BubbleContent>
              {isUser ? (
                <p className="whitespace-pre-wrap break-words leading-relaxed">
                  {message.content}
                </p>
              ) : (
                <MarkdownContent content={message.content} />
              )}
            </BubbleContent>
          </Bubble>

          <MessageFooter
            className={isUser ? "gap-2" : "w-full justify-between gap-2"}
          >
            <div className="flex items-center gap-1.5">
              <span>{formatTimestamp(message.createdAt, locale)}</span>
              {!isUser && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={handleCopy}
                      aria-label={t.copyAnswer}
                    >
                      {copied ? <CheckIcon /> : <CopyIcon />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{t.copyAnswer}</TooltipContent>
                </Tooltip>
              )}
            </div>

            {!isUser && totalTokens !== null && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                    <CpuIcon className="size-3" aria-hidden="true" />
                    <span>{totalTokens.toLocaleString()} tokens</span>
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  {message.usage
                    ? `Prompt: ${message.usage.prompt_tokens ?? 0} · Output: ${message.usage.completion_tokens ?? 0} · Total: ${totalTokens}`
                    : `Total: ${totalTokens} tokens`}
                </TooltipContent>
              </Tooltip>
            )}
          </MessageFooter>
        </MessageContent>
      </Message>
    </motion.div>
  );
}
