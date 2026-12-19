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

## Biblioteca: libros y categorías

- **Contrato compartido** (`src/shared/`, sin Next.js ni React, lo importan el
  backend, el BFF y los formularios): `books.ts` tiene los esquemas Zod de lo que
  manda el cliente (`newBookSchema`, `bookChangesSchema`), los límites
  (`bookLimits`), los enums de estado de lectura y posesión, y el tipo `Book` que
  devuelve el BFF (fechas como cadenas ISO). `categories.ts` tiene los códigos
  Thema (`categoryCodes`); sus etiquetas están en el grupo `Categories` de los
  catálogos.
- **Backend** (`src/server/library/library.ts`): `createLibrary(db)` da la interfaz
  `Library` (`addBook`, `getBook`, `updateBook`, `removeBook`, `listBooks`), siempre
  con el id del usuario de la sesión. Un libro ajeno se comporta como inexistente
  (`null`/`false`). Vive en el runtime: `const { library } = await getRuntime()`.
  La búsqueda usa la columna `search_text` (título y autor sin acentos ni
  mayúsculas, ver `search-text.ts`), que el módulo reescribe en cada cambio.
- **BFF**: `GET`/`POST /api/books` (`{ books: Book[] }` / `Book` con 201),
  `GET`/`PATCH`/`DELETE /api/books/:id` (`Book` / `Book` / 204; 404 si no es
  suyo) y `GET /api/categories` (`{ categories: { code, label }[] }`, pública, en
  el idioma de la petición). El cuerpo se valida con `readJsonBody(request,
  schema)` (`src/app/api/_lib/json-body.ts`): 400 `INVALID_INPUT` si no cuadra.
- **Cliente** (TanStack Query): las páginas privadas tienen un único
  `QueryClient` (`src/components/query/`). El navegador llama al BFF con
  `apiFetch` (`src/lib/api-client.ts`), que lanza `ApiError` con `status` y `code`.
  Las claves y mutaciones de libros están en `src/components/books/book-queries.ts`:
  todo cuelga de `bookKeys.all` (`["books"]`), con `bookKeys.lists()` y
  `bookKeys.detail(id)`. Cada mutación declara en `meta.invalidates` qué deja
  viejo, y el `MutationCache` lo invalida en un solo sitio.
- **Pantallas**: `/library` (lista y estado vacío), `/library/new`,
  `/library/[id]` y `/library/[id]/edit`. Los componentes están en
  `src/components/books/`: `BookForm` (react-hook-form con el mismo esquema que el
  BFF), `CategoryPicker`, `BookCard`, `BookCover`, `BookDetail`, `LibraryView` y
  `DeleteBookButton` (con confirmación).
- **Estado de lectura, posesión y préstamo**: las reglas que los atan viven en
  una sola función pura, `applyStatusChange` (`src/shared/book-status.ts`): un
  libro deseado no tiene estado de lectura, salir de deseado lo deja pendiente,
  prestado exige a quién (desde cuándo es hoy por defecto) y salir de prestado
  borra el préstamo. El cliente manda `readingStatus`, `ownership` y `loan`
  (`{ to, since? }`) en `POST /api/books` o `PATCH /api/books/:id`; lo que no
  manda se conserva. `Library` aplica la función en `addBook`/`updateBook` y
  lanza `BookStatusError` si se rompe una regla; el BFF responde 400
  `INVALID_STATUS`. La migración `0002` repite las reglas como `CHECK`. Para
  añadir un libro deseado (p. ej. desde una recomendación) basta
  `POST /api/books` con `ownership: "wanted"`.
- **Préstamos**: `GET /api/loans` (`{ books: Book[] }`, el que lleva más tiempo
  fuera primero) y la pantalla `/library/loans`. Su clave, `bookKeys.loans()`,
  cuelga de `bookKeys.lists()`, así que toda mutación que invalida las listas
  la refresca. En la lista y el detalle, `BookStatusControls` cambia estado y
  posesión con selects nativos (`NativeSelect`); elegir "prestado" abre
  `LendBookDialog`, y "Devuelto" vuelve el libro a en mi biblioteca.
- **Búsqueda, filtros y orden**: el modelo está en `src/shared/book-filters.ts`
  (`bookFiltersSchema`, `BookFilters`) y es el mismo en la URL de `/library`, en
  `GET /api/books` y en `Library.listBooks(userId, filters)`. Parámetros: `q`
  (palabras que deben estar todas en título o autor, sin acentos ni mayúsculas,
  vía `search_text`), `status`, `ownership` y `category` (repetibles: basta con
  uno de los valores), `author` (texto exacto) y `sort` (`newest` por defecto,
  `title`, `author`; título y autor se ordenan con `Intl.Collator`, sin
  importar acentos). Los filtros se combinan con Y; un valor inválido da 400
  `INVALID_INPUT` en el BFF y se descarta en la URL (`readBookFilters`). La
  clave de una lista filtrada es `bookKeys.list(filters)`, bajo
  `bookKeys.lists()`. En el cliente, `useBookFilters` guarda los filtros en la
  URL con `history.replaceState` y `LibraryFilters` los muestra (búsqueda,
  panel de filtros, orden y etiquetas de filtros activos con "Limpiar todo").
  Un filtro nuevo (p. ej. colecciones) es una clave más en el esquema, en
  `searchParam`, en `listKeys` si es una lista, y una condición en
  `filterConditions` (`library.ts`).
- **E2E**: Next.js mantiene montadas, ocultas, las páginas visitadas, así que las
  pruebas buscan los controles por rol (`getByRole`), que ignora lo oculto, y no
  por `getByLabel` o `getByText` sobre toda la página.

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
