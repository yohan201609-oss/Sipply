import { existsSync } from "node:fs";
import { join } from "node:path";

/**
 * Rutas a `.env` para monorepo: raíz del repo y `apps/api/.env`.
 * `__dirname` en runtime apunta a `dist/` tras compilar.
 */
export function resolveEnvFilePaths(): string[] {
  const paths: string[] = [];
  const push = (p: string) => {
    if (existsSync(p) && !paths.includes(p)) paths.push(p);
  };
  // dist/config/ → subir 4 niveles = raíz del monorepo
  push(join(__dirname, "..", "..", "..", "..", ".env"));
  // cwd suele ser apps/api al usar `npm run -w @sipply/api`
  push(join(process.cwd(), "..", "..", ".env"));
  push(join(process.cwd(), ".env"));
  return paths;
}
