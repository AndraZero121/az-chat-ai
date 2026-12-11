"use client";

import * as React from "react";
import {
  BotIcon,
  EyeIcon,
  EyeOffIcon,
  GitBranchIcon,
  InfoIcon,
  LockIcon,
  MailIcon,
  SparklesIcon,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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

export function AuthDialog() {
  const [mode, setMode] = React.useState("login");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [formError, setFormError] = React.useState("");

  const authDialogOpen = useAuthStore((state) => state.authDialogOpen);
  const authReason = useAuthStore((state) => state.authReason);
  const setAuthDialogOpen = useAuthStore((state) => state.setAuthDialogOpen);
  const isConfigured = useAuthStore((state) => state.isConfigured);
  const isSubmitting = useAuthStore((state) => state.isSubmitting);
  const signInWithPassword = useAuthStore((state) => state.signInWithPassword);
  const signUp = useAuthStore((state) => state.signUp);

  function resetForm() {
    setFormError("");
    setPassword("");
    setShowPassword(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setFormError("Masukkan alamat email yang valid.");
      return;
    }

    if (password.length < 6) {
      setFormError("Kata sandi minimal 6 karakter.");
      return;
    }

    const result =
      mode === "login"
        ? await signInWithPassword(trimmedEmail, password)
        : await signUp(trimmedEmail, password);

    if (!result.ok) {
      setFormError(result.error || "Autentikasi gagal.");
      return;
    }

    resetForm();
  }

  return (
    <Dialog
      open={authDialogOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setFormError("");
        setAuthDialogOpen(nextOpen);
      }}
    >
      <DialogContent className="overflow-hidden p-0 sm:max-w-md">
        <div className="border-b bg-muted/40 px-6 pt-6 pb-5">
          <DialogHeader className="gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                <BotIcon className="size-5" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-0.5">
                <DialogTitle className="flex items-center gap-2 text-base">
                  <span>Masuk ke NovaChat</span>
                  <Badge variant="secondary">Gratis</Badge>
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Simpan riwayat percakapan &amp; lanjutkan chat tanpa batas.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        <div className="flex flex-col gap-4 px-6 pb-6 pt-4">
          {authReason === "limit" && (
            <Alert>
              <SparklesIcon />
              <AlertTitle>Batas 2 chat tamu tercapai</AlertTitle>
              <AlertDescription>
                Masuk atau buat akun gratis untuk melanjutkan percakapan dan
                mengakses riwayat chat Anda kapan saja.
              </AlertDescription>
            </Alert>
          )}

          {!isConfigured ? (
            <Alert>
              <InfoIcon />
              <AlertTitle>Supabase belum dikonfigurasi</AlertTitle>
              <AlertDescription>
                Tambahkan <code>NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
                <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (atau{" "}
                <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>) di{" "}
                <code>.env.local</code> untuk mengaktifkan login.
              </AlertDescription>
            </Alert>
          ) : (
            <Tabs
              value={mode}
              onValueChange={(next) => {
                setMode(next);
                setFormError("");
              }}
            >
              <TabsList className="w-full">
                <TabsTrigger value="login">Masuk</TabsTrigger>
                <TabsTrigger value="register">Daftar Akun</TabsTrigger>
              </TabsList>

              <TabsContent value={mode} className="pt-4">
                <form onSubmit={handleSubmit}>
                  <FieldGroup className="gap-4">
                    <Field data-invalid={Boolean(formError) || undefined}>
                      <FieldLabel htmlFor="auth-email">Email</FieldLabel>
                      <InputGroup>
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
                        Kata Sandi
                      </FieldLabel>
                      <InputGroup>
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
                          placeholder="Minimal 6 karakter"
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
                              showPassword
                                ? "Sembunyikan kata sandi"
                                : "Lihat kata sandi"
                            }
                          >
                            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                          </InputGroupButton>
                        </InputGroupAddon>
                      </InputGroup>
                      {mode === "register" && (
                        <FieldDescription>
                          Gunakan minimal 6 karakter untuk keamanan akun Anda.
                        </FieldDescription>
                      )}
                      {formError && <FieldError>{formError}</FieldError>}
                    </Field>

                    <Button
                      type="submit"
                      size="lg"
                      disabled={isSubmitting}
                      className="w-full"
                    >
                      {isSubmitting && <Spinner data-icon="inline-start" />}
                      {mode === "login"
                        ? "Masuk ke NovaChat"
                        : "Buat Akun Sekarang"}
                    </Button>

                    <FieldSeparator>Atau dengan akun lain</FieldSeparator>

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled
                        className="justify-between"
                      >
                        <span className="flex items-center gap-1.5">
                          <GoogleGlyph />
                          <span>Google</span>
                        </span>
                        <Badge variant="secondary">Soon</Badge>
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        disabled
                        className="justify-between"
                      >
                        <span className="flex items-center gap-1.5">
                          <GitBranchIcon />
                          <span>GitHub</span>
                        </span>
                        <Badge variant="secondary">Soon</Badge>
                      </Button>
                    </div>
                  </FieldGroup>
                </form>
              </TabsContent>
            </Tabs>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
