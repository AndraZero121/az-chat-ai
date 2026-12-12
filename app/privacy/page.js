import Link from "next/link";
import { ArrowLeftIcon, ShieldCheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = {
  title: "Privacy Policy",
  description: "Kebijakan Privasi layanan NovaChat.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="border-b bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/">
              <ArrowLeftIcon data-icon="inline-start" />
              Kembali ke NovaChat
            </Link>
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/terms">Terms &amp; License</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2 text-xl">
              <ShieldCheckIcon className="size-5 text-primary" aria-hidden="true" />
              Privacy Policy — NovaChat
            </CardTitle>
            <CardDescription>
              Pembaruan terakhir: 12 Desember 2026 &middot; Pengelola: AndraZero121
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-5 pt-4 text-sm leading-relaxed text-muted-foreground">
            <section className="flex flex-col gap-1.5">
              <h2 className="text-base font-semibold text-foreground">
                1. Data yang Kami Kumpulkan
              </h2>
              <p>
                Saat Anda mendaftar atau masuk menggunakan Supabase Auth, kami
                menyimpan informasi dasar akun seperti alamat email serta metadata
                profil opsional (nama tampilan, bio singkat, dan preferensi
                model AI). Percakapan yang Anda kirim saat login disimpan pada
                database Supabase yang terisolasi dengan Row Level Security
                (RLS) berdasarkan ID akun Anda.
              </p>
            </section>

            <section className="flex flex-col gap-1.5">
              <h2 className="text-base font-semibold text-foreground">
                2. Mode Tamu
              </h2>
              <p>
                Pengguna tamu dapat mengirim maksimal 2 pesan setiap 24 jam
                tanpa akun. Riwayat percakapan tamu tidak disimpan di database
                server, dan penghitung batas pesan tamu beserta waktu reset
                disimpan secara lokal di browser Anda.
              </p>
            </section>

            <section className="flex flex-col gap-1.5">
              <h2 className="text-base font-semibold text-foreground">
                3. Pemrosesan AI Pihak Ketiga
              </h2>
              <p>
                Teks percakapan diteruskan ke layanan OpenRouter untuk diproses
                oleh model AI yang Anda pilih (Muse, GPT-4o, atau 4o-mini).
                Mohon jangan mengirimkan data sensitif, rahasia perusahaan, atau
                informasi pribadi yang bersifat rahasia ke dalam percakapan AI.
              </p>
            </section>

            <section className="flex flex-col gap-1.5">
              <h2 className="text-base font-semibold text-foreground">
                4. Penghapusan Data &amp; Kontak
              </h2>
              <p>
                Anda dapat menghapus sesi riwayat percakapan kapan saja langsung
                melalui sidebar NovaChat. Untuk pertanyaan terkait privasi,
                kunjungi{" "}
                <a
                  href="https://andrazero121.my.id"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground underline underline-offset-4"
                >
                  andrazero121.my.id
                </a>{" "}
                atau repositori{" "}
                <a
                  href="https://github.com/AndraZero121/az-chat-ai"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground underline underline-offset-4"
                >
                  github.com/AndraZero121/az-chat-ai
                </a>
                .
              </p>
            </section>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
