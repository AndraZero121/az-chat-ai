import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import {
  ALLOWED_MODEL_IDS,
  AVAILABLE_MODELS,
  DEFAULT_MODEL,
} from "@/lib/models";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { getAuthenticatedSupabase } from "@/lib/supabase";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
const MAX_MESSAGE_LENGTH = 4000;
const MAX_HISTORY_MESSAGES = 20;
const RATE_WINDOW_MS = 60_000;
const GUEST_DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;
const GUEST_DAILY_LIMIT = 2;
const AUTH_RATE_LIMIT = 30;

function smartFallbackTitle(text) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "Obrolan Baru";

  const fileMatch = cleaned.match(/\b([a-zA-Z0-9_-]+\.[a-zA-Z0-9]{1,8})\b/);
  if (fileMatch && /\b(buat|buatkan|bikin|create|make|write)\b/i.test(cleaned)) {
    return `Membuat File ${fileMatch[1]}`;
  }

  const stripped = cleaned
    .replace(
      /^(tolong\s+)?(buatkan\s+aku|buatkan\s+saya|buatkan|bikinkan|buat|carikan|jelaskan|apa\s+itu|bagaimana\s+cara|please\s+|can\s+you\s+|could\s+you\s+|make\s+me\s+|create\s+|write\s+me\s+|explain\s+)/i,
      ""
    )
    .trim();

  const candidate = stripped || cleaned;
  const titled = candidate.charAt(0).toUpperCase() + candidate.slice(1);
  return titled.length > 52 ? `${titled.slice(0, 52)}…` : titled;
}

async function generateAiTitle({
  apiKey,
  siteUrl,
  siteName,
  model,
  userMessage,
  aiReply,
}) {
  const titleModel =
    model === "openai/gpt-4o" || model === "openai/gpt-4o-mini"
      ? "openai/gpt-4o-mini"
      : DEFAULT_MODEL;

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": siteUrl,
        "X-Title": siteName,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(9000),
      body: JSON.stringify({
        model: titleModel,
        max_tokens: 180,
        stream: false,
        ...(titleModel === DEFAULT_MODEL
          ? { reasoning: { effort: "low" } }
          : {}),
        messages: [
          {
            role: "system",
            content:
              "Generate a concise, natural topic title (2 to 6 words) summarizing what the user wants to accomplish, in the exact same language as the user's prompt. Never echo imperative phrases like 'Buatkan aku', 'Tolong', 'Make me', or 'Please'. Examples: 'Buatkan aku koneksi.php' -> 'Membuat File koneksi.php', 'Jelaskan apa itu Docker' -> 'Pengenalan Konsep Docker', 'Write a REST API in Go' -> 'Building Go REST API'. Return ONLY the plain title text without quotes or trailing punctuation.",
          },
          {
            role: "user",
            content: `Prompt: ${userMessage.slice(0, 300)}\nAssistant preview: ${aiReply.slice(0, 240)}`,
          },
        ],
      }),
    });

    if (!response.ok) return null;
    const data = await response.json().catch(() => null);
    const raw = data?.choices?.[0]?.message?.content;
    if (typeof raw !== "string") return null;

    const cleaned = raw
      .replace(/^["'`«»*#\-:\s]+|["'`«».:;\s]+$/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleaned || cleaned.length < 2) return null;
    if (cleaned.toLowerCase() === userMessage.trim().toLowerCase()) {
      return null;
    }

    return cleaned.length > 72 ? `${cleaned.slice(0, 72)}…` : cleaned;
  } catch {
    return null;
  }
}

