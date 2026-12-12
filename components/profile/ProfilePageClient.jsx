"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  KeyRoundIcon,
  LockIcon,
  LogInIcon,
  LogOutIcon,
  MailIcon,
  UserIcon,
} from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { AVAILABLE_MODELS, DEFAULT_MODEL } from "@/lib/models";
import { useAuthStore } from "@/stores/useAuthStore";
import { useLocaleStore } from "@/stores/useLocaleStore";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { LanguageToggle } from "@/components/chat/LanguageToggle";
import { ThemeToggle } from "@/components/chat/ThemeToggle";

const PROFILE_COPY = {
  id: {
    backToChat: "Kembali ke Chat",
    title: "Pengaturan Profil",
    subtitle: "Kelola identitas akun, model default, dan keamanan kata sandi.",
    notLoggedInTitle: "Anda belum masuk",
    notLoggedInDesc:
      "Masuk terlebih dahulu melalui halaman /auth untuk mengatur profil dan preferensi akun.",
    goToAuth: "Masuk / Daftar",
    profileCardTitle: "Informasi Profil",
    profileCardDesc: "Perubahan disimpan ke metadata akun Supabase Anda.",
    fullName: "Nama Tampilan",
    email: "Email Akun",
    bio: "Bio Singkat",
    bioPlaceholder:
      "Ceritakan sedikit tentang Anda atau gaya jawaban AI yang disukai...",
    preferredModel: "Model AI Default",
    saveProfile: "Simpan Profil",
    securityCardTitle: "Keamanan & Kata Sandi",
    securityCardDesc: "Perbarui kata sandi akun NovaChat Anda.",
    newPassword: "Kata Sandi Baru",
    confirmPassword: "Konfirmasi Kata Sandi",
    updatePassword: "Ubah Kata Sandi",
    signOut: "Keluar dari Akun",
  },
  en: {
    backToChat: "Back to Chat",
    title: "Profile Settings",
    subtitle:
      "Manage your account details, default AI model, and password security.",
    notLoggedInTitle: "You are not signed in",
    notLoggedInDesc:
      "Please sign in at /auth first to manage your profile and preferences.",
    goToAuth: "Sign In / Register",
    profileCardTitle: "Profile Information",
    profileCardDesc: "Changes are saved to your Supabase account metadata.",
    fullName: "Display Name",
    email: "Account Email",
    bio: "Short Bio",
    bioPlaceholder:
      "Tell us a little about yourself or your preferred AI style...",
    preferredModel: "Default AI Model",
    saveProfile: "Save Profile",
    securityCardTitle: "Security & Password",
    securityCardDesc: "Update your NovaChat account password.",
    newPassword: "New Password",
    confirmPassword: "Confirm Password",
    updatePassword: "Update Password",
    signOut: "Sign Out",
  },
  ja: {
    backToChat: "チャットに戻る",
    title: "プロフィール設定",
    subtitle: "アカウント情報、デフォルトの AI モデル、パスワードを管理します。",
    notLoggedInTitle: "ログインしていません",
    notLoggedInDesc:
      "プロフィール設定を行うには、先に /auth ページからログインしてください。",
    goToAuth: "ログイン / 新規登録",
    profileCardTitle: "プロフィール情報",
    profileCardDesc: "変更内容は Supabase アカウントのメタデータに保存されます。",
    fullName: "表示名",
    email: "メールアドレス",
    bio: "自己紹介",
    bioPlaceholder: "自己紹介や希望する AI の回答スタイルを入力...",
    preferredModel: "デフォルト AI モデル",
    saveProfile: "プロフィールを保存",
    securityCardTitle: "セキュリティとパスワード",
    securityCardDesc: "NovaChat アカウントのパスワードを更新します。",
    newPassword: "新しいパスワード",
    confirmPassword: "パスワードの確認",
    updatePassword: "パスワードを変更",
    signOut: "ログアウト",
  },
};

