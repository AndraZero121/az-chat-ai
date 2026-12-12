"use client";

import { create } from "zustand";
import { v4 as uuidv4 } from "uuid";
import { toast } from "sonner";
import { getDictionary } from "@/lib/i18n";
import { ALLOWED_MODEL_IDS, DEFAULT_MODEL } from "@/lib/models";
import { useAuthStore } from "@/stores/useAuthStore";
import { useLocaleStore } from "@/stores/useLocaleStore";

export const MAX_GUEST_MESSAGES = 2;
export const GUEST_RESET_WINDOW_MS = 24 * 60 * 60 * 1000;
const GUEST_COUNT_KEY = "novachat-guest-chat-count";

function getT() {
  return getDictionary(useLocaleStore.getState().locale);
}

function getLocale() {
  return useLocaleStore.getState().locale;
}

function readGuestQuota() {
  if (typeof window === "undefined") {
    return { count: 0, resetAt: null };
  }
  try {
    const raw = localStorage.getItem(GUEST_COUNT_KEY);
    if (!raw) return { count: 0, resetAt: null };

    const parsed = JSON.parse(raw);
    if (typeof parsed === "number") {
      if (parsed <= 0) return { count: 0, resetAt: null };
      const resetAt = Date.now() + GUEST_RESET_WINDOW_MS;
      localStorage.setItem(
        GUEST_COUNT_KEY,
        JSON.stringify({ count: parsed, resetAt })
      );
      return { count: parsed, resetAt };
    }

    const count =
      typeof parsed?.count === "number" && parsed.count > 0 ? parsed.count : 0;
    const resetAt =
      typeof parsed?.resetAt === "number" && parsed.resetAt > 0
        ? parsed.resetAt
        : null;

    if (resetAt && Date.now() >= resetAt) {
      localStorage.removeItem(GUEST_COUNT_KEY);
      return { count: 0, resetAt: null };
    }

    return { count, resetAt };
  } catch {
    return { count: 0, resetAt: null };
  }
}

function writeGuestQuota(count, resetAt) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GUEST_COUNT_KEY, JSON.stringify({ count, resetAt }));
  } catch {
    // Ignore storage errors
  }
}

