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
const GUEST_RATE_LIMIT = 12;
const AUTH_RATE_LIMIT = 30;

function deriveSessionTitle(text) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "Obrolan Baru";
  return cleaned.length > 56 ? `${cleaned.slice(0, 56)}…` : cleaned;
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const { user, supabase } = await getAuthenticatedSupabase(request);

  const rateKey = user ? `user:${user.id}` : `ip:${getClientIp(request)}`;
  const rateLimit = user ? AUTH_RATE_LIMIT : GUEST_RATE_LIMIT;
  const rateResult = checkRateLimit(rateKey, {
    limit: rateLimit,
    windowMs: RATE_WINDOW_MS,
  });

  if (!rateResult.allowed) {
    return NextResponse.json(
      {
        error: `Terlalu banyak permintaan. Coba lagi dalam ${rateResult.resetAfterSeconds} detik.`,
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
  const sessionTitle =
    typeof body?.sessionTitle === "string" && body.sessionTitle.trim()
      ? body.sessionTitle.trim().slice(0, 80)
      : deriveSessionTitle(message);

  if (!message && incomingHistory.length === 0) {
    return NextResponse.json(
      { error: "Pesan tidak boleh kosong." },
      { status: 400 }
    );
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      {
        error: `Pesan terlalu panjang (maksimal ${MAX_MESSAGE_LENGTH} karakter).`,
      },
      { status: 400 }
    );
  }

  const apiKey = process.env.OPENROUTER_API_KEY || process.env.API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "OPENROUTER_API_KEY belum dikonfigurasi di environment (.env.local).",
      },
      { status: 500 }
    );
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
      const statusMessages = {
        400: "Permintaan tidak valid atau parameter tidak didukung model.",
        401: "API key OpenRouter tidak valid atau belum diisi.",
        402: "Saldo/kredit OpenRouter tidak mencukupi.",
        403: "Batas penggunaan tercapai atau akses diblokir.",
        404: "Model tidak ditemukan atau provider sedang tidak tersedia.",
        429: "Terlalu banyak permintaan (rate limit). Coba lagi sebentar.",
        502: "Gagal menghasilkan respons dari provider model.",
      };
      const errorMessage =
        errorBody?.error?.message ||
        errorBody?.error ||
        statusMessages[response.status] ||
        response.statusText ||
        "Permintaan ke OpenRouter gagal.";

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
      return NextResponse.json(
        { error: "Respons tidak valid dari OpenRouter API." },
        { status: 502 }
      );
    }

    let persisted = false;
    const activeSessionId = sessionId || uuidv4();

    if (user && supabase && message) {
      const now = new Date().toISOString();

      const { error: sessionError } = await supabase
        .from("chat_sessions")
        .upsert(
          {
            id: activeSessionId,
            user_id: user.id,
            title: sessionTitle,
            model,
            updated_at: now,
          },
          { onConflict: "id" }
        );

      if (sessionError) {
        console.error("Supabase session upsert warning:", sessionError.message);
      } else {
        const userTime = new Date();
        const assistantTime = new Date(userTime.getTime() + 1);

        const { error: dbError } = await supabase
          .from("chat_messages")
          .insert([
            {
              id: uuidv4(),
              session_id: activeSessionId,
              role: "user",
              content: message,
              model: null,
              created_at: userTime.toISOString(),
            },
            {
              id: uuidv4(),
              session_id: activeSessionId,
              role: "assistant",
              content: aiReply,
              model: data?.model || model,
              created_at: assistantTime.toISOString(),
            },
          ]);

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
        sessionId: activeSessionId,
        sessionTitle,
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
        error: "Terjadi kesalahan pada server saat menghubungi OpenRouter.",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