function ProfileForms({ user, copy, t }) {
  const router = useRouter();
  const isSubmitting = useAuthStore((state) => state.isSubmitting);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const updatePassword = useAuthStore((state) => state.updatePassword);
  const signOut = useAuthStore((state) => state.signOut);

  const initialModel = user.user_metadata?.preferred_model;
  const [fullName, setFullName] = React.useState(
    () => user.user_metadata?.full_name || ""
  );
  const [bio, setBio] = React.useState(() => user.user_metadata?.bio || "");
  const [preferredModel, setPreferredModel] = React.useState(() =>
    initialModel && AVAILABLE_MODELS.some((m) => m.id === initialModel)
      ? initialModel
      : DEFAULT_MODEL
  );
  const [profileError, setProfileError] = React.useState("");

  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [passwordError, setPasswordError] = React.useState("");

  async function handleProfileSubmit(event) {
    event.preventDefault();
    setProfileError("");
    const result = await updateProfile({ fullName, bio, preferredModel });
    if (!result.ok) {
      setProfileError(result.error || t.profileUpdateFailed);
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setPasswordError("");

    if (newPassword.length < 6) {
      setPasswordError(t.authPasswordMin);
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(t.passwordConfirmMismatch);
      return;
    }

    const result = await updatePassword(newPassword);
    if (!result.ok) {
      setPasswordError(result.error || t.passwordUpdateFailed);
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
  }

  async function handleSignOut() {
    await signOut();
    router.replace("/");
  }

  const initials = (fullName || user.email || "U").slice(0, 2).toUpperCase();

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">{copy.title}</h1>
        <p className="text-sm text-muted-foreground">{copy.subtitle}</p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 border-b">
          <div className="flex items-center gap-3">
            <Avatar size="lg">
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-0.5">
              <CardTitle>{fullName || user.email}</CardTitle>
              <CardDescription className="flex items-center gap-1.5">
                <MailIcon className="size-3.5" aria-hidden="true" />
                <span>{user.email}</span>
              </CardDescription>
            </div>
          </div>
          <Badge variant="secondary">Active</Badge>
        </CardHeader>

        <form onSubmit={handleProfileSubmit}>
          <CardContent className="pt-4">
            <FieldGroup className="gap-4">
              <Field>
                <FieldLabel htmlFor="profile-name">
                  <UserIcon className="size-3.5" aria-hidden="true" />
                  {copy.fullName}
                </FieldLabel>
                <Input
                  id="profile-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama Anda"
                  disabled={isSubmitting}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="profile-email">{copy.email}</FieldLabel>
                <Input
                  id="profile-email"
                  value={user.email || ""}
                  disabled
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="profile-bio">{copy.bio}</FieldLabel>
                <Textarea
                  id="profile-bio"
                  rows={3}
                  maxLength={240}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={copy.bioPlaceholder}
                  disabled={isSubmitting}
                />
                <FieldDescription>{bio.length}/240</FieldDescription>
              </Field>

              <Field>
                <FieldLabel htmlFor="profile-model">
                  {copy.preferredModel}
                </FieldLabel>
                <Select
                  value={preferredModel}
                  onValueChange={setPreferredModel}
                  disabled={isSubmitting}
                >
                  <SelectTrigger id="profile-model" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {AVAILABLE_MODELS.map((model) => (
                        <SelectItem key={model.id} value={model.id}>
                          {model.label} ({model.provider})
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              {profileError && <FieldError>{profileError}</FieldError>}
            </FieldGroup>
          </CardContent>

          <CardFooter className="mt-4 justify-end">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner data-icon="inline-start" />}
              {copy.saveProfile}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2">
            <KeyRoundIcon className="size-4" aria-hidden="true" />
            {copy.securityCardTitle}
          </CardTitle>
          <CardDescription>{copy.securityCardDesc}</CardDescription>
        </CardHeader>

        <form onSubmit={handlePasswordSubmit}>
          <CardContent className="pt-4">
            <FieldGroup className="gap-4">
              <Field data-invalid={Boolean(passwordError) || undefined}>
                <FieldLabel htmlFor="new-password">
                  {copy.newPassword}
                </FieldLabel>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  disabled={isSubmitting}
                  aria-invalid={Boolean(passwordError) || undefined}
                />
              </Field>

              <Field data-invalid={Boolean(passwordError) || undefined}>
                <FieldLabel htmlFor="confirm-password">
                  {copy.confirmPassword}
                </FieldLabel>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  disabled={isSubmitting}
                  aria-invalid={Boolean(passwordError) || undefined}
                />
                {passwordError && <FieldError>{passwordError}</FieldError>}
              </Field>
            </FieldGroup>
          </CardContent>

          <CardFooter className="mt-4 justify-between">
            <Button
              type="button"
              variant="destructive"
              disabled={isSubmitting}
              onClick={handleSignOut}
            >
              <LogOutIcon data-icon="inline-start" />
              {copy.signOut}
            </Button>

            <Button type="submit" variant="outline" disabled={isSubmitting}>
              {copy.updatePassword}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </>
  );
}

export function ProfilePageClient() {
  const locale = useLocaleStore((state) => state.locale);
  const copy = PROFILE_COPY[locale] || PROFILE_COPY.id;
  const t = getDictionary(locale);

  const user = useAuthStore((state) => state.user);
  const isAuthReady = useAuthStore((state) => state.isAuthReady);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="border-b bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/">
              <ArrowLeftIcon data-icon="inline-start" />
              {copy.backToChat}
            </Link>
          </Button>

          <div className="flex items-center gap-1">
            <ThemeToggle />
            <LanguageToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        {!isAuthReady ? (
          <div className="flex flex-1 items-center justify-center">
            <Spinner />
          </div>
        ) : !user ? (
          <Empty className="border bg-card/50">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <LockIcon />
              </EmptyMedia>
              <EmptyTitle>{copy.notLoggedInTitle}</EmptyTitle>
              <EmptyDescription>{copy.notLoggedInDesc}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild>
                <Link href="/auth">
                  <LogInIcon data-icon="inline-start" />
                  {copy.goToAuth}
                </Link>
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <ProfileForms key={user.id} user={user} copy={copy} t={t} />
        )}
      </main>
    </div>
  );
}
