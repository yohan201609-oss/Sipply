"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AUTH_TOKEN_KEY,
  getPostAuthPath,
  loginRequest,
  persistSession,
  syncOnboardingCookieFromStorage,
  syncSessionCookieFromStorage,
} from "@/lib/auth-api";

const schema = z.object({
  email: z.string().email("Correo no válido"),
  password: z.string().min(8, "Mínimo 8 caracteres"),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    syncSessionCookieFromStorage();
    syncOnboardingCookieFromStorage();
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) return;
    const params = new URLSearchParams(window.location.search);
    router.replace(getPostAuthPath(params.get("from")));
  }, [router]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (data: FormValues) => {
    setError(null);
    setNotice(null);
    try {
      const result = await loginRequest({ email: data.email, password: data.password });
      persistSession(result);
      setNotice(`Sesión iniciada. Workspace «${result.tenant.slug}». Redirigiendo…`);
      router.push(getPostAuthPath(null));
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al iniciar sesión");
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md border-border/80 bg-card/70 shadow-lg backdrop-blur">
        <CardHeader>
          <CardTitle>Iniciar sesión</CardTitle>
          <CardDescription>Email y contraseña contra la API Sipply (JWT). Google OAuth en una fase posterior.</CardDescription>
        </CardHeader>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            {error ? (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-center text-xs text-red-700 dark:text-red-200">
                {error}
              </p>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="email">Correo</Label>
              <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
              {form.formState.errors.email && (
                <p className="text-xs text-red-600 dark:text-red-400">{form.formState.errors.email.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input id="password" type="password" autoComplete="current-password" {...form.register("password")} />
              {form.formState.errors.password && (
                <p className="text-xs text-red-600 dark:text-red-400">{form.formState.errors.password.message}</p>
              )}
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            {notice ? (
              <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-center text-xs text-muted">
                {notice}
              </p>
            ) : null}
            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Entrando…" : "Entrar"}
            </Button>
            <Button type="button" variant="outline" className="w-full" disabled>
              Continuar con Google
            </Button>
            <p className="text-center text-xs text-muted">
              ¿Sin cuenta?{" "}
              <Link href="/register" className="text-accent underline-offset-4 hover:underline">
                Regístrate
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
