import { Suspense } from "react";
import { AuthPageClient } from "@/components/auth/AuthPageClient";

export const metadata = {
  title: "Masuk & Daftar",
  description: "Masuk atau buat akun NovaChat untuk menyimpan riwayat percakapan.",
};

export default function AuthPage() {
  return (
    <Suspense fallback={null}>
      <AuthPageClient />
    </Suspense>
  );
}
