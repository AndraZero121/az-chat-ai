"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { BotIcon, CheckIcon, CopyIcon, UserIcon } from "lucide-react";
import { toast } from "sonner";
import { AVAILABLE_MODELS } from "@/lib/models";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageHeader,
} from "@/components/ui/message";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MarkdownContent } from "@/components/chat/MarkdownContent";

function formatTimestamp(isoString) {
  if (!isoString) return "";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoString));
  } catch {
    return "";
  }
}

export function MessageRow({ message }) {
  const [copied, setCopied] = React.useState(false);
  const isUser = message.role === "user";

  const modelLabel = React.useMemo(() => {
    if (!message.model) return null;
    const found = AVAILABLE_MODELS.find((m) => m.id === message.model);
    return found ? found.label : message.model;
  }, [message.model]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      toast.success("Pesan disalin ke clipboard.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Gagal menyalin pesan.");
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      <Message align={isUser ? "end" : "start"}>
        <MessageAvatar>
          <Avatar>
            <AvatarFallback>
              {isUser ? <UserIcon /> : <BotIcon />}
            </AvatarFallback>
          </Avatar>
        </MessageAvatar>

        <MessageContent>
          <MessageHeader className="gap-2">
            <span>{isUser ? "Anda" : "NovaChat"}</span>
            {!isUser && modelLabel && (
              <Badge variant="secondary">{modelLabel}</Badge>
            )}
          </MessageHeader>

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

          <MessageFooter className="gap-2">
            <span>{formatTimestamp(message.createdAt)}</span>
            {!isUser && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={handleCopy}
                    aria-label="Salin jawaban"
                  >
                    {copied ? <CheckIcon /> : <CopyIcon />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Salin jawaban</TooltipContent>
              </Tooltip>
            )}
          </MessageFooter>
        </MessageContent>
      </Message>
    </motion.div>
  );
}
