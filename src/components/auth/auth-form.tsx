"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type ComponentProps, type FormEvent } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { AFTER_SIGN_IN } from "@/lib/auth-routes";

import { authErrorKey, type AuthErrorKey } from "./auth-error";
import { GoogleSignInButton } from "./google-sign-in-button";

type Credentials = { name: string; email: string; password: string };

/** Everything that differs between the sign-up and the login form. */
const modes = {
  register: {
    title: "registerTitle",
    submit: "registerSubmit",
    switchPrompt: "haveAccount",
    switchLink: "goToLogin",
    switchHref: "/login",
    passwordAutoComplete: "new-password",
    submitCredentials: ({ name, email, password }: Credentials) =>
      authClient.signUp.email({ name, email, password }),
  },
  login: {
    title: "loginTitle",
    submit: "loginSubmit",
    switchPrompt: "noAccount",
    switchLink: "goToRegister",
    switchHref: "/register",
    passwordAutoComplete: "current-password",
    submitCredentials: ({ email, password }: Credentials) =>
      authClient.signIn.email({ email, password, rememberMe: true }),
  },
} as const;

/**
 * The sign-up and login form: email and password, plus Google when the server
 * has it configured. Errors are shown translated (see `authErrorKey`).
 */
export function AuthForm({
  mode,
  googleEnabled,
}: {
  mode: keyof typeof modes;
  googleEnabled: boolean;
}) {
  const t = useTranslations("Auth");
  const router = useRouter();
  const [error, setError] = useState<AuthErrorKey | null>(null);
  const [pending, setPending] = useState(false);
  const config = modes[mode];
  const isRegister = mode === "register";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    const { error } = await config.submitCredentials({
      name: String(form.get("name")),
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    if (error) {
      setError(authErrorKey(error));
      setPending(false);
      return;
    }
    router.replace(AFTER_SIGN_IN);
    router.refresh();
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 sm:mt-6 sm:rounded-2xl sm:border sm:bg-card sm:p-10 md:mt-12">
      <h1 className="font-heading text-[2.25rem] leading-[1.05] font-semibold tracking-[-0.025em]">
        {t(config.title)}
      </h1>

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        {isRegister && (
          <Field label={t("name")} name="name" type="text" autoComplete="name" maxLength={100} />
        )}
        <Field label={t("email")} name="email" type="email" autoComplete="email" />
        <Field
          label={t("password")}
          name="password"
          type="password"
          autoComplete={config.passwordAutoComplete}
          minLength={8}
          maxLength={128}
          hint={isRegister ? t("passwordHint") : undefined}
        />

        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {t(`errors.${error}`)}
          </p>
        )}

        <Button type="submit" size="touch" disabled={pending}>
          {t(config.submit)}
        </Button>
      </form>

      {googleEnabled && <GoogleSignInButton callbackURL={AFTER_SIGN_IN} />}

      <p className="border-t pt-4 text-sm text-muted-foreground">
        {t(config.switchPrompt)}{" "}
        <Link
          href={config.switchHref}
          className={buttonVariants({ variant: "link", className: "h-11 px-1" })}
        >
          {t(config.switchLink)}
        </Link>
      </p>
    </div>
  );
}

function Field({
  label,
  name,
  hint,
  ...input
}: { label: string; name: string; hint?: string } & ComponentProps<"input">) {
  const hintId = hint ? `${name}-hint` : undefined;
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} required aria-describedby={hintId} {...input} />
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
