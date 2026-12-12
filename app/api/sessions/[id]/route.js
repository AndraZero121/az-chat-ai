import { NextResponse } from "next/server";
import {
  getAuthenticatedSupabase,
  isSupabaseConfigured,
} from "@/lib/supabase";

const MESSAGE_PAGE_LIMIT = 200;

export async function GET(request, { params }) {
  const { id } = await params;

  if (!isSupabaseConfigured) {
    return NextResponse.json({
      configured: false,
      authenticated: false,
      messages: [],
    });
  }

  const { user, supabase } = await getAuthenticatedSupabase(request);
  if (!user || !supabase) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan untuk memuat riwayat pesan." },
      { status: 401 }
    );
  }

  let { data, error } = await supabase
    .from("chat_messages")
    .select("id, session_id, role, content, model, total_tokens, created_at")
    .eq("session_id", id)
    .order("created_at", { ascending: true })
    .limit(MESSAGE_PAGE_LIMIT);

  if (error && error.message?.includes("total_tokens")) {
    const retry = await supabase
      .from("chat_messages")
      .select("id, session_id, role, content, model, created_at")
      .eq("session_id", id)
      .order("created_at", { ascending: true })
      .limit(MESSAGE_PAGE_LIMIT);
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    console.error("Supabase load messages error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const messages = (data ?? []).map((row) => ({
    id: row.id,
    sessionId: row.session_id,
    role: row.role,
    content: row.content,
    model: row.model,
    totalTokens: row.total_tokens ?? null,
    createdAt: row.created_at,
  }));

  return NextResponse.json({
    configured: true,
    authenticated: true,
    messages,
  });
}

export async function PATCH(request, { params }) {
  const { id } = await params;

  if (!isSupabaseConfigured) {
    return NextResponse.json({
      configured: false,
      authenticated: false,
      session: null,
    });
  }

  const { user, supabase } = await getAuthenticatedSupabase(request);
  if (!user || !supabase) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan untuk mengubah judul sesi." },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const title = typeof body?.title === "string" ? body.title.trim() : "";

  if (!title) {
    return NextResponse.json(
      { error: "Judul percakapan tidak boleh kosong." },
      { status: 400 }
    );
  }

  const safeTitle = title.slice(0, 80);

  const { data, error } = await supabase
    .from("chat_sessions")
    .update({
      title: safeTitle,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id, title, model, created_at, updated_at")
    .single();

  if (error) {
    console.error("Supabase rename session error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    configured: true,
    authenticated: true,
    session: data,
  });
}

export async function DELETE(request, { params }) {
  const { id } = await params;

  if (!isSupabaseConfigured) {
    return NextResponse.json({
      configured: false,
      authenticated: false,
      deleted: false,
    });
  }

  const { user, supabase } = await getAuthenticatedSupabase(request);
  if (!user || !supabase) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan untuk menghapus riwayat pesan." },
      { status: 401 }
    );
  }

  const { error } = await supabase
    .from("chat_sessions")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Supabase delete session error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    configured: true,
    authenticated: true,
    deleted: true,
  });
}
