"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpIcon,
  PencilIcon,
  PlusIcon,
} from "lucide-react";
import { toast } from "sonner";
import { getDictionary } from "@/lib/i18n";
import { useAuthStore } from "@/stores/useAuthStore";
import { MAX_GUEST_MESSAGES, useChatStore } from "@/stores/useChatStore";
import { useLocaleStore } from "@/stores/useLocaleStore";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import {
  Message,
  MessageAvatar,
  MessageContent,
} from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Spinner } from "@/components/ui/spinner";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { AppSidebar } from "@/components/chat/AppSidebar";
import { MessageRow } from "@/components/chat/MessageRow";
import { ModelSelector } from "@/components/chat/ModelSelector";
import { WelcomeScreen } from "@/components/chat/WelcomeScreen";

const EMPTY_MESSAGES = [];

function ThinkingIndicator({ label }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.97 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      <Message align="start">
        <MessageAvatar>
          <motion.div
            animate={{ scale: [1, 1.07, 1] }}
            transition={{
              duration: 1.8,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <Avatar>
              <AvatarImage src="/nova.jpeg" alt="NovaChat" />
              <AvatarFallback>NC</AvatarFallback>
            </Avatar>
          </motion.div>
        </MessageAvatar>

        <MessageContent>
          <div
            className="inline-flex w-fit items-center gap-3 rounded-2xl border bg-card/80 px-4 py-2.5 shadow-xs backdrop-blur-sm"
            aria-live="polite"
          >
            <div className="flex items-center gap-1" aria-hidden="true">
              {[0, 1, 2].map((dotIndex) => (
                <motion.span
                  key={dotIndex}
                  className="size-1.5 rounded-full bg-primary"
                  animate={{
                    y: [0, -4, 0],
                    opacity: [0.4, 1, 0.4],
                  }}
                  transition={{
                    duration: 0.9,
                    repeat: Infinity,
                    delay: dotIndex * 0.16,
                    ease: "easeInOut",
                  }}
                />
              ))}
            </div>
            <span className="shimmer text-xs font-medium text-muted-foreground">
              {label}
            </span>
          </div>
        </MessageContent>
      </Message>
    </motion.div>
  );
}

export function ChatInterface() {
  const router = useRouter();
  const [input, setInput] = React.useState("");
  const [renameDialogOpen, setRenameDialogOpen] = React.useState(false);
  const [renameValue, setRenameValue] = React.useState("");
  const textareaRef = React.useRef(null);

  const locale = useLocaleStore((state) => state.locale);
  const t = getDictionary(locale);

  const isAuthReady = useAuthStore((state) => state.isAuthReady);
  const user = useAuthStore((state) => state.user);
  const userId = user?.id ?? null;

  const activeSessionId = useChatStore((state) => state.activeSessionId);
  const sessions = useChatStore((state) => state.sessions);
  const messagesBySession = useChatStore((state) => state.messagesBySession);
  const guestMessages = useChatStore((state) => state.guestMessages);
  const guestTitle = useChatStore((state) => state.guestTitle);
  const guestMessageCount = useChatStore((state) => state.guestMessageCount);
  const selectedModel = useChatStore((state) => state.selectedModel);
  const isLoading = useChatStore((state) => state.isLoading);
  const isLoadingMessages = useChatStore((state) => state.isLoadingMessages);
  const loadSessions = useChatStore((state) => state.loadSessions);
  const syncGuestCount = useChatStore((state) => state.syncGuestCount);
  const setSelectedModel = useChatStore((state) => state.setSelectedModel);
  const renameSession = useChatStore((state) => state.renameSession);
  const sendMessage = useChatStore((state) => state.sendMessage);

  React.useEffect(() => {
    syncGuestCount();
  }, [syncGuestCount]);

  React.useEffect(() => {
    if (isAuthReady) {
      loadSessions();
    }
  }, [isAuthReady, userId, loadSessions]);

  const messages = user
    ? activeSessionId
      ? messagesBySession[activeSessionId] ?? EMPTY_MESSAGES
      : EMPTY_MESSAGES
    : guestMessages;

  const activeSession = user
    ? sessions.find((s) => s.id === activeSessionId)
    : null;

  const currentChatTitle = user
    ? activeSession?.title || t.appName
    : guestTitle || t.appName;

  const canRenameActive = user
    ? Boolean(activeSession)
    : guestMessages.length > 0;

  async function submitPrompt(rawText) {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    const result = await sendMessage(trimmed);
    if (result?.requiresAuth) {
      toast.info(t.guestLimitToast);
      router.push("/auth?reason=limit");
      return;
    }

    if (result?.ok) {
      setInput("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    submitPrompt(input);
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitPrompt(input);
    }
  }

  function handleTextareaChange(event) {
    setInput(event.target.value);
    const element = event.target;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
  }

  function handleAttachmentClick() {
    toast.info(t.attachmentComingSoon);
  }

  function handleOpenRename() {
    setRenameValue(currentChatTitle);
    setRenameDialogOpen(true);
  }

  async function handleConfirmRename(event) {
    event.preventDefault();
    const ok = await renameSession(
      user ? activeSessionId : null,
      renameValue
    );
    if (ok) {
      setRenameDialogOpen(false);
    }
  }

  const hasMessages = messages.length > 0;
  const remainingGuestChats = Math.max(
    0,
    MAX_GUEST_MESSAGES - guestMessageCount
  );

  return (
    <SidebarProvider>
      <AppSidebar />

      <SidebarInset className="h-dvh overflow-hidden">
        <div className="flex h-12 shrink-0 items-center justify-between gap-2 px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger aria-label="Toggle sidebar" />
            <motion.span
              key={currentChatTitle}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="truncate text-sm font-medium text-muted-foreground"
            >
              {currentChatTitle}
            </motion.span>
            {canRenameActive && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={handleOpenRename}
                    aria-label={t.renameChat}
                  >
                    <PencilIcon />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t.renameChat}</TooltipContent>
              </Tooltip>
            )}
          </div>

          {!user && (
            <Badge variant="outline" className="shrink-0">
              {remainingGuestChats > 0
                ? t.guestRemaining.replace("{count}", String(remainingGuestChats))
                : t.guestLimitReached}
            </Badge>
          )}
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          {isLoadingMessages ? (
            <div className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
              <Spinner />
              <span>{t.loadingChat}</span>
            </div>
          ) : !hasMessages && !isLoading ? (
            <WelcomeScreen
              title={t.welcomeTitle}
              description={t.welcomeDesc}
              starters={t.starters}
              onSelectPrompt={submitPrompt}
            />
          ) : (
            <MessageScrollerProvider autoScroll>
              <MessageScroller className="min-h-0 flex-1">
                <MessageScrollerViewport
                  data-lenis-prevent
                  className="px-4 py-4 sm:px-6"
                >
                  <MessageScrollerContent className="mx-auto w-full max-w-3xl">
                    {messages.map((message) => (
                      <MessageScrollerItem
                        key={message.id}
                        messageId={message.id}
                        scrollAnchor={message.role === "user"}
                      >
                        <MessageRow message={message} />
                      </MessageScrollerItem>
                    ))}

                    <AnimatePresence>
                      {isLoading && (
                        <MessageScrollerItem
                          key="assistant-thinking"
                          messageId="assistant-thinking"
                        >
                          <ThinkingIndicator label={t.thinking} />
                        </MessageScrollerItem>
                      )}
                    </AnimatePresence>
                  </MessageScrollerContent>
                </MessageScrollerViewport>

                <MessageScrollerButton />
              </MessageScroller>
            </MessageScrollerProvider>
          )}
        </div>

        <footer className="shrink-0 bg-background px-4 pt-2 pb-4 sm:px-6">
          <motion.form
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onSubmit={handleFormSubmit}
            className="mx-auto flex w-full max-w-3xl flex-col gap-2"
          >
            <label htmlFor="chat-prompt" className="sr-only">
              {t.inputPlaceholder}
            </label>
            <InputGroup className="min-h-13 items-center gap-1 rounded-[28px] bg-card px-2 py-1.5 shadow-sm transition-shadow focus-within:shadow-md">
              <InputGroupAddon align="inline-start" className="pl-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <InputGroupButton
                      size="icon-sm"
                      onClick={handleAttachmentClick}
                      aria-label={t.comingSoon}
                      className="rounded-full"
                    >
                      <PlusIcon />
                    </InputGroupButton>
                  </TooltipTrigger>
                  <TooltipContent>{t.comingSoon}</TooltipContent>
                </Tooltip>
              </InputGroupAddon>

              <InputGroupTextarea
                id="chat-prompt"
                ref={textareaRef}
                rows={1}
                maxLength={4000}
                value={input}
                onChange={handleTextareaChange}
                onKeyDown={handleKeyDown}
                disabled={isLoading}
                placeholder={t.inputPlaceholder}
                className="min-h-0 max-h-40 px-2 py-1.5 text-sm leading-6"
              />

              <InputGroupAddon align="inline-end" className="gap-1 pr-1">
                <ModelSelector
                  value={selectedModel}
                  onChange={setSelectedModel}
                  disabled={isLoading}
                />

                <motion.div whileTap={{ scale: 0.92 }}>
                  <InputGroupButton
                    type="submit"
                    variant="default"
                    size="icon-sm"
                    disabled={isLoading || !input.trim()}
                    aria-label={t.sendLabel}
                    className="rounded-full"
                  >
                    {isLoading ? <Spinner /> : <ArrowUpIcon />}
                  </InputGroupButton>
                </motion.div>
              </InputGroupAddon>
            </InputGroup>
          </motion.form>
        </footer>
      </SidebarInset>

      <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t.renameTitle}</DialogTitle>
            <DialogDescription>{t.renameDesc}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmRename} className="flex flex-col gap-4">
            <Input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              placeholder={t.renamePlaceholder}
              maxLength={80}
              autoFocus
              required
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRenameDialogOpen(false)}
              >
                {t.cancel}
              </Button>
              <Button type="submit" disabled={!renameValue.trim()}>
                {t.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