async function fetchWithAuth(url, options = {}) {
  const { getValidAccessToken, refreshSession } = useAuthStore.getState();
  const buildHeaders = (token) => ({
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  const token = await getValidAccessToken();
  let response = await fetch(url, {
    ...options,
    headers: buildHeaders(token),
  });

  if (response.status === 401 && token) {
    const refreshedToken = await refreshSession();
    if (refreshedToken) {
      response = await fetch(url, {
        ...options,
        headers: buildHeaders(refreshedToken),
      });
    }
  }

  return response;
}

export const useChatStore = create((set, get) => ({
  sessions: [],
  messagesBySession: {},
  guestMessages: [],
  guestTitle: null,
  guestMessageCount: 0,
  guestResetAt: null,
  activeSessionId: null,
  selectedModel: DEFAULT_MODEL,
  cloudSyncActive: false,
  isLoadingSessions: false,
  isLoadingMessages: false,
  isLoading: false,
  error: null,

  setSelectedModel: (model) => {
    set({ selectedModel: model });
  },

  syncGuestCount: () => {
    const quota = readGuestQuota();
    set({
      guestMessageCount: quota.count,
      guestResetAt: quota.resetAt,
    });
  },

  loadSessions: async () => {
    const t = getT();
    const { accessToken, isConfigured, user } = useAuthStore.getState();

    if (!user || !accessToken || !isConfigured) {
      const quota = readGuestQuota();
      set({
        sessions: [],
        messagesBySession: {},
        activeSessionId: null,
        cloudSyncActive: false,
        isLoadingSessions: false,
        guestMessageCount: quota.count,
        guestResetAt: quota.resetAt,
      });
      return;
    }

    const preferredModel = user.user_metadata?.preferred_model;
    if (preferredModel && ALLOWED_MODEL_IDS.has(preferredModel)) {
      set({ selectedModel: preferredModel });
    }

    set({ isLoadingSessions: true });
    try {
      let response = await fetchWithAuth("/api/sessions");
      let data = await response.json().catch(() => ({}));

      if (data?.configured && !data?.authenticated) {
        const refreshedToken = await useAuthStore.getState().refreshSession();
        if (refreshedToken) {
          response = await fetch("/api/sessions", {
            headers: { Authorization: `Bearer ${refreshedToken}` },
          });
          data = await response.json().catch(() => ({}));
        }
      }

      if (data?.configured && data?.authenticated) {
        const remoteSessions = (data.sessions ?? []).map((item) => ({
          id: item.id,
          title: item.title || t.newChat,
          model: item.model || DEFAULT_MODEL,
          updatedAt: item.updated_at || item.created_at,
        }));

        set({
          sessions: remoteSessions,
          messagesBySession: {},
          guestMessages: [],
          guestTitle: null,
          activeSessionId: null,
          cloudSyncActive: true,
          isLoadingSessions: false,
        });
        return;
      }

      if (data?.configured && !data?.authenticated) {
        await useAuthStore.getState().clearStaleSession();
      }
    } catch {
      toast.error(t.loadHistoryFailed);
    }

    set({
      sessions: [],
      messagesBySession: {},
      activeSessionId: null,
      cloudSyncActive: false,
      isLoadingSessions: false,
    });
  },

  selectSession: async (sessionId) => {
    const t = getT();
    const { user } = useAuthStore.getState();
    if (!user) {
      return { requiresAuth: true };
    }

    if (!sessionId) {
      set({ activeSessionId: null });
      return { ok: true };
    }

    const session = get().sessions.find((s) => s.id === sessionId);
    const nextModel =
      session?.model && ALLOWED_MODEL_IDS.has(session.model)
        ? session.model
        : get().selectedModel;

    set({
      activeSessionId: sessionId,
      selectedModel: nextModel,
      error: null,
    });

    const cached = get().messagesBySession[sessionId];
    if (cached && cached.length > 0) {
      return { ok: true };
    }

    if (!get().cloudSyncActive) {
      return { ok: true };
    }

    set({ isLoadingMessages: true });
    try {
      const response = await fetchWithAuth(`/api/sessions/${sessionId}`);
      const data = await response.json().catch(() => ({}));

      if (response.ok && Array.isArray(data?.messages)) {
        set((state) => ({
          messagesBySession: {
            ...state.messagesBySession,
            [sessionId]: data.messages,
          },
          isLoadingMessages: false,
        }));
      } else {
        set({ isLoadingMessages: false });
      }
    } catch {
      set({ isLoadingMessages: false });
      toast.error(t.loadHistoryFailed);
    }

    return { ok: true };
  },

  createNewChat: () => {
    set({
      activeSessionId: null,
      guestMessages: [],
      guestTitle: null,
      error: null,
    });
  },

  renameSession: async (sessionId, rawTitle) => {
    const t = getT();
    const nextTitle = rawTitle.trim().slice(0, 80);
    if (!nextTitle) return false;

    if (!sessionId) {
      set({ guestTitle: nextTitle });
      toast.success(t.renameSuccess);
      return true;
    }

    const { user } = useAuthStore.getState();
    if (!user || !get().cloudSyncActive) {
      return false;
    }

    const prevSessions = get().sessions;
    set({
      sessions: prevSessions.map((session) =>
        session.id === sessionId ? { ...session, title: nextTitle } : session
      ),
    });

    try {
      const response = await fetchWithAuth(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title: nextTitle }),
      });

      if (!response.ok) {
        throw new Error(t.renameFailed);
      }

      toast.success(t.renameSuccess);
      return true;
    } catch (error) {
      set({ sessions: prevSessions });
      toast.error(error instanceof Error ? error.message : t.renameFailed);
      return false;
    }
  },

  deleteSession: async (sessionId) => {
    const t = getT();
    const { user } = useAuthStore.getState();
    if (!user || !get().cloudSyncActive) {
      return;
    }

    const prevSessions = get().sessions;
    const prevMessagesBySession = get().messagesBySession;
    const isActive = get().activeSessionId === sessionId;

    const nextSessions = prevSessions.filter((s) => s.id !== sessionId);
    const nextMessagesBySession = { ...prevMessagesBySession };
    delete nextMessagesBySession[sessionId];

    set({
      sessions: nextSessions,
      messagesBySession: nextMessagesBySession,
      activeSessionId: isActive ? null : get().activeSessionId,
    });

    try {
      const response = await fetchWithAuth(`/api/sessions/${sessionId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(t.deleteFailed);
      }

      toast.success(t.deleteSuccess);
    } catch (error) {
      set({
        sessions: prevSessions,
        messagesBySession: prevMessagesBySession,
        activeSessionId: isActive ? sessionId : get().activeSessionId,
      });
      toast.error(error instanceof Error ? error.message : t.deleteFailed);
    }
  },

  sendMessage: async (rawContent) => {
    const t = getT();
    const locale = getLocale();
    const content = rawContent.trim();
    if (!content || get().isLoading) return { ok: false };

    const authState = useAuthStore.getState();
    const isAuthenticated = Boolean(authState.user && authState.accessToken);

    if (!isAuthenticated) {
      const quota = readGuestQuota();
      if (quota.count >= MAX_GUEST_MESSAGES) {
        set({
          guestMessageCount: quota.count,
          guestResetAt: quota.resetAt,
        });
        return { ok: false, requiresAuth: true };
      }
    }

    const activeModel = get().selectedModel;
    const now = new Date().toISOString();

    if (!isAuthenticated) {
      const isNewGuestChat = get().guestMessages.length === 0;
      const userMessage = {
        id: uuidv4(),
        role: "user",
        content,
        createdAt: now,
      };
      const nextGuestMessages = [...get().guestMessages, userMessage];
      const historyForApi = nextGuestMessages
        .slice(-16)
        .map(({ role, content: msgContent }) => ({ role, content: msgContent }));

      const currentQuota = readGuestQuota();
      const nextCount = currentQuota.count + 1;
      const nextResetAt =
        currentQuota.resetAt || Date.now() + GUEST_RESET_WINDOW_MS;
      writeGuestQuota(nextCount, nextResetAt);

      set({
        guestMessages: nextGuestMessages,
        guestTitle: isNewGuestChat ? t.newChat : get().guestTitle,
        guestMessageCount: nextCount,
        guestResetAt: nextResetAt,
        isLoading: true,
        error: null,
      });

      try {
        const response = await fetch("/api/chatbot", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            isNewSession: isNewGuestChat,
            message: content,
            messages: historyForApi,
            model: activeModel,
            locale,
          }),
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          if (response.status === 429 && data?.requiresAuth) {
            const serverResetAt =
              typeof data.resetAt === "number" ? data.resetAt : nextResetAt;
            writeGuestQuota(MAX_GUEST_MESSAGES, serverResetAt);
            set({
              guestMessageCount: MAX_GUEST_MESSAGES,
              guestResetAt: serverResetAt,
              isLoading: false,
            });
            return { ok: false, requiresAuth: true };
          }
          throw new Error(
            data?.error ||
              t.requestFailedStatus.replace("{status}", String(response.status))
          );
        }

        if (!data?.reply) {
          throw new Error(t.emptyAiReply);
        }

        const assistantMessage = {
          id: uuidv4(),
          role: "assistant",
          content: data.reply,
          usage: data.usage ?? null,
          totalTokens: data.usage?.total_tokens ?? null,
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          guestMessages: [...state.guestMessages, assistantMessage],
          guestTitle:
            isNewGuestChat && data.sessionTitle
              ? data.sessionTitle
              : state.guestTitle,
          isLoading: false,
        }));

        return { ok: true };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : t.chatRequestFailed;
        set({ isLoading: false, error: message });
        toast.error(message);
        return { ok: false };
      }
    }

    const existingSessionId = get().activeSessionId;
    const isNewSession = !existingSessionId;
    const sessionId = existingSessionId || uuidv4();
    const existingSession = get().sessions.find((s) => s.id === sessionId);
    const optimisticTitle = existingSession?.title || t.newChat;

    const userMessage = {
      id: uuidv4(),
      sessionId,
      role: "user",
      content,
      createdAt: now,
    };

    const currentMessages = get().messagesBySession[sessionId] ?? [];
    const nextMessagesWithUser = [...currentMessages, userMessage];
    const historyForApi = nextMessagesWithUser
      .slice(-16)
      .map(({ role, content: msgContent }) => ({ role, content: msgContent }));

    const nextSessionsOptimistic = [
      {
        id: sessionId,
        title: optimisticTitle,
        model: activeModel,
        updatedAt: now,
      },
      ...get().sessions.filter((s) => s.id !== sessionId),
    ];

    const nextMessagesBySessionOptimistic = {
      ...get().messagesBySession,
      [sessionId]: nextMessagesWithUser,
    };

    set({
      activeSessionId: sessionId,
      sessions: nextSessionsOptimistic,
      messagesBySession: nextMessagesBySessionOptimistic,
      isLoading: true,
      error: null,
    });

    try {
      const response = await fetchWithAuth("/api/chatbot", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId,
          isNewSession,
          message: content,
          messages: historyForApi,
          model: activeModel,
          locale,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.error ||
            t.requestFailedStatus.replace("{status}", String(response.status))
        );
      }

      if (!data?.reply) {
        throw new Error(t.emptyAiReply);
      }

      const replyTime = new Date().toISOString();
      const assistantMessage = {
        id: uuidv4(),
        sessionId,
        role: "assistant",
        content: data.reply,
        usage: data.usage ?? null,
        totalTokens: data.usage?.total_tokens ?? null,
        createdAt: replyTime,
      };

      const resolvedTitle = isNewSession
        ? data.sessionTitle || optimisticTitle
        : existingSession?.title || data.sessionTitle || optimisticTitle;

      set((state) => ({
        sessions: [
          {
            id: sessionId,
            title: resolvedTitle,
            model: data.model || activeModel,
            updatedAt: replyTime,
          },
          ...state.sessions.filter((s) => s.id !== sessionId),
        ],
        messagesBySession: {
          ...state.messagesBySession,
          [sessionId]: [
            ...(state.messagesBySession[sessionId] ?? []),
            assistantMessage,
          ],
        },
        isLoading: false,
      }));

      return { ok: true };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : t.chatRequestFailed;

      set({
        isLoading: false,
        error: message,
      });
      toast.error(message);
      return { ok: false };
    }
  },
}));
