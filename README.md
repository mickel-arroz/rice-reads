# Rice Reads

Biblioteca personal para catalogar tus libros, seguir tus lecturas, agruparlos en
colecciones y recibir recomendaciones de lectura generadas por IA. Es una app web
instalable (PWA), pensada primero para el móvil, en español e inglés.

> Proyecto en construcción: la especificación completa está en el issue
> [#1](https://github.com/mickel-arroz/rice-reads/issues/1).

## Stack

- [Next.js](https://nextjs.org) (App Router) y TypeScript
- [Tailwind CSS](https://tailwindcss.com) y [shadcn/ui](https://ui.shadcn.com)
- Postgres en [Neon](https://neon.tech) con [Drizzle](https://orm.drizzle.team)
- [Better Auth](https://www.better-auth.com) (correo y contraseña, Google)
- Portadas en WebP con [Sharp](https://sharp.pixelplumbing.com), guardadas en Cloudflare R2
- Recomendaciones con Google AI Studio (Gemini)
- [Vitest](https://vitest.dev), [Testing Library](https://testing-library.com) y
  [Playwright](https://playwright.dev)
- Despliegue en [Vercel](https://vercel.com)

## Arquitectura

Una sola app de Next.js con un solo deploy ([ADR 0001](docs/adr/0001-una-app-nextjs-con-bff-y-backend-interno.md)):

```
src/
├── app/
│   ├── (client)/   páginas de la app
│   └── api/        BFF: la única superficie HTTP que ve el navegador
└── server/         backend interno: `server-only`, sin dependencias de Next.js
```

- El navegador sólo habla con las route handlers de `src/app/api/*` (el BFF), que
  validan la sesión y la entrada y delegan en `src/server/*`.
- Cada módulo de `src/server` empieza con `import "server-only"`: importarlo desde un
  componente de cliente rompe el build. Una prueba lo comprueba para todos los
  módulos, y ESLint impide que `src/server` importe Next.js o React.

El vocabulario del dominio está en [`GLOSSARY.md`](GLOSSARY.md) y las decisiones de
arquitectura en [`docs/adr/`](docs/adr).

## Base de datos y sesión

- **Esquema** ([Drizzle](https://orm.drizzle.team)): un módulo por área en
  `src/server/db/schema/` (las tablas de Better Auth están en `auth.ts`), todos
  reexportados desde `src/server/db/schema/index.ts`. Las tablas de la app enlazan
  con `users.id` (texto) con `onDelete: "cascade"`.
- **Migraciones** versionadas en `drizzle/`: tras cambiar el esquema,
  `pnpm db:generate --name=<qué-cambia>` crea la siguiente y se commitea.
  `pnpm db:migrate` las aplica en Neon (con `DATABASE_URL_UNPOOLED`); hay que
  correrlo antes de desplegar un cambio de esquema.
- **Qué base usa la app**: Neon (driver `neon-serverless`, con transacciones) si
  hay `DATABASE_URL`. Si no, [PGlite](https://pglite.dev), un Postgres embebido,
  guardado en `.pglite/` (o en memoria con `PGLITE_DATA_DIR=memory://`), al que se
  le aplican las migraciones al abrirlo. Así `pnpm dev` y las pruebas E2E no
  necesitan servicios externos. En Vercel, `DATABASE_URL` es obligatoria.
- **Auth** ([Better Auth](https://www.better-auth.com)): correo y contraseña, y Google
  si están `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` (si no, el botón no aparece).
  Sus endpoints viven en `/api/auth/*`; el navegador usa `authClient`
  (`src/lib/auth-client.ts`). La sesión va en una cookie `HttpOnly` persistente.
- **Páginas privadas**: van en `src/app/(client)/(private)/`, cuyo layout redirige
  al login sin sesión. Cada página privada obtiene el usuario con
  `await requireUser()` (`src/lib/current-user.ts`), porque un layout no se vuelve
  a ejecutar en la navegación del lado del cliente.
- **Rutas privadas del BFF**: se envuelven con `withUser`
  (`src/app/api/_lib/with-user.ts`), que responde 401 sin sesión y pasa el usuario
  de la sesión al handler. Ningún handler acepta un id de usuario del cliente.
- **Errores del BFF**: siempre `{ "error": { "code", "message" } }` con
  `apiError(request, code)` (`src/app/api/_lib/errors.ts`). El `message` sale del
  grupo `ApiErrors` de los catálogos, en el idioma de la petición; el cliente
  decide por `code`. Un código nuevo se añade a `ApiErrors` en `es.json` y
  `en.json` y a su estado HTTP en `errors.ts`.

## Interfaz: idioma, tema y navegación

- **Idioma** ([next-intl](https://next-intl.dev), sin el idioma en la URL): los textos
  viven en `src/i18n/messages/{es,en}.json`, agrupados por pantalla o componente
  (`Landing`, `About`, `Nav`…). Para añadir uno, se pone la misma clave en los dos
  archivos y se usa con `useTranslations("Grupo")` (o `await getTranslations()` en
  código asíncrono del servidor). Las claves están tipadas contra `es.json` y una
  prueba falla si los dos catálogos no tienen las mismas claves. El idioma activo es
  el elegido con el selector (cookie `NEXT_LOCALE`) o, si no hay, el del navegador.
- **Tema** ([next-themes](https://github.com/pacocoursey/next-themes)): clase `dark` en
  `<html>`, inicial según el sistema y guardado en `localStorage`. Los colores son
  las variables de shadcn en `src/app/globals.css` (cían como `primary`, verde azulado
  como `accent`): se usan con las clases de Tailwind (`bg-primary`,
  `text-muted-foreground`…), nunca con colores sueltos.
- **Navegación**: `src/components/layout/app-shell.tsx` enmarca todas las páginas de
  `src/app/(client)`, con barra inferior en móvil y barra lateral desde `md`. Los
  destinos están en `src/components/layout/nav-items.ts`. Los objetivos táctiles miden
  al menos 44 px (`size="touch"` e `size="icon-touch"` en `Button`).

## Cómo correrlo

Requisitos: Node.js 24 y pnpm (la versión exacta está en `packageManager` de
`package.json`; con Corepack basta `corepack enable`).

```bash
pnpm install
pnpm dev                     # http://localhost:3000
```

`pnpm dev` funciona sin configurar nada: sin `DATABASE_URL` usa una base PGlite
local en `.pglite/` (bórrala para empezar de cero). Para usar Neon, Google u otros
servicios, copia `.env.example` a `.env.local` y rellena los valores.

Este repo usa **sólo pnpm**: `npm install` y `yarn` fallan a propósito para no
corromper el lockfile. Lo impiden los `engines` estrictos de `package.json` y el
`preinstall`, que corre [`scripts/only-allow-pnpm.mjs`](scripts/only-allow-pnpm.mjs)
(un script local sin dependencias: el repo nunca invoca `npx`).

| Script            | Qué hace                                          |
| ----------------- | ------------------------------------------------- |
| `pnpm dev`        | Servidor de desarrollo                            |
| `pnpm build`      | Build de producción                               |
| `pnpm start`      | Sirve el build de producción                      |
| `pnpm lint`       | ESLint                                            |
| `pnpm typecheck`  | Genera los tipos de rutas y corre `tsc`           |
| `pnpm test`       | Pruebas unitarias, de componentes y de integración |
| `pnpm test:watch` | Vitest en modo watch                              |
| `pnpm test:e2e`   | Pruebas E2E con Playwright                        |
| `pnpm db:generate` | Genera una migración a partir del esquema        |
| `pnpm db:migrate` | Aplica las migraciones pendientes en Neon         |

## Variables de entorno

Todas están documentadas en [`.env.example`](.env.example):

| Variable                                  | Uso                                                     |
| ----------------------------------------- | ------------------------------------------------------- |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED`   | Postgres en Neon (app y migraciones); sin ellas, PGlite |
| `PGLITE_DATA_DIR`                         | Carpeta de la base PGlite local (`.pglite` o `memory://`) |
| `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`   | Sesiones de Better Auth (obligatorias en producción)    |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Inicio de sesión con Google (opcional)                  |
| `COVER_STORAGE`, `R2_*`                   | Almacenamiento de portadas (`memory` o `r2`)            |
| `RECOMMENDATION_PROVIDER`, `GEMINI_*`     | Proveedor de recomendaciones (`mock` o `gemini`)        |

## Pruebas

- **Vitest** (`pnpm test`): los archivos `*.test.ts` corren en Node y los
  `*.test.tsx` en jsdom con Testing Library. Las ayudas de prueba viven en `test/`
  y se importan como `@test/...`.
- **Integración del BFF**: las pruebas invocan las route handlers con objetos
  `Request` reales contra Postgres en memoria (PGlite) con las migraciones reales:

  ```ts
  import { startTestBff, type TestBff } from "@test/bff";

  let bff: TestBff;
  beforeAll(async () => { bff = await startTestBff(); }); // base nueva por archivo
  afterAll(() => bff.close());

  it("…", async () => {
    const { user, headers } = await bff.signUp(); // usuario nuevo con sesión
    const response = await GET(new Request("http://localhost/api/…", { headers }));
  });
  ```

  `startTestBff()` apunta el backend a esa base (también expone `db` y `auth`),
  `signUp()` crea cada vez un usuario distinto (o el que se le pase) y
  `signOut(headers)` cierra su sesión. Para probar un módulo del backend sin auth,
  `createTestDb()` de `@test/db` da solo la base migrada.
- **Playwright** (`pnpm test:e2e`): pruebas en `e2e/` con tres perfiles, móvil
  Android (Pixel 7), móvil iOS (iPhone 15) y escritorio (Chrome). En local levanta
  `pnpm dev`; en CI, el build de producción. La primera vez instala los navegadores
  con `pnpm exec playwright install chromium webkit`. El puerto se cambia con `PORT`.
  El servidor de las E2E arranca con una base PGlite en memoria (nueva en cada
  arranque) y un secreto de Better Auth de prueba, así que no necesita Neon ni
  Google; cada prueba se registra con un correo aleatorio.

CI (GitHub Actions) corre lint, typecheck, Vitest, build y Playwright en cada PR.

## Licencia

[MIT](LICENSE) © Mickel Arroz
