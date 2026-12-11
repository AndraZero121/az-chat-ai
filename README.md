# NovaChat

Aplikasi AI Chat modern berbasis **Next.js 16 (App Router)**, **Tailwind CSS v4**, **shadcn/ui**, **OpenRouter**, dan **Supabase Auth + PostgreSQL RLS**.

> Created by [AndraZero121](https://andrazero121.my.id) · Repository: [github.com/AndraZero121/az-chat-ai](https://github.com/AndraZero121/az-chat-ai)

## Fitur Utama

- **Antarmuka Chat Langsung di `/`**: Menggunakan primitif chat `shadcn/ui` (`MessageScroller`, `Message`, `Bubble`, `CodeBlock` dengan syntax highlighting `shiki`, dan `Sidebar`).
- **Composer Oval Modern**: Dilengkapi tombol lampiran (`+` Coming Soon), input otomatis membesar, pemilih model di kanan samping kiri tombol **Send**, serta dukungan shortcut `Enter` / `Shift+Enter`.
- **Multi-Model OpenRouter**: Default menggunakan `meta/muse-ember-1.1:free` (dengan `max_tokens: 2000` dan `reasoning: { effort: "medium" }`), serta pilihan model lain seperti `openai/gpt-4o`, `openai/gpt-4o-mini`, `anthropic/claude-3.5-sonnet`, `google/gemini-2.5-flash`, dan `deepseek/deepseek-chat`.
- **Mode Tamu & Batas 2 Chat**: Pengguna tamu dapat mencoba hingga **2 pesan** sebelum diarahkan masuk/daftar untuk melanjutkan percakapan.
- **Autentikasi & Riwayat Khusus Pengguna Login**:
  - Login / daftar akun Email & Kata Sandi melalui **Supabase Auth** (opsi Google & GitHub OAuth berstatus *Coming Soon*).
  - Riwayat obrolan di sidebar kiri hanya tersedia dan tersinkron ke Supabase untuk pengguna yang sudah login, dengan isolasi data ketat per `user_id` lewat **Row Level Security (RLS)**.
- **Proteksi API**: *Sliding-window rate limiting* (`12 req/menit` untuk tamu, `30 req/menit` untuk akun terautentikasi) dan batas panjang input `4000` karakter.
- **Tema Terang / Gelap / Sistem**: Pengalih tema anti-flash dengan dukungan `prefers-color-scheme`.

## Tech Stack

- **Framework**: Next.js 16 (`App Router`, Turbopack), React 19
- **Styling & UI**: Tailwind CSS v4, `shadcn/ui` (`radix-nova`), Lucide Icons, Framer Motion, Lenis, Sonner, Shiki
- **State Management**: Zustand
- **AI Provider**: OpenRouter Chat Completions API
- **Database & Auth**: Supabase (`@supabase/supabase-js`)

## Persiapan & Instalasi

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/AndraZero121/az-chat-ai.git
cd az-chat-ai
bun install
```

### 2. Konfigurasi Environment

Salin `.env.example` menjadi `.env.local` lalu isi variabel yang dibutuhkan:

```bash
cp .env.example .env.local
```

```env
# OpenRouter API Key (server-side only)
OPENROUTER_API_KEY=your_openrouter_api_key_here
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SITE_NAME=NovaChat

# Supabase (opsional untuk mode tamu, wajib untuk login & riwayat cloud)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_or_anon_key
```

### 3. Setup Database & Auth di Supabase

1. Buka **Supabase Dashboard → SQL Editor** dan jalankan seluruh isi file [`supabase/schema.sql`](./supabase/schema.sql) untuk membuat tabel `chat_sessions`, `chat_messages`, trigger `updated_at`, serta policy RLS per `auth.uid()`.
2. Pastikan **Email Provider** aktif di **Authentication → Providers**.

### 4. Jalankan Server Development

```bash
bun run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

## Deploy ke Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAndraZero121%2Faz-chat-ai&env=OPENROUTER_API_KEY,NEXT_PUBLIC_SITE_NAME,NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY&project-name=novachat&repository-name=az-chat-ai)

1. Buka [Vercel Dashboard](https://vercel.com/new) dan pilih **Import Git Repository** dari `https://github.com/AndraZero121/az-chat-ai` (atau klik tombol **Deploy with Vercel** di atas).
2. Pastikan **Framework Preset** terdeteksi sebagai **Next.js**.
3. Tambahkan **Environment Variables** berikut di pengaturan proyek Vercel:
   - `OPENROUTER_API_KEY` (wajib)
   - `NEXT_PUBLIC_SITE_NAME` (`NovaChat`)
   - `NEXT_PUBLIC_SITE_URL` (opsional, misalnya URL domain produksi Vercel Anda)
   - `NEXT_PUBLIC_SUPABASE_URL` (wajib jika memakai login & riwayat cloud)
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (atau `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
4. Klik **Deploy**.

## Skrip Tersedia

| Perintah | Deskripsi |
| --- | --- |
| `bun run dev` | Menjalankan server development Next.js dengan Turbopack |
| `bun run build` | Membangun aplikasi untuk produksi |
| `bun run start` | Menjalankan hasil build produksi |
| `bun run lint` | Menjalankan ESLint pada seluruh proyek |

## Struktur Utama Proyek

```text
app/
├── api/
│   ├── chatbot/route.js        # Endpoint OpenRouter + rate limiter + simpan pesan
│   └── sessions/
│       ├── route.js            # GET / POST daftar sesi chat pengguna
│       └── [id]/route.js       # GET / DELETE pesan sesi chat
├── globals.css                 # Konfigurasi Tailwind v4 & token tema
├── layout.js                   # Root layout, font Geist, skrip tema, providers
└── page.js                     # Halaman utama chat (/)
components/
├── chat/                       # AppSidebar, AuthDialog, ChatInterface, MessageRow, dll.
├── providers/                  # MotionConfig, ReactLenis, TooltipProvider, Toaster
└── ui/                         # Komponen shadcn/ui
lib/
├── models.js                   # Daftar model OpenRouter & default model
├── rateLimit.js                # Rate limiter sliding-window
└── supabase.js                 # Client & verifikasi JWT Supabase
stores/
├── useAuthStore.js             # State autentikasi Supabase & modal login
└── useChatStore.js             # State percakapan, riwayat sesi, & batas tamu
supabase/
└── schema.sql                  # Skema tabel & policy RLS Supabase
```
