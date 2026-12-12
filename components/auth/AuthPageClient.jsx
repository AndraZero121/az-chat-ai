"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  InfoIcon,
  LockIcon,
  MailIcon,
  SparklesIcon,
  UserIcon,
} from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { useAuthStore } from "@/stores/useAuthStore";
import { useLocaleStore } from "@/stores/useLocaleStore";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { BrandIconLinks, GitHubMark } from "@/components/chat/BrandIconLinks";
import { LanguageToggle } from "@/components/chat/LanguageToggle";
import { ThemeToggle } from "@/components/chat/ThemeToggle";

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
      <path
        fill="currentColor"
        d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
      />
    </svg>
  );
}

const AUTH_COPY = {
  id: {
    backToChat: "Kembali ke Chat",
    showcaseTitle: "Ruang kerja AI yang tenang, cepat, dan privat.",
    showcaseDesc:
      "Dirancang untuk percakapan fokus dengan penyimpanan cloud terisolasi dan dukungan multi-model.",
    points: [
      "Riwayat chat tersinkron aman per akun",
      "Judul percakapan otomatis oleh AI",
      "Akses ke Muse, GPT-4o, dan 4o-mini",
    ],
    loginHeadline: "Selamat datang kembali",
    loginSub: "Masuk untuk melanjutkan percakapan Anda.",
    registerHeadline: "Buat akun baru",
    registerSub: "Gratis untuk menyimpan riwayat dan profil Anda.",
    limitTitle: "Batas 2 chat tamu tercapai",
    limitDesc:
      "Masuk atau buat akun gratis untuk melanjutkan obrolan dan membuka riwayat.",
    supabaseMissingTitle: "Supabase belum dikonfigurasi",
    supabaseMissingDesc:
      "Tambahkan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY di .env.local.",
    loginTab: "Masuk",
    registerTab: "Daftar",
    nameLabel: "Nama Tampilan",
    namePlaceholder: "Nama Anda (opsional)",
    emailLabel: "Email",
    passwordLabel: "Kata Sandi",
    passwordPlaceholder: "Minimal 6 karakter",
    passwordHint: "Gunakan minimal 6 karakter untuk keamanan akun.",
    loginBtn: "Masuk ke NovaChat",
    registerBtn: "Buat Akun Sekarang",
    orWith: "Atau lanjutkan dengan",
    switchToRegisterPrompt: "Belum punya akun?",
    switchToRegisterAction: "Daftar gratis",
    switchToLoginPrompt: "Sudah punya akun?",
    switchToLoginAction: "Masuk di sini",
    confirmTitle: "Cek email Anda untuk verifikasi",
    confirmDesc:
      "Kami telah mengirim tautan konfirmasi ke {email}. Klik tautan tersebut lalu masuk.",
    resendBtn: "Kirim ulang email verifikasi",
    agreePrefix: "Dengan melanjutkan, Anda menyetujui",
    andText: "dan",
  },
  en: {
    backToChat: "Back to Chat",
    showcaseTitle: "A calm, fast, and private AI workspace.",
    showcaseDesc:
      "Designed for focused conversations with isolated cloud history and multi-model support.",
    points: [
      "Private chat history synced per account",
      "AI-generated titles with custom rename",
      "Access to Muse, GPT-4o, and 4o-mini",
    ],
    loginHeadline: "Welcome back",
    loginSub: "Sign in to continue your conversations.",
    registerHeadline: "Create your account",
    registerSub: "Free to sync your chat history and profile.",
    limitTitle: "2-chat guest limit reached",
    limitDesc:
      "Sign in or create a free account to continue chatting and unlock history.",
    supabaseMissingTitle: "Supabase is not configured",
    supabaseMissingDesc:
      "Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local.",
    loginTab: "Sign In",
    registerTab: "Register",
    nameLabel: "Display Name",
    namePlaceholder: "Your name (optional)",
    emailLabel: "Email",
    passwordLabel: "Password",
    passwordPlaceholder: "At least 6 characters",
    passwordHint: "Use at least 6 characters to keep your account secure.",
    loginBtn: "Sign In to NovaChat",
    registerBtn: "Create Free Account",
    orWith: "Or continue with",
    switchToRegisterPrompt: "Don't have an account?",
    switchToRegisterAction: "Register free",
    switchToLoginPrompt: "Already have an account?",
    switchToLoginAction: "Sign in",
    confirmTitle: "Check your email to verify",
    confirmDesc:
      "We sent a confirmation link to {email}. Open the link first, then sign in.",
    resendBtn: "Resend verification email",
    agreePrefix: "By continuing, you agree to our",
    andText: "and",
  },
  ja: {
    backToChat: "チャットに戻る",
    showcaseTitle: "静かで高速、プライベートな AI 空間。",
    showcaseDesc:
      "集中できる会話体験、アカウント別のクラウド履歴保存、マルチモデルに対応。",
    points: [
      "アカウントごとに保護されたチャット履歴",
      "AI による自動タイトル生成",
      "Muse・GPT-4o・4o-mini に対応",
    ],
    loginHeadline: "おかえりなさい",
    loginSub: "ログインして会話を続けましょう。",
    registerHeadline: "アカウントを作成",
    registerSub: "無料でチャット履歴とプロフィールを保存できます。",
    limitTitle: "ゲスト利用の上限（2回）に達しました",
    limitDesc:
      "会話を続けて履歴を保存するには、ログインまたは無料登録を行ってください。",
    supabaseMissingTitle: "Supabase が未設定です",
    supabaseMissingDesc:
      ".env.local に NEXT_PUBLIC_SUPABASE_URL と NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY を設定してください。",
    loginTab: "ログイン",
    registerTab: "新規登録",
    nameLabel: "表示名",
    namePlaceholder: "お名前（任意）",
    emailLabel: "メールアドレス",
    passwordLabel: "パスワード",
    passwordPlaceholder: "6文字以上",
    passwordHint: "セキュリティのため6文字以上で設定してください。",
    loginBtn: "NovaChat にログイン",
    registerBtn: "無料アカウントを作成",
    orWith: "その他の方法",
    switchToRegisterPrompt: "アカウントをお持ちでないですか？",
    switchToRegisterAction: "新規登録",
    switchToLoginPrompt: "すでにアカウントをお持ちですか？",
    switchToLoginAction: "ログイン",
    confirmTitle: "確認メールをご確認ください",
    confirmDesc:
      "{email} に確認リンクを送信しました。リンクを開いてからログインしてください。",
    resendBtn: "確認メールを再送信",
    agreePrefix: "続行することで、当社の",
    andText: "および",
  },
};

