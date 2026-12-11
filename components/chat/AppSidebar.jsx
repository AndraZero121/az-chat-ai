"use client";

import * as React from "react";
import {
  BotIcon,
  ChevronsUpDownIcon,
  ExternalLinkIcon,
  GitBranchIcon,
  GlobeIcon,
  LockIcon,
  LogInIcon,
  LogOutIcon,
  MessageSquareIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { MAX_GUEST_MESSAGES, useChatStore } from "@/stores/useChatStore";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { AuthDialog } from "@/components/chat/AuthDialog";
import { ThemeToggle } from "@/components/chat/ThemeToggle";

function getUserInitials(email) {
  if (!email) return "U";
  return email.slice(0, 2).toUpperCase();
}

export function AppSidebar() {
  const [sessionPendingDelete, setSessionPendingDelete] = React.useState(null);
  const { isMobile, setOpenMobile } = useSidebar();

  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);
  const isAuthSubmitting = useAuthStore((state) => state.isSubmitting);
  const openAuthDialog = useAuthStore((state) => state.openAuthDialog);

  const sessions = useChatStore((state) => state.sessions);
  const activeSessionId = useChatStore((state) => state.activeSessionId);
  const guestMessageCount = useChatStore((state) => state.guestMessageCount);
  const isLoadingSessions = useChatStore((state) => state.isLoadingSessions);
  const isLoading = useChatStore((state) => state.isLoading);
  const selectSession = useChatStore((state) => state.selectSession);
  const createNewChat = useChatStore((state) => state.createNewChat);
  const deleteSession = useChatStore((state) => state.deleteSession);

  function closeMobileIfOpen() {
    if (isMobile) {
      setOpenMobile(false);
    }
  }

  function handleNewChat() {
    createNewChat();
    closeMobileIfOpen();
  }

  function handleSelect(sessionId) {
    selectSession(sessionId);
    closeMobileIfOpen();
  }

  function handleOpenAuth() {
    openAuthDialog("manual");
    closeMobileIfOpen();
  }

  async function handleConfirmDelete() {
    if (!sessionPendingDelete) return;
    const targetId = sessionPendingDelete.id;
    setSessionPendingDelete(null);
    await deleteSession(targetId);
  }

  const remainingGuestChats = Math.max(
    0,
    MAX_GUEST_MESSAGES - guestMessageCount
  );

  return (
    <>
      <Sidebar collapsible="icon">
        <SidebarHeader className="gap-3 p-3">
          <div className="flex items-center justify-between gap-2 px-1 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <BotIcon className="size-4" aria-hidden="true" />
              </div>
              <div className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
                <span className="truncate text-sm font-semibold tracking-tight">
                  NovaChat
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  AI Assistant
                </span>
              </div>
            </div>

            <Badge
              variant="secondary"
              className="shrink-0 group-data-[collapsible=icon]:hidden"
            >
              {user ? "Cloud" : `Tamu ${remainingGuestChats}/${MAX_GUEST_MESSAGES}`}
            </Badge>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleNewChat}
            disabled={isLoading}
            className="w-full justify-start group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
          >
            <PlusIcon data-icon="inline-start" />
            <span className="group-data-[collapsible=icon]:hidden">
              Obrolan Baru
            </span>
          </Button>
        </SidebarHeader>

        <SidebarSeparator />

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Riwayat Chat</SidebarGroupLabel>
            <SidebarGroupContent>
              {!user ? (
                <div className="flex flex-col gap-2.5 rounded-lg border border-dashed bg-background/60 p-3 group-data-[collapsible=icon]:hidden">
                  <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <LockIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    <span>Khusus Pengguna Login</span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Riwayat percakapan hanya disimpan dan dapat diakses setelah
                    Anda masuk ke akun.
                  </p>
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={handleOpenAuth}
                    className="w-full"
                  >
                    <LogInIcon data-icon="inline-start" />
                    Masuk Sekarang
                  </Button>
                </div>
              ) : isLoadingSessions ? (
                <SidebarMenu>
                  <SidebarMenuSkeleton showIcon />
                  <SidebarMenuSkeleton showIcon />
                  <SidebarMenuSkeleton showIcon />
                </SidebarMenu>
              ) : sessions.length === 0 ? (
                <p className="px-2 py-3 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
                  Belum ada riwayat obrolan.
                </p>
              ) : (
                <SidebarMenu>
                  {sessions.map((session) => (
                    <SidebarMenuItem key={session.id}>
                      <SidebarMenuButton
                        isActive={session.id === activeSessionId}
                        tooltip={session.title}
                        onClick={() => handleSelect(session.id)}
                      >
                        <MessageSquareIcon />
                        <span>{session.title}</span>
                      </SidebarMenuButton>
                      <SidebarMenuAction
                        showOnHover
                        aria-label={`Hapus ${session.title}`}
                        onClick={() => setSessionPendingDelete(session)}
                      >
                        <Trash2Icon />
                      </SidebarMenuAction>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              )}
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarSeparator />

        <SidebarFooter className="gap-1 p-2">
          <SidebarMenu>
            <SidebarMenuItem>
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuButton size="sm" tooltip={user.email || "Akun"}>
                      <Avatar size="sm">
                        <AvatarFallback>
                          {getUserInitials(user.email)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="truncate">{user.email}</span>
                      <ChevronsUpDownIcon className="ml-auto opacity-60" />
                    </SidebarMenuButton>
                  </DropdownMenuTrigger>

                  <DropdownMenuContent side="top" align="start" className="w-56">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className="truncate">
                        {user.email}
                      </DropdownMenuLabel>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuItem
                        variant="destructive"
                        disabled={isAuthSubmitting}
                        onClick={signOut}
                      >
                        <LogOutIcon />
                        Keluar
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <SidebarMenuButton
                  size="sm"
                  tooltip="Masuk / Daftar"
                  onClick={handleOpenAuth}
                >
                  <LogInIcon />
                  <span>Masuk / Daftar</span>
                </SidebarMenuButton>
              )}
            </SidebarMenuItem>

            <SidebarMenuItem>
              <ThemeToggle />
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                size="sm"
                tooltip="Created by AndraZero121"
              >
                <a
                  href="https://andrazero121.my.id"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <GlobeIcon />
                  <span className="truncate">Created by AndraZero121</span>
                  <ExternalLinkIcon className="ml-auto opacity-60" />
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                size="sm"
                tooltip="GitHub: AndraZero121/az-chat-ai"
              >
                <a
                  href="https://github.com/AndraZero121/az-chat-ai"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <GitBranchIcon />
                  <span className="truncate">AndraZero121/az-chat-ai</span>
                  <ExternalLinkIcon className="ml-auto opacity-60" />
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>

        <SidebarRail />
      </Sidebar>

      <AuthDialog />

      <AlertDialog
        open={Boolean(sessionPendingDelete)}
        onOpenChange={(open) => {
          if (!open) setSessionPendingDelete(null);
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus riwayat obrolan?</AlertDialogTitle>
            <AlertDialogDescription>
              Percakapan &ldquo;{sessionPendingDelete?.title}&rdquo; akan
              dihapus secara permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
