import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { DEFAULT_MODEL } from "@/lib/models";
import {
  getAuthenticatedSupabase,
  isSupabaseConfigured,
} from "@/lib/supabase";

export async function GET(request) {
  if (!isSupabaseConfigured) {
    return NextResponse.json({
      configured: false,
      authenticated: false,
      sessions: [],
    });
  }

  const { user, supabase } = await getAuthenticatedSupabase(request);
  if (!user || !supabase) {
    return NextResponse.json({
      configured: true,
      authenticated: false,
      sessions: [],
    });
  }

  const { data, error } = await supabase
    .from("chat_sessions")
    .select("id, title, model, created_at, updated_at")
    .order("updated_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("Supabase list sessions error:", error.message);
    return NextResponse.json(
      {
        configured: true,
        authenticated: true,
        error: error.message,
        sessions: [],
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    configured: true,
    authenticated: true,
    sessions: data ?? [],
  });
}

export async function POST(request) {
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
      { error: "Autentikasi diperlukan untuk membuat sesi Supabase." },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const id = typeof body?.id === "string" && body.id ? body.id : uuidv4();
  const title =
    typeof body?.title === "string" && body.title.trim()
      ? body.title.trim().slice(0, 80)
      : "Obrolan Baru";
  const model =
    typeof body?.model === "string" && body.model ? body.model : DEFAULT_MODEL;

  const { data, error } = await supabase
    .from("chat_sessions")
    .insert([{ id, user_id: user.id, title, model }])
    .select("id, title, model, created_at, updated_at")
    .single();

  if (error) {
    console.error("Supabase create session error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    configured: true,
    authenticated: true,
    session: data,
  });
}