export function AuthPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reason = searchParams.get("reason");
  const urlError =
    searchParams.get("error_description") || searchParams.get("error") || "";

  const locale = useLocaleStore((state) => state.locale);
  const copy = AUTH_COPY[locale] || AUTH_COPY.id;
  const t = getDictionary(locale);

  const [mode, setMode] = React.useState("login");
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [formError, setFormError] = React.useState("");
  const [pendingConfirmationEmail, setPendingConfirmationEmail] =
    React.useState("");
  const [canResendFromError, setCanResendFromError] = React.useState(false);

  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const isAuthReady = useAuthStore((state) => state.isAuthReady);
  const isConfigured = useAuthStore((state) => state.isConfigured);
  const isSubmitting = useAuthStore((state) => state.isSubmitting);
  const signInWithPassword = useAuthStore((state) => state.signInWithPassword);
  const signUp = useAuthStore((state) => state.signUp);
  const resendConfirmation = useAuthStore((state) => state.resendConfirmation);

  React.useEffect(() => {
    if (isAuthReady && user && accessToken) {
      router.replace("/");
    }
  }, [isAuthReady, user, accessToken, router]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setFormError("");
    setCanResendFromError(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    setCanResendFromError(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setFormError(t.authInvalidEmail);
      return;
    }

    if (password.length < 6) {
      setFormError(t.authPasswordMin);
      return;
    }

    const result =
      mode === "login"
        ? await signInWithPassword(trimmedEmail, password)
        : await signUp(trimmedEmail, password, fullName);

    if (!result.ok) {
      setFormError(result.error || t.authFailed);
      setCanResendFromError(Boolean(result.unconfirmed));
      return;
    }

    if (result.needsConfirmation) {
      setPendingConfirmationEmail(result.email || trimmedEmail);
      setPassword("");
      setMode("login");
      return;
    }

    router.replace("/");
  }

  async function handleResend() {
    const targetEmail = pendingConfirmationEmail || email.trim();
    if (!targetEmail || isSubmitting) return;
    await resendConfirmation(targetEmail);
  }

  return (
    <div className="grid min-h-dvh bg-background text-foreground lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between border-r bg-muted/20 p-12 lg:flex">
        <div className="flex items-center gap-3">
          <Image
            src="/nova.jpeg"
            alt="NovaChat"
            width={36}
            height={36}
            className="size-9 rounded-xl object-cover ring-1 ring-border"
          />
          <span className="text-sm font-semibold tracking-tight">NovaChat</span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="flex max-w-sm flex-col gap-6"
        >
          <div className="flex flex-col gap-3">
            <h2 className="text-3xl leading-tight font-semibold tracking-tight text-balance">
              {copy.showcaseTitle}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {copy.showcaseDesc}
            </p>
          </div>

          <ul className="flex flex-col gap-2.5 border-t pt-6 text-xs text-muted-foreground">
            {copy.points.map((point) => (
              <li key={point} className="flex items-center gap-2.5">
                <CheckIcon
                  className="size-3.5 shrink-0 text-foreground"
                  aria-hidden="true"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        <BrandIconLinks />
      </aside>

      <div className="flex flex-col justify-between px-4 py-5 sm:px-8 sm:py-6">
        <header className="flex items-center justify-between">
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
        </header>

        <main className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-6"
          >
            <div className="flex flex-col gap-1.5">
              <div className="mb-2 flex items-center gap-2.5 lg:hidden">
                <Image
                  src="/nova.jpeg"
                  alt="NovaChat"
                  width={34}
                  height={34}
                  className="size-8.5 rounded-xl object-cover ring-1 ring-border"
                />
                <span className="text-sm font-semibold tracking-tight">
                  NovaChat
                </span>
              </div>

              <h1 className="text-2xl font-semibold tracking-tight">
                {mode === "login" ? copy.loginHeadline : copy.registerHeadline}
              </h1>
              <p className="text-sm text-muted-foreground">
                {mode === "login" ? copy.loginSub : copy.registerSub}
              </p>
            </div>

            {reason === "limit" && (
              <Alert>
                <SparklesIcon />
                <AlertTitle>{copy.limitTitle}</AlertTitle>
                <AlertDescription>{copy.limitDesc}</AlertDescription>
              </Alert>
            )}

            {urlError && (
              <Alert variant="destructive">
                <InfoIcon />
                <AlertTitle>{t.authFailed}</AlertTitle>
                <AlertDescription>{urlError}</AlertDescription>
              </Alert>
            )}

            {pendingConfirmationEmail && (
              <Alert>
                <MailIcon />
                <AlertTitle>{copy.confirmTitle}</AlertTitle>
                <AlertDescription className="flex flex-col gap-2">
                  <span>
                    {copy.confirmDesc.replace(
                      "{email}",
                      pendingConfirmationEmail
                    )}
                  </span>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleResend}
                    className="w-fit text-xs font-medium text-foreground underline underline-offset-4 hover:opacity-80 disabled:opacity-50"
                  >
                    {copy.resendBtn}
                  </button>
                </AlertDescription>
              </Alert>
            )}

            {!isConfigured ? (
              <Alert>
                <InfoIcon />
                <AlertTitle>{copy.supabaseMissingTitle}</AlertTitle>
                <AlertDescription>{copy.supabaseMissingDesc}</AlertDescription>
              </Alert>
            ) : (
              <form onSubmit={handleSubmit}>
                <FieldGroup className="gap-4">
                      <AnimatePresence initial={false}>
                        {mode === "register" && (
                          <motion.div
                            key="name-field"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <Field>
                              <FieldLabel htmlFor="auth-fullname">
                                {copy.nameLabel}
                              </FieldLabel>
                              <InputGroup className="h-10 rounded-xl">
                                <InputGroupAddon align="inline-start">
                                  <UserIcon />
                                </InputGroupAddon>
                                <InputGroupInput
                                  id="auth-fullname"
                                  type="text"
                                  autoComplete="name"
                                  placeholder={copy.namePlaceholder}
                                  value={fullName}
                                  onChange={(e) => setFullName(e.target.value)}
                                  disabled={isSubmitting}
                                />
                              </InputGroup>
                            </Field>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <Field data-invalid={Boolean(formError) || undefined}>
                        <FieldLabel htmlFor="auth-email">
                          {copy.emailLabel}
                        </FieldLabel>
                        <InputGroup className="h-10 rounded-xl">
                          <InputGroupAddon align="inline-start">
                            <MailIcon />
                          </InputGroupAddon>
                          <InputGroupInput
                            id="auth-email"
                            type="email"
                            autoComplete="email"
                            placeholder="nama@contoh.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={isSubmitting}
                            aria-invalid={Boolean(formError) || undefined}
                            required
                          />
                        </InputGroup>
                      </Field>

                      <Field data-invalid={Boolean(formError) || undefined}>
                        <FieldLabel htmlFor="auth-password">
                          {copy.passwordLabel}
                        </FieldLabel>
                        <InputGroup className="h-10 rounded-xl">
                          <InputGroupAddon align="inline-start">
                            <LockIcon />
                          </InputGroupAddon>
                          <InputGroupInput
                            id="auth-password"
                            type={showPassword ? "text" : "password"}
                            autoComplete={
                              mode === "login"
                                ? "current-password"
                                : "new-password"
                            }
                            placeholder={copy.passwordPlaceholder}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={isSubmitting}
                            aria-invalid={Boolean(formError) || undefined}
                            required
                          />
                          <InputGroupAddon align="inline-end">
                            <InputGroupButton
                              size="icon-xs"
                              onClick={() => setShowPassword((prev) => !prev)}
                              aria-label={
                                showPassword ? "Hide password" : "Show password"
                              }
                            >
                              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                            </InputGroupButton>
                          </InputGroupAddon>
                        </InputGroup>
                        {mode === "register" && (
                          <FieldDescription>
                            {copy.passwordHint}
                          </FieldDescription>
                        )}
                        {formError && (
                          <div className="flex flex-col gap-1.5">
                            <FieldError>{formError}</FieldError>
                            {canResendFromError && (
                              <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={handleResend}
                                className="w-fit text-xs font-medium text-foreground underline underline-offset-4 hover:opacity-80 disabled:opacity-50"
                              >
                                {copy.resendBtn}
                              </button>
                            )}
                          </div>
                        )}
                      </Field>

                      <motion.div
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.985 }}
                        className="pt-1"
                      >
                        <Button
                          type="submit"
                          size="lg"
                          disabled={isSubmitting}
                          className="h-11 w-full rounded-full font-medium shadow-xs"
                        >
                          {isSubmitting && <Spinner data-icon="inline-start" />}
                          <span>
                            {mode === "login"
                              ? copy.loginBtn
                              : copy.registerBtn}
                          </span>
                          {!isSubmitting && (
                            <ArrowRightIcon data-icon="inline-end" />
                          )}
                        </Button>
                      </motion.div>

                      <FieldSeparator>{copy.orWith}</FieldSeparator>

                      <div className="grid grid-cols-2 gap-2.5">
                        <Button
                          type="button"
                          variant="outline"
                          disabled
                          className="h-10 justify-between rounded-xl px-3"
                        >
                          <span className="flex items-center gap-2 text-xs font-medium">
                            <GoogleGlyph />
                            <span>Google</span>
                          </span>
                          <span className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                            Soon
                          </span>
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          disabled
                          className="h-10 justify-between rounded-xl px-3"
                        >
                          <span className="flex items-center gap-2 text-xs font-medium">
                            <GitHubMark />
                            <span>GitHub</span>
                          </span>
                          <span className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                            Soon
                          </span>
                        </Button>
                      </div>

                      <p className="pt-1 text-center text-xs text-muted-foreground">
                        {mode === "login"
                          ? copy.switchToRegisterPrompt
                          : copy.switchToLoginPrompt}{" "}
                        <button
                          type="button"
                          onClick={() =>
                            switchMode(mode === "login" ? "register" : "login")
                          }
                          className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
                        >
                          {mode === "login"
                            ? copy.switchToRegisterAction
                            : copy.switchToLoginAction}
                        </button>
                      </p>
                    </FieldGroup>
                  </form>
            )}
          </motion.div>
        </main>

        <footer className="text-center text-xs text-muted-foreground">
          <p>
            {copy.agreePrefix}{" "}
            <Link
              href="/privacy"
              className="underline underline-offset-4 hover:text-foreground"
            >
              Privacy Policy
            </Link>{" "}
            {copy.andText}{" "}
            <Link
              href="/terms"
              className="underline underline-offset-4 hover:text-foreground"
            >
              Terms &amp; License
            </Link>
            .
          </p>
        </footer>
      </div>
    </div>
  );
}
