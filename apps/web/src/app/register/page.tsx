"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getPostAuthPath, persistSession, registerRequest } from "@/lib/auth-api";

const schema = z
  .object({
    name: z.string().min(2, "Nombre demasiado corto"),
    workspace: z
      .string()
      .min(2)
      .max(48)
      .regex(/^[a-z0-9-]+$/, "Solo minúsculas, números y guiones"),
    email: z.string().email("Correo no válido"),
    password: z.string().min(8, "Mínimo 8 caracteres"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "Las contraseñas no coinciden", path: ["confirm"] });

type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", workspace: "", email: "", password: "", confirm: "" },
  });

  const onSubmit = async (data: FormValues) => {
    setError(null);
    setNotice(null);
    try {
      const result = await registerRequest({
        name: data.name,
        workspace: data.workspace,
        email: data.email,
        password: data.password,
      });
      persistSession(result);
      setNotice(`Cuenta creada. Workspace «${result.tenant.slug}». Redirigiendo…`);
      router.push(getPostAuthPath(null));
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al registrar");
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md border-border/80 bg-card/70 shadow-lg backdrop-blur">
        <CardHeader>
          <CardTitle>Crear cuenta</CardTitle>
          <CardDescription>Un workspace por negocio. Invita a tu equipo después del alta.</CardDescription>
        </CardHeader>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            {error ? (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-center text-xs text-red-700 dark:text-red-200">
                {error}
              </p>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="name">Tu nombre</Label>
              <Input id="name" autoComplete="name" {...form.register("name")} />
              {form.formState.errors.name && (
                <p className="text-xs text-red-600 dark:text-red-400">{form.formState.errors.name.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="workspace">Slug del workspace</Label>
              <Input id="workspace" placeholder="mi-cafeteria" {...form.register("workspace")} />
              {form.formState.errors.workspace && (
                <p className="text-xs text-red-600 dark:text-red-400">{form.formState.errors.workspace.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Correo</Label>
              <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
              {form.formState.errors.email && (
                <p className="text-xs text-red-600 dark:text-red-400">{form.formState.errors.email.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input id="password" type="password" autoComplete="new-password" {...form.register("password")} />
              {form.formState.errors.password && (
                <p className="text-xs text-red-600 dark:text-red-400">{form.formState.errors.password.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">Confirmar contraseña</Label>
              <Input id="confirm" type="password" autoComplete="new-password" {...form.register("confirm")} />
              {form.formState.errors.confirm && (
                <p className="text-xs text-red-600 dark:text-red-400">{form.formState.errors.confirm.message}</p>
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
              {form.formState.isSubmitting ? "Creando…" : "Crear workspace"}
            </Button>
            <p className="text-center text-xs text-muted">
              ¿Ya tienes cuenta?{" "}
              <Link href="/login" className="text-accent underline-offset-4 hover:underline">
                Inicia sesión
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
