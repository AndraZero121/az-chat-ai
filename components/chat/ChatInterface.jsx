"use client";

import * as React from "react";
import {
  ArrowUpIcon,
  BotIcon,
  Code2Icon,
  GaugeIcon,
  LightbulbIcon,
  PlusIcon,
  RocketIcon,
  SparklesIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/useAuthStore";
import { MAX_GUEST_MESSAGES, useChatStore } from "@/stores/useChatStore";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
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
  MessageHeader,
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

const STARTER_PROMPTS = [
  {
    icon: Code2Icon,
    title: "Tulis kode Next.js",
    prompt:
      "Buatkan contoh Route Handler Next.js App Router dengan validasi JSON yang rapi.",
  },
  {
    icon: LightbulbIcon,
    title: "Jelaskan konsep",
    prompt:
      "Apa perbedaan utama antara Server Component dan Client Component di React?",
  },
  {
    icon: GaugeIcon,
    title: "Review arsitektur",
    prompt:
      "Beri 5 tips meningkatkan performa dan aksesibilitas aplikasi web modern.",
  },
  {
    icon: RocketIcon,
    title: "Bantu brainstorming",
    prompt: "Bantu susun roadmap fitur untuk aplikasi AI assistant berbasis web.",
  },
];

const EMPTY_MESSAGES = [];

export function ChatInterface() {
  const [input, setInput] = React.useState("");
  const textareaRef = React.useRef(null);

  const initAuth = useAuthStore((state) => state.initAuth);
  const isAuthReady = useAuthStore((state) => state.isAuthReady);
  const user = useAuthStore((state) => state.user);
  const userId = user?.id ?? null;

  const activeSessionId = useChatStore((state) => state.activeSessionId);
  const sessions = useChatStore((state) => state.sessions);
  const messagesBySession = useChatStore((state) => state.messagesBySession);
  const guestMessages = useChatStore((state) => state.guestMessages);
  const guestMessageCount = useChatStore((state) => state.guestMessageCount);
  const selectedModel = useChatStore((state) => state.selectedModel);
  const isLoading = useChatStore((state) => state.isLoading);
  const isLoadingMessages = useChatStore((state) => state.isLoadingMessages);
  const loadSessions = useChatStore((state) => state.loadSessions);
  const syncGuestCount = useChatStore((state) => state.syncGuestCount);
  const setSelectedModel = useChatStore((state) => state.setSelectedModel);
  const sendMessage = useChatStore((state) => state.sendMessage);

  React.useEffect(() => {
    initAuth();
    syncGuestCount();
  }, [initAuth, syncGuestCount]);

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

  async function submitPrompt(rawText) {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    const sent = await sendMessage(trimmed);
    if (sent) {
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
    element.style.height = `${Math.min(element.scrollHeight, 168)}px`;
  }

  function handleAttachmentClick() {
    toast.info("Fitur tambah file & lampiran — Coming Soon!");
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
            <SidebarTrigger aria-label="Buka atau tutup sidebar" />
            <span className="truncate text-sm font-medium text-muted-foreground">
              {activeSession ? activeSession.title : "NovaChat"}
            </span>
          </div>

          {!user && (
            <Badge variant="outline" className="shrink-0">
              {remainingGuestChats > 0
                ? `Mode Tamu · ${remainingGuestChats} chat tersisa`
                : "Batas tamu tercapai"}
            </Badge>
          )}
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          {isLoadingMessages ? (
            <div className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
              <Spinner />
              <span>Memuat percakapan…</span>
            </div>
          ) : !hasMessages && !isLoading ? (
            <div className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-8 sm:px-6">
              <Empty className="border bg-card/50">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <SparklesIcon />
                  </EmptyMedia>
                  <EmptyTitle>Selamat datang di NovaChat</EmptyTitle>
                  <EmptyDescription>
                    Tanyakan apa saja kepada NovaChat. Pilih salah satu
                    rekomendasi di bawah atau ketik pertanyaan Anda langsung.
                  </EmptyDescription>
                </EmptyHeader>

                <EmptyContent className="max-w-xl">
                  <div className="grid w-full gap-2.5 sm:grid-cols-2">
                    {STARTER_PROMPTS.map((item) => {
                      const PromptIcon = item.icon;
                      return (
                        <Button
                          key={item.title}
                          variant="outline"
                          onClick={() => submitPrompt(item.prompt)}
                          className="h-auto items-start justify-start gap-3 p-3.5 text-left whitespace-normal"
                        >
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-primary">
                            <PromptIcon className="size-4" aria-hidden="true" />
                          </span>
                          <span className="flex min-w-0 flex-col gap-0.5">
                            <span className="text-xs font-semibold text-foreground">
                              {item.title}
                            </span>
                            <span className="line-clamp-2 text-xs font-normal text-muted-foreground">
                              {item.prompt}
                            </span>
                          </span>
                        </Button>
                      );
                    })}
                  </div>
                </EmptyContent>
              </Empty>
            </div>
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

                    {isLoading && (
                      <MessageScrollerItem messageId="assistant-thinking">
                        <Message align="start">
                          <MessageAvatar>
                            <Avatar>
                              <AvatarFallback>
                                <BotIcon />
                              </AvatarFallback>
                            </Avatar>
                          </MessageAvatar>
                          <MessageContent>
                            <MessageHeader>NovaChat</MessageHeader>
                            <div
                              className="flex items-center gap-2 py-1 text-sm text-muted-foreground"
                              aria-live="polite"
                            >
                              <Spinner />
                              <span className="shimmer">Sedang berpikir…</span>
                            </div>
                          </MessageContent>
                        </Message>
                      </MessageScrollerItem>
                    )}
                  </MessageScrollerContent>
                </MessageScrollerViewport>

                <MessageScrollerButton />
              </MessageScroller>
            </MessageScrollerProvider>
          )}
        </div>

        <footer className="shrink-0 bg-background px-4 pt-2 pb-4 sm:px-6">
          <form
            onSubmit={handleFormSubmit}
            className="mx-auto flex w-full max-w-3xl flex-col gap-2"
          >
            <label htmlFor="chat-prompt" className="sr-only">
              Ketik pesan untuk NovaChat
            </label>
            <InputGroup className="min-h-13 items-end gap-1 rounded-[28px] bg-card px-2 py-1.5 shadow-sm">
              <InputGroupAddon align="inline-start" className="pb-1 pl-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <InputGroupButton
                      size="icon-sm"
                      onClick={handleAttachmentClick}
                      aria-label="Tambah lampiran (Coming Soon)"
                      className="rounded-full"
                    >
                      <PlusIcon />
                    </InputGroupButton>
                  </TooltipTrigger>
                  <TooltipContent>Coming Soon</TooltipContent>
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
                placeholder="Tulis pesan untuk NovaChat..."
                className="max-h-40 min-h-9 px-2 py-2 text-sm"
              />

              <InputGroupAddon align="inline-end" className="gap-1 pr-1 pb-1">
                <ModelSelector
                  value={selectedModel}
                  onChange={setSelectedModel}
                  disabled={isLoading}
                />

                <InputGroupButton
                  type="submit"
                  variant="default"
                  size="icon-sm"
                  disabled={isLoading || !input.trim()}
                  aria-label="Kirim pesan"
                  className="rounded-full"
                >
                  {isLoading ? <Spinner /> : <ArrowUpIcon />}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          </form>
        </footer>
      </SidebarInset>
    </SidebarProvider>
  );
}
