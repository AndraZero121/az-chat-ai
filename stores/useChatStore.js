"use client";

import { create } from "zustand";
import { v4 as uuidv4 } from "uuid";
import { toast } from "sonner";
import { ALLOWED_MODEL_IDS, DEFAULT_MODEL } from "@/lib/models";
import { useAuthStore } from "@/stores/useAuthStore";

export const MAX_GUEST_MESSAGES = 2;
const GUEST_COUNT_KEY = "novachat-guest-chat-count";

function deriveTitle(text) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "Obrolan Baru";
  return cleaned.length > 52 ? `${cleaned.slice(0, 52)}…` : cleaned;
}

function readGuestCount() {
  if (typeof window === "undefined") return 0;
  try {
    const raw = localStorage.getItem(GUEST_COUNT_KEY);
    const parsed = Number.parseInt(raw || "0", 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeGuestCount(count) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GUEST_COUNT_KEY, String(count));
  } catch {
    // Ignore storage errors
  }
}

function getAuthHeaders() {
  const token = useAuthStore.getState().accessToken;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const useChatStore = create((set, get) => ({
  sessions: [],
  messagesBySession: {},
  guestMessages: [],
  guestMessageCount: 0,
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
    set({ guestMessageCount: readGuestCount() });
  },

  loadSessions: async () => {
    const { accessToken, isConfigured, user } = useAuthStore.getState();

    if (!user || !accessToken || !isConfigured) {
      set({
        sessions: [],
        messagesBySession: {},
        activeSessionId: null,
        cloudSyncActive: false,
        isLoadingSessions: false,
        guestMessageCount: readGuestCount(),
      });
      return;
    }

    set({ isLoadingSessions: true });
    try {
      const response = await fetch("/api/sessions", {
        headers: getAuthHeaders(),
      });
      const data = await response.json().catch(() => ({}));

      if (data?.configured && data?.authenticated) {
        const remoteSessions = (data.sessions ?? []).map((item) => ({
          id: item.id,
          title: item.title || "Obrolan Baru",
          model: item.model || DEFAULT_MODEL,
          updatedAt: item.updated_at || item.created_at,
        }));

        set({
          sessions: remoteSessions,
          messagesBySession: {},
          guestMessages: [],
          activeSessionId: null,
          cloudSyncActive: true,
          isLoadingSessions: false,
        });
        return;
      }
    } catch {
      toast.error("Gagal memuat riwayat percakapan.");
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
    const { user } = useAuthStore.getState();
    if (!user) {
      useAuthStore.getState().openAuthDialog("manual");
      return;
    }

    if (!sessionId) {
      set({ activeSessionId: null });
      return;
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
      return;
    }

    if (!get().cloudSyncActive) {
      return;
    }

    set({ isLoadingMessages: true });
    try {
      const response = await fetch(`/api/sessions/${sessionId}`, {
        headers: getAuthHeaders(),
      });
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
      toast.error("Gagal memuat riwayat percakapan.");
    }
  },

  createNewChat: () => {
    set({
      activeSessionId: null,
      guestMessages: [],
      error: null,
    });
  },

  deleteSession: async (sessionId) => {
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
      const response = await fetch(`/api/sessions/${sessionId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error("Gagal menghapus obrolan dari Supabase.");
      }

      toast.success("Riwayat obrolan dihapus.");
    } catch (error) {
      set({
        sessions: prevSessions,
        messagesBySession: prevMessagesBySession,
        activeSessionId: isActive ? sessionId : get().activeSessionId,
      });
      toast.error(
        error instanceof Error ? error.message : "Gagal menghapus obrolan."
      );
    }
  },

  sendMessage: async (rawContent) => {
    const content = rawContent.trim();
    if (!content || get().isLoading) return false;

    const authState = useAuthStore.getState();
    const isAuthenticated = Boolean(authState.user && authState.accessToken);

    if (!isAuthenticated) {
      const currentGuestCount = Math.max(
        get().guestMessageCount,
        readGuestCount()
      );
      if (currentGuestCount >= MAX_GUEST_MESSAGES) {
        set({ guestMessageCount: currentGuestCount });
        toast.info(
          "Batas 2 chat tamu tercapai. Silakan masuk atau daftar untuk melanjutkan."
        );
        authState.openAuthDialog("limit");
        return false;
      }
    }

    const activeModel = get().selectedModel;
    const now = new Date().toISOString();

    if (!isAuthenticated) {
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

      const nextCount =
        Math.max(get().guestMessageCount, readGuestCount()) + 1;
      writeGuestCount(nextCount);

      set({
        guestMessages: nextGuestMessages,
        guestMessageCount: nextCount,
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
            message: content,
            messages: historyForApi,
            model: activeModel,
          }),
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data?.error || `Permintaan gagal dengan status ${response.status}`
          );
        }

        if (!data?.reply) {
          throw new Error("Respons AI kosong.");
        }

        const assistantMessage = {
          id: uuidv4(),
          role: "assistant",
          content: data.reply,
          model: data.model || activeModel,
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          guestMessages: [...state.guestMessages, assistantMessage],
          isLoading: false,
        }));

        return true;
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat menghubungi AI.";
        set({ isLoading: false, error: message });
        toast.error(message);
        return false;
      }
    }

    const existingSessionId = get().activeSessionId;
    const sessionId = existingSessionId || uuidv4();
    const existingSession = get().sessions.find((s) => s.id === sessionId);
    const sessionTitle = existingSession?.title || deriveTitle(content);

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
        title: sessionTitle,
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
      const response = await fetch("/api/chatbot", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          sessionId,
          sessionTitle,
          message: content,
          messages: historyForApi,
          model: activeModel,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.error || `Permintaan gagal dengan status ${response.status}`
        );
      }

      if (!data?.reply) {
        throw new Error("Respons AI kosong.");
      }

      const replyTime = new Date().toISOString();
      const assistantMessage = {
        id: uuidv4(),
        sessionId,
        role: "assistant",
        content: data.reply,
        model: data.model || activeModel,
        createdAt: replyTime,
      };

      set((state) => ({
        sessions: [
          {
            id: sessionId,
            title: data.sessionTitle || sessionTitle,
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

      return true;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menghubungi AI.";

      set({
        isLoading: false,
        error: message,
      });
      toast.error(message);
      return false;
    }
  },
}));