const API_MESSAGES = {
  id: {
    invalidJson: "Payload JSON tidak valid.",
    rateLimitedUser: "Terlalu banyak permintaan. Coba lagi dalam {seconds} detik.",
    rateLimitedGuest:
      "Batas 2 pesan tamu per 24 jam tercapai. Silakan masuk atau daftar untuk melanjutkan.",
    emptyMessage: "Pesan tidak boleh kosong.",
    messageTooLong: "Pesan terlalu panjang (maksimal {max} karakter).",
    missingApiKey:
      "OPENROUTER_API_KEY belum dikonfigurasi di environment (.env.local).",
    invalidResponse: "Respons tidak valid dari OpenRouter API.",
    serverError: "Terjadi kesalahan pada server saat menghubungi OpenRouter.",
    status: {
      400: "Permintaan tidak valid atau parameter tidak didukung model.",
      401: "API key OpenRouter tidak valid atau belum diisi.",
      402: "Saldo/kredit OpenRouter tidak mencukupi.",
      403: "Batas penggunaan tercapai atau akses diblokir.",
      404: "Model tidak ditemukan atau provider sedang tidak tersedia.",
      429: "Terlalu banyak permintaan (rate limit). Coba lagi sebentar.",
      502: "Gagal menghasilkan respons dari provider model.",
    },
  },
  en: {
    invalidJson: "Invalid JSON payload.",
    rateLimitedUser: "Too many requests. Please try again in {seconds} seconds.",
    rateLimitedGuest:
      "2-message guest limit per 24 hours reached. Please sign in or register to continue.",
    emptyMessage: "Message cannot be empty.",
    messageTooLong: "Message is too long (maximum {max} characters).",
    missingApiKey:
      "OPENROUTER_API_KEY is not configured in environment (.env.local).",
    invalidResponse: "Invalid response from OpenRouter API.",
    serverError: "Server error while contacting OpenRouter.",
    status: {
      400: "Malformed request or unsupported model parameter.",
      401: "Invalid or missing OpenRouter API key.",
      402: "Insufficient OpenRouter credits.",
      403: "Usage limit reached or access blocked.",
      404: "Model not found or provider unavailable.",
      429: "Too many requests (rate limited). Please try again shortly.",
      502: "Upstream model provider failed to generate a response.",
    },
  },
  ja: {
    invalidJson: "無効な JSON ペイロードです。",
    rateLimitedUser:
      "リクエストが多すぎます。{seconds} 秒後に再試行してください。",
    rateLimitedGuest:
      "24時間あたりのゲスト上限（2メッセージ）に達しました。続けるにはログインまたは登録してください。",
    emptyMessage: "メッセージを入力してください。",
    messageTooLong: "メッセージが長すぎます（最大 {max} 文字）。",
    missingApiKey:
      "OPENROUTER_API_KEY が環境変数 (.env.local) に設定されていません。",
    invalidResponse: "OpenRouter API から無効な応答が返されました。",
    serverError: "OpenRouter への接続中にサーバーエラーが発生しました。",
    status: {
      400: "不正なリクエストまたはモデル非対応のパラメータです。",
      401: "OpenRouter API キーが無効または未設定です。",
      402: "OpenRouter のクレジット残高が不足しています。",
      403: "利用上限に達したか、アクセスがブロックされています。",
      404: "モデルが見つからないか、プロバイダーが利用できません。",
      429: "リクエスト上限（レート制限）です。しばらくしてから再試行してください。",
      502: "モデルプロバイダーでの応答生成に失敗しました。",
    },
  },
};

