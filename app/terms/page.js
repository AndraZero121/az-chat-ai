import Link from "next/link";
import { ArrowLeftIcon, ScaleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = {
  title: "Terms & License",
  description: "Syarat Penggunaan dan Lisensi Open Source NovaChat.",
};

export default function TermsAndLicensePage() {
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
            <Link href="/privacy">Privacy Policy</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
        <Card>
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2 text-xl">
              <ScaleIcon className="size-5 text-primary" aria-hidden="true" />
              Terms of Service &amp; MIT License
            </CardTitle>
            <CardDescription>
              NovaChat &middot; Created by AndraZero121
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-5 pt-4 text-sm leading-relaxed text-muted-foreground">
            <section className="flex flex-col gap-1.5">
              <h2 className="text-base font-semibold text-foreground">
                1. Ketentuan Penggunaan
              </h2>
              <p>
                Dengan menggunakan NovaChat, Anda setuju untuk tidak memakai
                layanan ini untuk aktivitas ilegal, spam otomatis, penyalahgunaan
                batas rate limit, atau upaya mengakses data milik pengguna lain.
              </p>
            </section>

            <section className="flex flex-col gap-1.5">
              <h2 className="text-base font-semibold text-foreground">
                2. Batasan Jawaban AI
              </h2>
              <p>
                Jawaban yang dihasilkan oleh model AI (Muse, GPT-4o, 4o-mini)
                bersifat informatif dan dapat mengandung kekeliruan. Selalu
                verifikasi informasi penting secara mandiri sebelum digunakan
                dalam keputusan kritis.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="text-base font-semibold text-foreground">
                3. MIT License
              </h2>
              <pre className="overflow-x-auto rounded-lg border bg-muted/50 p-4 font-mono text-xs leading-relaxed text-foreground">
{`MIT License

Copyright (c) 2026 AndraZero121 (https://andrazero121.my.id)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`}
              </pre>
            </section>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
