# Sipply

Monorepo base para **Sipply**: SaaS multi-tenant orientado a cafeterías, bares y negocios gastronómicos (reservas, inventario, ventas, CRM, automatización e IA), con stack **Next.js 15**, **NestJS**, **Prisma**, **PostgreSQL** y canal **Socket.IO**.

## Estructura

| Ruta | Descripción |
|------|-------------|
| `apps/web` | Frontend Next.js 15 (App Router), Tailwind CSS v4, componentes tipo shadcn, React Hook Form, Zod, Zustand, modo oscuro (`next-themes`), PWA mínima (`public/manifest.webmanifest`). |
| `apps/api` | API NestJS: Prisma, Swagger en `/docs`, healthcheck, gateway Socket.IO en namespace `/realtime`. |
| `packages/database` | Esquema Prisma único y cliente generado (multi-tenant vía `tenantId` en entidades de negocio). |

## Requisitos

- Node.js **20+**
- PostgreSQL (local, Railway, Render o cadena de **Supabase**)
- Opcional: Redis (BullMQ), claves OpenAI, Twilio, Resend, PostHog, Sentry (ver `.env.example`)

## Configuración

1. Copia variables de entorno:

   ```bash
   cp .env.example .env
   ```

   Ajusta al menos `DATABASE_URL` en el **`.env` de la raíz del monorepo** (`d:\Sipply\.env`). Los comandos Prisma (`db:generate`, `db:migrate`, `db:studio`) cargan ese archivo automáticamente desde `packages/database`.

2. Instala dependencias en la raíz:

   ```bash
   npm install
   ```

   **Si `npm install` no avanza o ves `UNABLE_TO_VERIFY_LEAF_SIGNATURE`:** suele ser un proxy o antivirus que intercepta HTTPS hacia `registry.npmjs.org`. En este repo hay un `.npmrc` con `strict-ssl=false` solo para desbloquear el desarrollo local. En producción o red corporativa es mejor exportar la CA raíz de tu organización, por ejemplo en PowerShell: `$env:NODE_EXTRA_CA_CERTS="C:\ruta\corp-root.pem"`, y entonces quitar `strict-ssl=false` del `.npmrc`.

3. Genera el cliente Prisma y compila el paquete de base de datos:

   ```bash
   npm run db:generate
   npm run build -w @sipply/database
   ```

   **Nota TLS:** Prisma descarga motores desde `binaries.prisma.sh` (no usa el `.npmrc` de npm). Los scripts `db:generate` / `db:migrate` / `db:studio` en la raíz usan `NODE_TLS_REJECT_UNAUTHORIZED=0` solo durante ese comando para el mismo tipo de redes con inspección TLS. Cuando tengas la CA correcta en el sistema, puedes quitar ese `cross-env` de `package.json` en la raíz.

4. Crea la base de datos y aplica migraciones:

   ```bash
   npm run db:migrate
   ```

   **Si aparece `P1000: Authentication failed`:** la URL en `DATABASE_URL` no coincide con tu Postgres (usuario, contraseña, host o puerto). Comprueba que el servicio PostgreSQL esté en marcha y que la contraseña del usuario `postgres` (o el que uses) sea la correcta. Si usas **Supabase**, copia la cadena desde el panel (Settings → Database) y prueba la conexión **directa** (puerto **5432**) para migraciones; el pooler **6543** a veces da problemas con `prisma migrate`.

   **Si aparece `P1001: Can't reach database server` hacia `db.<ref>.supabase.co`:** suele ser red (IPv6, firewall, VPN) o falta de `sslmode=require`. Prueba la URI del **Session pooler** (puerto **5432**, host `aws-*-<región>.pooler.supabase.com`, usuario `postgres.<ref>`) y añade `?sslmode=require`. El prefijo `aws-0` / `aws-1` debe coincidir con el que muestra tu proyecto en Supabase.

5. **Auth (JWT)** — la API expone:
   - `POST /auth/register` — cuerpo: `{ "name", "workspace" (slug), "email", "password" }` → crea `User`, `Tenant` y `WorkspaceMember` (rol `OWNER`) y devuelve `{ accessToken, user, tenant }`.
   - `POST /auth/login` — cuerpo: `{ "email", "password" }` → mismo formato de respuesta.

   En `.env` de la API define al menos **`JWT_SECRET`**. El front usa **`NEXT_PUBLIC_API_URL`** (por defecto `http://localhost:4000`; ver `apps/web/.env.example`). La API Nest carga el **`.env` de la raíz del monorepo** (`../../.env` desde `apps/api`) además de `apps/api/.env` si existe.

## Desarrollo

En paralelo (web + api), desde la raíz:

```bash
npm run dev
```

Por separado:

```bash
npm run dev:web   # http://localhost:3000
npm run dev:api   # http://localhost:4000 — documentación en http://localhost:4000/docs
```

Si la API falla con **`Cannot find module '.../dist/main'`**, borra `apps/api/tsconfig.build.tsbuildinfo` y la carpeta `apps/api/dist`, luego ejecuta `npm run build -w @sipply/api` y vuelve a `npm run dev:api`.

## Build producción

```bash
npm run build
```

Orden: `db:generate` → build `@sipply/database` → build API → build web.

## Despliegue sugerido

- **Frontend**: Vercel (proyecto `apps/web`).
- **Backend**: Railway o Render (Docker o build Node sobre `apps/api`).
- **Base de datos**: Supabase Postgres + políticas RLS alineadas con `tenantId` (capa adicional a la validación en API).

## Seguridad multi-tenant

- Todas las entidades de negocio enlazan a `Tenant` (`packages/database/prisma/schema.prisma`).
- La API debe resolver el tenant desde sesión/JWT (Supabase) o cabecera firmada, y **filtrar siempre** por `tenantId` (guards + interceptores Nest).
- En Supabase, definir RLS por `tenant_id` coherente con el modelo cuando se use el cliente server-side.

## Próximos pasos recomendados

- Autenticación con **Supabase Auth** (email, magic link, Google) y tabla `User` / `WorkspaceMember` ya alineadas en Prisma.
- Módulos Nest por dominio (`reservations`, `inventory`, `orders`, …) con DTOs Zod/class-validator.
- Colas **BullMQ** (Redis) para WhatsApp, Resend y jobs de IA.
- Cliente Socket.IO en el web que haga `join` a salas `tenant:<id>` tras login.

## Licencia

Propietario — uso interno del proyecto Sipply.
