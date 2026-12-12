"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronsUpDownIcon,
  LockIcon,
  LogInIcon,
  LogOutIcon,
  MessageSquareIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  UserCogIcon,
} from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { useAuthStore } from "@/stores/useAuthStore";
import { MAX_GUEST_MESSAGES, useChatStore } from "@/stores/useChatStore";
import { useLocaleStore } from "@/stores/useLocaleStore";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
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
import { BrandIconLinks } from "@/components/chat/BrandIconLinks";
import { LanguageToggle } from "@/components/chat/LanguageToggle";
import { ThemeToggle } from "@/components/chat/ThemeToggle";

function getUserNickname(user) {
  const metadataName =
    user?.user_metadata?.nickname || user?.user_metadata?.full_name;
  if (typeof metadataName === "string" && metadataName.trim()) {
    return metadataName.trim();
  }
  if (typeof user?.email === "string" && user.email.includes("@")) {
    return user.email.split("@")[0];
  }
  return user?.email || "";
}

function getUserInitials(user) {
  const source = getUserNickname(user) || "U";
  return source.slice(0, 2).toUpperCase();
}

export function AppSidebar() {
  const [sessionPendingDelete, setSessionPendingDelete] = React.useState(null);
  const [sessionPendingRename, setSessionPendingRename] = React.useState(null);
  const [renameValue, setRenameValue] = React.useState("");
  const { isMobile, setOpenMobile } = useSidebar();

  const locale = useLocaleStore((state) => state.locale);
  const t = getDictionary(locale);

  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);
  const isAuthSubmitting = useAuthStore((state) => state.isSubmitting);

  const sessions = useChatStore((state) => state.sessions);
  const activeSessionId = useChatStore((state) => state.activeSessionId);
  const guestMessageCount = useChatStore((state) => state.guestMessageCount);
  const isLoadingSessions = useChatStore((state) => state.isLoadingSessions);
  const isLoading = useChatStore((state) => state.isLoading);
  const selectSession = useChatStore((state) => state.selectSession);
  const createNewChat = useChatStore((state) => state.createNewChat);
  const renameSession = useChatStore((state) => state.renameSession);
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

  function openRenameDialog(session) {
    setSessionPendingRename(session);
    setRenameValue(session.title || "");
  }

  async function handleConfirmRename(event) {
    event.preventDefault();
    if (!sessionPendingRename) return;
    const ok = await renameSession(sessionPendingRename.id, renameValue);
    if (ok) {
      setSessionPendingRename(null);
      setRenameValue("");
    }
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

  const displayName = getUserNickname(user);

  return (
    <>
      <Sidebar collapsible="icon">
        <SidebarHeader className="gap-3 p-3">
          <div className="flex items-center justify-between gap-2 px-1 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
            <div className="flex min-w-0 items-center gap-2.5">
              <motion.div
                whileHover={{ scale: 1.06, rotate: -3 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: "spring", stiffness: 420, damping: 24 }}
                className="shrink-0"
              >
                <Image
                  src="/nova.jpeg"
                  alt="NovaChat"
                  width={32}
                  height={32}
                  className="size-8 rounded-lg object-cover ring-1 ring-border"
                />
              </motion.div>
              <span className="truncate text-sm font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
                {t.appName}
              </span>
            </div>

            <Badge
              variant="secondary"
              className="shrink-0 group-data-[collapsible=icon]:hidden"
            >
              {user
                ? "Cloud"
                : `${t.guestBadge} ${remainingGuestChats}/${MAX_GUEST_MESSAGES}`}
            </Badge>
          </div>

          <motion.div
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
          >
            <Button
              variant="outline"
              size="sm"
              onClick={handleNewChat}
              disabled={isLoading}
              className="w-full justify-start group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
            >
              <PlusIcon data-icon="inline-start" />
              <span className="group-data-[collapsible=icon]:hidden">
                {t.newChat}
              </span>
            </Button>
          </motion.div>
        </SidebarHeader>

        <SidebarSeparator />

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>{t.chatHistory}</SidebarGroupLabel>
            <SidebarGroupContent>
              {!user ? (
                <motion.div
                  whileHover={{ y: -2 }}
                  transition={{ type: "spring", stiffness: 360, damping: 24 }}
                  className="flex flex-col gap-2.5 rounded-xl border border-dashed bg-background/70 p-3 transition-colors hover:border-primary/40 group-data-[collapsible=icon]:hidden"
                >
                  <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <LockIcon
                      className="size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span>{t.loginOnlyTitle}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t.loginOnlyDesc}
                  </p>
                  <Button variant="secondary" size="xs" asChild className="w-full">
                    <Link href="/auth" onClick={closeMobileIfOpen}>
                      <LogInIcon data-icon="inline-start" />
                      {t.loginNow}
                    </Link>
                  </Button>
                </motion.div>
              ) : isLoadingSessions ? (
                <SidebarMenu>
                  <SidebarMenuSkeleton showIcon />
                  <SidebarMenuSkeleton showIcon />
                  <SidebarMenuSkeleton showIcon />
                </SidebarMenu>
              ) : sessions.length === 0 ? (
                <p className="px-2 py-3 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
                  {t.noHistory}
                </p>
              ) : (
                <SidebarMenu>
                  <AnimatePresence initial={false}>
                    {sessions.map((session, index) => (
                      <SidebarMenuItem key={session.id}>
                        <motion.div
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -8 }}
                          transition={{
                            duration: 0.18,
                            delay: Math.min(index * 0.025, 0.15),
                          }}
                          whileHover={{ x: 2 }}
                          className="relative flex w-full items-center"
                        >
                          <SidebarMenuButton
                            isActive={session.id === activeSessionId}
                            tooltip={session.title}
                            onClick={() => handleSelect(session.id)}
                          >
                            <MessageSquareIcon />
                            <span>{session.title}</span>
                          </SidebarMenuButton>

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <SidebarMenuAction
                                showOnHover
                                aria-label={`Opsi ${session.title}`}
                              >
                                <MoreHorizontalIcon />
                              </SidebarMenuAction>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent side="right" align="start">
                              <DropdownMenuGroup>
                                <DropdownMenuItem
                                  onClick={() => openRenameDialog(session)}
                                >
                                  <PencilIcon />
                                  <span>{t.renameChat}</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  variant="destructive"
                                  onClick={() => setSessionPendingDelete(session)}
                                >
                                  <Trash2Icon />
                                  <span>{t.delete}</span>
                                </DropdownMenuItem>
                              </DropdownMenuGroup>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </motion.div>
                      </SidebarMenuItem>
                    ))}
                  </AnimatePresence>
                </SidebarMenu>
              )}
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarSeparator />

        <SidebarFooter className="gap-1.5 p-2">
          <div className="flex items-center justify-between gap-1 px-1 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:px-0">
            <div className="flex items-center gap-1 group-data-[collapsible=icon]:flex-col">
              <ThemeToggle />
              <LanguageToggle />
            </div>

            <BrandIconLinks className="group-data-[collapsible=icon]:hidden" />
          </div>

          <SidebarMenu>
            <SidebarMenuItem>
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuButton size="sm" tooltip={displayName || "Akun"}>
                      <Avatar size="sm">
                        <AvatarFallback>{getUserInitials(user)}</AvatarFallback>
                      </Avatar>
                      <span className="truncate">{displayName}</span>
                      <ChevronsUpDownIcon className="ml-auto opacity-60" />
                    </SidebarMenuButton>
                  </DropdownMenuTrigger>

                  <DropdownMenuContent side="top" align="start" className="w-56">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className="truncate">
                        {displayName}
                      </DropdownMenuLabel>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuItem asChild>
                        <Link href="/profile" onClick={closeMobileIfOpen}>
                          <UserCogIcon />
                          <span>{t.profile}</span>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        disabled={isAuthSubmitting}
                        onClick={signOut}
                      >
                        <LogOutIcon />
                        <span>{t.logout}</span>
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <SidebarMenuButton asChild size="sm" tooltip={t.loginOrRegister}>
                  <Link href="/auth" onClick={closeMobileIfOpen}>
                    <LogInIcon />
                    <span>{t.loginOrRegister}</span>
                  </Link>
                </SidebarMenuButton>
              )}
            </SidebarMenuItem>
          </SidebarMenu>

          <div className="flex flex-col items-center gap-0.5 px-2 pt-0.5 text-[11px] text-muted-foreground opacity-80 group-data-[collapsible=icon]:hidden">
            <div className="flex items-center gap-1.5">
              <Link
                href="/privacy"
                onClick={closeMobileIfOpen}
                className="hover:text-foreground hover:underline"
              >
                {t.privacyPolicy}
              </Link>
              <span aria-hidden="true">&middot;</span>
              <Link
                href="/terms"
                onClick={closeMobileIfOpen}
                className="hover:text-foreground hover:underline"
              >
                {t.termsLicense}
              </Link>
            </div>
            <a
              href="https://openrouter.ai/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground hover:underline"
            >
              Powered by OpenRouter
            </a>
          </div>
        </SidebarFooter>

        <SidebarRail />
      </Sidebar>

      <Dialog
        open={Boolean(sessionPendingRename)}
        onOpenChange={(open) => {
          if (!open) setSessionPendingRename(null);
        }}
      >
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
                onClick={() => setSessionPendingRename(null)}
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

      <AlertDialog
        open={Boolean(sessionPendingDelete)}
        onOpenChange={(open) => {
          if (!open) setSessionPendingDelete(null);
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>{t.deleteConfirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.deleteConfirmDesc.replace(
                "{title}",
                sessionPendingDelete?.title || ""
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.cancel}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
            >
              {t.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