function getApiCopy(locale) {
  return API_MESSAGES[locale] || API_MESSAGES.id;
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: API_MESSAGES.id.invalidJson },
      { status: 400 }
    );
  }

  const locale =
    body?.locale === "en" || body?.locale === "ja" || body?.locale === "id"
      ? body.locale
      : "id";
  const msg = getApiCopy(locale);

  const { user, supabase } = await getAuthenticatedSupabase(request);

  const rateKey = user
    ? `user:${user.id}`
    : `ip:${getClientIp(request)}:guest24h`;
  const rateLimit = user ? AUTH_RATE_LIMIT : GUEST_DAILY_LIMIT;
  const rateWindowMs = user ? RATE_WINDOW_MS : GUEST_DAILY_WINDOW_MS;
  const rateResult = checkRateLimit(rateKey, {
    limit: rateLimit,
    windowMs: rateWindowMs,
  });

  if (!rateResult.allowed) {
    const resetAt = Date.now() + rateResult.resetAfterSeconds * 1000;
    return NextResponse.json(
      {
        error: user
          ? msg.rateLimitedUser.replace(
              "{seconds}",
              String(rateResult.resetAfterSeconds)
            )
          : msg.rateLimitedGuest,
        requiresAuth: !user,
        resetAt,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateResult.resetAfterSeconds),
          "X-RateLimit-Limit": String(rateResult.limit),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  const message =
    typeof body?.message === "string" ? body.message.trim() : "";
  const incomingHistory = Array.isArray(body?.messages) ? body.messages : [];
  const requestedModel =
    typeof body?.model === "string" ? body.model.trim() : "";
  const model = ALLOWED_MODEL_IDS.has(requestedModel)
    ? requestedModel
    : DEFAULT_MODEL;
  const sessionId =
    typeof body?.sessionId === "string" && body.sessionId.trim()
      ? body.sessionId.trim()
      : null;
  const isNewSession =
    typeof body?.isNewSession === "boolean"
      ? body.isNewSession
      : incomingHistory.length <= 1;
  const fallbackTitle = smartFallbackTitle(message);

  if (!message && incomingHistory.length === 0) {
    return NextResponse.json({ error: msg.emptyMessage }, { status: 400 });
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      {
        error: msg.messageTooLong.replace("{max}", String(MAX_MESSAGE_LENGTH)),
      },
      { status: 400 }
    );
  }

  const apiKey = process.env.OPENROUTER_API_KEY || process.env.API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: msg.missingApiKey }, { status: 500 });
  }

  const sanitizedMessages = incomingHistory
    .filter(
      (item) =>
        item &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string" &&
        item.content.trim().length > 0
    )
    .slice(-MAX_HISTORY_MESSAGES)
    .map((item) => ({
      role: item.role,
      content: item.content.trim().slice(0, MAX_MESSAGE_LENGTH),
    }));

  const openRouterMessages =
    sanitizedMessages.length > 0
      ? sanitizedMessages
      : [{ role: "user", content: message }];

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : null) ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null) ||
    request.headers.get("origin") ||
    "http://localhost:3000";
  const siteName = process.env.NEXT_PUBLIC_SITE_NAME || "NovaChat";

  const modelConfig = AVAILABLE_MODELS.find((item) => item.id === model);
  const requestPayload = {
    model,
    messages: openRouterMessages,
    max_tokens: 2000,
    stream: false,
    ...(modelConfig?.supportsReasoning
      ? { reasoning: { effort: "medium" } }
      : {}),
  };

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": siteUrl,
        "X-Title": siteName,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestPayload),
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => null);
      const errorMessage =
        errorBody?.error?.message ||
        errorBody?.error ||
        msg.status[response.status] ||
        response.statusText ||
        msg.serverError;

      return NextResponse.json(
        {
          error: `OpenRouter (${response.status}): ${errorMessage}`,
          code: errorBody?.error?.code ?? response.status,
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    const aiReply = data?.choices?.[0]?.message?.content;

    if (!aiReply) {
      return NextResponse.json({ error: msg.invalidResponse }, { status: 502 });
    }

    const usage = data?.usage ?? null;
    const totalTokens =
      typeof usage?.total_tokens === "number" ? usage.total_tokens : null;

    let finalTitle = fallbackTitle;
    if (isNewSession && message) {
      const generated = await generateAiTitle({
        apiKey,
        siteUrl,
        siteName,
        model,
        userMessage: message,
        aiReply,
      });
      if (generated) {
        finalTitle = generated;
      }
    }

    let persisted = false;
    const activeSessionId = sessionId || uuidv4();

    if (user && supabase && message) {
      const now = new Date().toISOString();
      let sessionReady = false;

      if (!isNewSession) {
        const { data: updatedRows, error: updateError } = await supabase
          .from("chat_sessions")
          .update({ model, updated_at: now })
          .eq("id", activeSessionId)
          .select("id, title");

        if (!updateError && updatedRows && updatedRows.length > 0) {
          sessionReady = true;
          finalTitle = updatedRows[0].title || finalTitle;
        }
      }

      if (!sessionReady) {
        const { error: upsertError } = await supabase
          .from("chat_sessions")
          .upsert(
            {
              id: activeSessionId,
              user_id: user.id,
              title: finalTitle,
              model,
              updated_at: now,
            },
            { onConflict: "id" }
          );

        if (upsertError) {
          console.error("Supabase session upsert warning:", upsertError.message);
        } else {
          sessionReady = true;
        }
      }

      if (sessionReady) {
        const userTime = new Date();
        const assistantTime = new Date(userTime.getTime() + 1);

        const rowsWithTokens = [
          {
            id: uuidv4(),
            session_id: activeSessionId,
            role: "user",
            content: message,
            model: null,
            total_tokens: null,
            created_at: userTime.toISOString(),
          },
          {
            id: uuidv4(),
            session_id: activeSessionId,
            role: "assistant",
            content: aiReply,
            model: data?.model || model,
            total_tokens: totalTokens,
            created_at: assistantTime.toISOString(),
          },
        ];

        let { error: dbError } = await supabase
          .from("chat_messages")
          .insert(rowsWithTokens);

        if (dbError && dbError.message?.includes("total_tokens")) {
          const fallbackRows = rowsWithTokens.map(
            ({ total_tokens: _ignored, ...rest }) => rest
          );
          const retry = await supabase
            .from("chat_messages")
            .insert(fallbackRows);
          dbError = retry.error;
        }

        if (dbError) {
          console.error("Supabase message insert warning:", dbError.message);
        } else {
          persisted = true;
        }
      }
    }

    return NextResponse.json(
      {
        reply: aiReply,
        model: data?.model || model,
        usage,
        sessionId: activeSessionId,
        sessionTitle: finalTitle,
        persisted,
      },
      {
        headers: {
          "X-RateLimit-Limit": String(rateResult.limit),
          "X-RateLimit-Remaining": String(rateResult.remaining),
        },
      }
    );
  } catch (error) {
    console.error("Chatbot route error:", error);
    return NextResponse.json(
      {
        error: msg.serverError,
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
