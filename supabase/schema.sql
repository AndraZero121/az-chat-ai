-- NovaChat Supabase Schema (dengan Supabase Auth & RLS per user_id)
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor

create extension if not exists pgcrypto;

create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default 'Obrolan Baru',
  model text not null default 'meta/muse-ember-1.1:free',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Migrasi aman jika tabel sudah terlanjur dibuat sebelum kolom user_id ada
alter table public.chat_sessions
  add column if not exists user_id uuid default auth.uid() references auth.users(id) on delete cascade;

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.chat_sessions(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  model text,
  total_tokens integer,
  created_at timestamptz not null default now()
);

alter table public.chat_messages
  add column if not exists total_tokens integer;

create index if not exists chat_sessions_user_updated_idx
  on public.chat_sessions (user_id, updated_at desc);

create index if not exists chat_messages_session_created_idx
  on public.chat_messages (session_id, created_at asc);

create or replace function public.touch_chat_session_updated_at()
returns trigger
language plpgsql
as $$
begin
  update public.chat_sessions
  set updated_at = now()
  where id = new.session_id;
  return new;
end;
$$;

drop trigger if exists trg_touch_chat_session on public.chat_messages;
create trigger trg_touch_chat_session
after insert on public.chat_messages
for each row
execute function public.touch_chat_session_updated_at();

-- Row Level Security (RLS): isolasi ketat per pengguna (auth.uid() = user_id)
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;

-- Hapus policy lama yang terbuka untuk anon jika ada
drop policy if exists "Allow anon read chat_sessions" on public.chat_sessions;
drop policy if exists "Allow anon insert chat_sessions" on public.chat_sessions;
drop policy if exists "Allow anon update chat_sessions" on public.chat_sessions;
drop policy if exists "Allow anon delete chat_sessions" on public.chat_sessions;
drop policy if exists "Allow anon read chat_messages" on public.chat_messages;
drop policy if exists "Allow anon insert chat_messages" on public.chat_messages;
drop policy if exists "Allow anon delete chat_messages" on public.chat_messages;

-- Policy chat_sessions khusus pemilik sesi
drop policy if exists "Users read own chat_sessions" on public.chat_sessions;
create policy "Users read own chat_sessions"
  on public.chat_sessions for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own chat_sessions" on public.chat_sessions;
create policy "Users insert own chat_sessions"
  on public.chat_sessions for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own chat_sessions" on public.chat_sessions;
create policy "Users update own chat_sessions"
  on public.chat_sessions for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own chat_sessions" on public.chat_sessions;
create policy "Users delete own chat_sessions"
  on public.chat_sessions for delete
  to authenticated
  using (auth.uid() = user_id);

-- Policy chat_messages mengikuti kepemilikan chat_sessions
drop policy if exists "Users read own chat_messages" on public.chat_messages;
create policy "Users read own chat_messages"
  on public.chat_messages for select
  to authenticated
  using (
    exists (
      select 1
      from public.chat_sessions s
      where s.id = chat_messages.session_id
        and s.user_id = auth.uid()
    )
  );

drop policy if exists "Users insert own chat_messages" on public.chat_messages;
create policy "Users insert own chat_messages"
  on public.chat_messages for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.chat_sessions s
      where s.id = chat_messages.session_id
        and s.user_id = auth.uid()
    )
  );

drop policy if exists "Users delete own chat_messages" on public.chat_messages;
create policy "Users delete own chat_messages"
  on public.chat_messages for delete
  to authenticated
  using (
    exists (
      select 1
      from public.chat_sessions s
      where s.id = chat_messages.session_id
        and s.user_id = auth.uid()
    )
  );
