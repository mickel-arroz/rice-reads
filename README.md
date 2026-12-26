# Rice Reads

Biblioteca personal para catalogar tus libros, seguir tus lecturas, agruparlos en
colecciones y recibir recomendaciones de lectura generadas por IA. Es una app web
instalable (PWA), pensada primero para el móvil, en español e inglés.

> Proyecto en construcción: la especificación completa está en el issue
> [#1](https://github.com/mickel-arroz/rice-reads/issues/1).

## Capturas

| Biblioteca (escritorio) | Biblioteca de noche |
| --- | --- |
| ![La biblioteca en el escritorio: libros sin portada encuadernados en tela, con su estado, posesión y un préstamo](docs/screenshots/library-desktop-light.webp) | ![La misma biblioteca en el tema oscuro, sobre azul de Prusia](docs/screenshots/library-desktop-dark.webp) |

| Biblioteca (móvil) | Un libro | Recomendaciones | Portada |
| --- | --- | --- | --- |
| ![La biblioteca en el móvil, con la barra inferior](docs/screenshots/library-mobile-light.webp) | ![El panel de un libro en el tema oscuro, con su portada, su estado y su resumen](docs/screenshots/book-mobile-dark.webp) | ![Recomendaciones de IA con sinopsis y el botón para añadir a deseados](docs/screenshots/recommendations-mobile-dark.webp) | ![La portada de la app con el estante de libros](docs/screenshots/landing-desktop-light.webp) |

Capturas reales de la app (`pnpm build && pnpm screenshots`, ver
`scripts/screenshots/`), con los mismos servicios falsos que las E2E.

## Stack

- [Next.js](https://nextjs.org) (App Router) y TypeScript
- [Tailwind CSS](https://tailwindcss.com) y [shadcn/ui](https://ui.shadcn.com)
- Postgres en [Neon](https://neon.tech) con [Drizzle](https://orm.drizzle.team)
- [Better Auth](https://www.better-auth.com) (correo y contraseña, Google)
- Portadas en WebP con [Sharp](https://sharp.pixelplumbing.com), guardadas en [Vercel Blob](https://vercel.com/docs/vercel-blob)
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
  `apiError(request, code)` (`src/app/api/_lib/errors.ts`). Los códigos
  (`apiErrorCodes`, `ApiErrorBody`) están en `src/shared/api-errors.ts`, el
  contrato que también usa `apiFetch`. El `message` sale del grupo `ApiErrors`
  de los catálogos, en el idioma de la petición; el cliente decide por `code`.
  Un código nuevo se añade a `apiErrorCodes`, a `ApiErrors` en `es.json` y
  `en.json` (el typecheck falla si falta) y a su estado HTTP en `errors.ts`.
- **Fallos del dominio** (`Outcome`, `src/shared/outcome.ts`): el backend nunca
  lanza una excepción para un fallo esperado; devuelve
  `{ ok: true, value } | { ok: false, error }` con un código de texto
  (`"not-found"`, `"name-taken"`, una regla de estado…), que cruza cualquier
  frontera de bundle (una clase de error con `instanceof`, no). El BFF responde
  con `outcomeResponse(request, outcome, { status })`
  (`src/app/api/_lib/respond.ts`), la única tabla que traduce cada fallo a su
  código de API. `e2e/api-errors.spec.ts` lo comprueba contra el build de
  producción.

## Biblioteca

- **Contrato compartido** (`src/shared/`, sin Next.js ni React, lo importan el
  backend, el BFF y los formularios): `books.ts` tiene los esquemas Zod de lo que
  manda el cliente (`newBookSchema`, `bookChangesSchema`), los límites
  (`bookLimits`), los enums de estado de lectura y posesión, y el tipo `Book` que
  devuelve el BFF (fechas como cadenas ISO).
- **Backend** (`src/server/library/library.ts`): `createLibrary(db, coverStorage)`
  da la interfaz `Library` (`addBook`, `getBook`, `updateBook`, `removeBook`,
  `listBooks`, `listBookPage`, `setCover`, `removeCover`), siempre con el id del usuario de la
  sesión y con `Outcome` como respuesta. Un libro ajeno se comporta como
  inexistente (`"not-found"`): toda consulta de un libro o una colección pasa por
  `ownBook`/`ownCollection` (`scope.ts`), que juntan la comprobación del id
  (`isUuid`) y el usuario. `updateBook` lee, decide y escribe en una sola
  transacción con la fila bloqueada. Vive en el runtime:
  `const { library } = await getRuntime()`.
  La búsqueda usa la columna `search_text` (título y autor sin acentos ni
  mayúsculas, `normalizeText` de `src/shared/text.ts`), que el módulo reescribe
  en cada cambio. `src/shared/text.ts` también da `compareText`, el único
  `Intl.Collator` de la app (servidor y navegador ordenan igual).
- **Por lotes** ([ADR 0007](docs/adr/0007-la-biblioteca-se-pide-por-lotes.md)):
  `GET /api/books?limit=24&cursor=…` da un `BookPage`: los libros del lote, cuántos
  coinciden, cuántos hay en toda la biblioteca y `nextCursor` (null en el último).
  Sin `limit` los da todos. En el cliente es una consulta infinita con su
  propia clave (`book-queries.ts`): pide el siguiente lote casi una pantalla antes del
  final y dibuja una silueta por cada libro que viene.
- **BFF**: `GET`/`POST /api/books` (`BookPage` / `Book` con 201),
  `GET`/`PATCH`/`DELETE /api/books/:id` (`Book` / `Book` / 204; 404 si no es
  suyo) y `GET /api/books/authors` (los autores de toda la biblioteca,
  para el filtro). El cuerpo se valida con `readJsonBody(request,
  schema)` (`src/app/api/_lib/json-body.ts`): 400 `INVALID_INPUT` si no cuadra.
- **Cliente** (TanStack Query): las páginas privadas tienen un único
  `QueryClient` (`src/components/query/`). El navegador llama al BFF con
  `apiFetch` (`src/lib/api-client.ts`), que lanza `ApiError` con `status` y `code`.
  Las claves y mutaciones de libros están en `src/components/books/book-queries.ts`:
  todo cuelga de `bookKeys.all` (`["books"]`), con `bookKeys.lists()` y
  `bookKeys.detail(id)`. Cada mutación declara en `meta.invalidates` qué deja
  viejo, y el `MutationCache` lo invalida en un solo sitio; las que responden
  con el libro guardado (`useBookWrite`) además lo ponen en su caché de detalle.
  Una pantalla que lee una consulta la pinta con `QueryView`.
- **Sincronización** ([ADR 0004](docs/adr/0004-sincronizacion-por-refresco-sin-tiempo-real.md)):
  sin proveedor de tiempo real. `makeQueryClient()` vuelve a pedir lo que se ve
  al recuperar la visibilidad o la conexión (aunque sea reciente) y cada
  `SYNC_INTERVAL_MS` (30 s) mientras la pestaña está visible; oculta no pide
  nada. Tras una mutación con éxito, `syncAcrossTabs` (`tab-sync.ts`, conectado
  en `QueryProvider`) avisa por `BroadcastChannel` a las demás pestañas del
  navegador, que invalidan al momento el **dominio** de cada clave de
  `meta.invalidates` (su primer segmento: `["books"]`). Por eso toda clave de
  consulta empieza por su dominio y toda mutación declara `meta.invalidates`
  (aunque actualice su caché con `setQueryData`): sin él, las otras pestañas no
  se enteran hasta el siguiente refresco. Las pantallas sólo muestran "cargando"
  sin datos (`isPending`) y un error de un refresco en segundo plano no tapa los
  datos que ya hay (salvo un 404: el libro se borró en otro sitio).
- **Pantallas**: `/library` (lista y estado vacío) y `/library/new`. Un libro no
  tiene página: se abre en `BookPanel`, que entra por la derecha sobre la pantalla en
  la que se está, con `?book=<id>` en la URL ("atrás" lo cierra). `/library/[id]`
  sólo redirige ahí, para los enlaces antiguos. Los componentes están en
  `src/components/books/`: `BookForm` (react-hook-form; su esquema es el del BFF
  más el estado tal como se elige: posesión, estado de lectura salvo en un libro
  deseado, y a quién y desde cuándo si está prestado; sale con las reglas de
  `applyStatusChange` ya aplicadas), `BookStatusFields`,
  `BookCard`, `BookCover`, `BookPanel`, `LibraryView` y `DeleteBookButton` (con
  confirmación). Al añadir un libro se puede elegir su Portada (`CoverChooser`,
  que estampa en la encuadernación el título y el autor según se escriben); se
  sube justo después de crear el libro.
- **Estado de lectura, posesión y préstamo**: las reglas que los atan viven en
  una sola función pura, `applyStatusChange` (`src/shared/book-status.ts`): un
  libro deseado no tiene estado de lectura, salir de deseado lo deja pendiente,
  prestado exige a quién (desde cuándo es hoy por defecto) y salir de prestado
  borra el préstamo. El cliente manda `readingStatus`, `ownership` y `loan`
  (`{ to, since? }`) en `POST /api/books` o `PATCH /api/books/:id`; lo que no
  manda se conserva. `Library` aplica la función en `addBook`/`updateBook` y
  devuelve la regla rota como fallo; el BFF responde 400 `INVALID_STATUS`. La migración `0002` repite las reglas como `CHECK`. Para
  añadir un libro deseado (p. ej. desde una recomendación) basta
  `POST /api/books` con `ownership: "wanted"`.
- **Valoración**: `rating` (`{ stars, comment? }`, de 0,5 a 5 de media en media) en
  `PATCH /api/books/:id`; `null` la quita, con su comentario. Sólo la muestra un
  libro leído o abandonado; si deja de estarlo se conserva, oculta. Al pasar a esos
  estados `RatingPrompt` la pregunta.
- **Préstamos**: no tienen endpoint propio: son
  `GET /api/books?ownership=lent&sort=lent` (el que lleva más tiempo fuera
  primero), en la pantalla `/library/loans`. `sort=lent` sólo lo acepta el BFF
  (`allBookSorts`); el selector de orden muestra `bookSorts`. En la lista y el
  detalle, `BookStatusControls` cambia estado y posesión con desplegables
  (`Select`); elegir "prestado" abre `LendBookDialog`. Un libro prestado
  muestra su `LoanLine`, con "Editar" (corrige a quién y desde cuándo, con el
  mismo diálogo) y "Devuelto" (lo vuelve a en mi biblioteca). Las fechas de
  préstamo se leen y se escriben con [date-fns](https://date-fns.org)
  (`loan-dates.ts`) como días locales.
- **Búsqueda, filtros y orden**: el modelo está en `src/shared/book-filters.ts`
  (`bookFiltersSchema`, `BookFilters`) y es el mismo en la URL de `/library`, en
  `GET /api/books` y en `Library.listBooks(userId, filters)`. Parámetros: `q`
  (palabras que deben estar todas en título o autor, sin acentos ni mayúsculas,
  vía `search_text`), `status`, `ownership`, `collection` (ids de
  Colecciones) y `author` (sin mayúsculas ni acentos: "julio cortazar" encuentra
  "Julio Cortázar"), los cuatro repetibles: basta con uno de los valores; y `sort` (`newest` por defecto, `title`, `author`, `rating` y sus inversos
  `oldest`, `title-desc`, `author-desc`, `rating-asc`; los libros sin valorar
  van siempre al final; título y
  autor se ordenan con `compareText`, sin importar acentos; y `lent`, el de los
  préstamos). Los filtros se combinan con Y; un valor inválido da 400
  `INVALID_INPUT` en el BFF y se descarta en la URL (`readBookFilters`). La
  clave de una lista filtrada es `bookKeys.list(query)`, bajo `bookKeys.lists()`,
  con `query` la cadena canónica de `bookFiltersToSearchParams`. En el cliente, `useBookFilters` guarda los filtros en la
  URL con `history.replaceState` y `LibraryToolbar` los muestra en una sola
  línea: la búsqueda y, dentro de ella, los botones de filtros y de orden, cada uno
  con su desplegable. `ActiveFilters` lista los activos con "Limpiar todo".
  Un filtro nuevo es una clave más en el esquema, en `searchParam`, en
  `listKeys` si es una lista, y una condición en `filterConditions`
  (`library.ts`); `readBookFilters` (la URL) usa una versión tolerante del
  esquema que descarta los valores inválidos; en el cliente, si es una lista, una
  entrada más en `useListFacets` (`filter-facets.ts`), de la que salen sus chips
  en `FilterPanel` y sus etiquetas en `ActiveFilters`. La lista de autores del
  panel junta los que sólo difieren en mayúsculas o acentos, como el filtro.
- **Colecciones**: tablas `collections` (nombre único por usuario sin importar
  mayúsculas, índice sobre `lower(name)`) y `collection_books` (muchos a
  muchos; borrar una colección o un libro sólo borra el enlace). Backend:
  `createCollections(db)` (`src/server/library/collections.ts`,
  `const { collections } = await getRuntime()`). Un nombre repetido es el
  fallo `"name-taken"` (ver "Fallos del dominio"). BFF: `GET`/`POST /api/collections` (`{ collections: Collection[] }`
  por nombre / `Collection` con 201), `PATCH`/`DELETE /api/collections/:id`
  (`Collection` / 204) y `PUT`/`DELETE /api/collections/:id/books/:bookId`
  (idempotentes, devuelven la `Collection`). Una `Collection` (`src/shared/collections.ts`)
  trae `bookCount` y `bookIds` (el último añadido primero), así que el panel
  de un libro sabe en cuáles está sin cambiar el tipo `Book`. 404 si la
  colección o el libro no son del usuario; 409 `COLLECTION_NAME_TAKEN` si el
  nombre ya existe; un `collection` ajeno en `GET /api/books` no encuentra
  nada. Cliente (`src/components/collections/`): claves bajo
  `collectionKeys.all` (`["collections"]`); añadir o quitar un libro y borrar
  una colección invalidan también `bookKeys.lists()`. Pantalla
  `/library/collections` (`CollectionsView`, cada colección dibujada como lomos
  en un estante con `SpineStack`) y, en el panel del libro,
  `BookCollections` (chips que guardan al tocarlos; el estado tocado vive en
  React mientras responde el servidor, porque TanStack notifica los cambios de
  caché en otro tick y un checkbox controlado se desmarcaría un instante).
- **E2E**: Next.js mantiene montadas, ocultas, las páginas visitadas, así que las
  pruebas buscan los controles por rol (`getByRole`), que ignora lo oculto, y no
  por `getByLabel` o `getByText` sobre toda la página.

## Portadas

Cada libro puede tener una Portada ([ADR 0003](docs/adr/0003-portadas-webp-en-r2.md),
[ADR 0006](docs/adr/0006-portadas-en-vercel-blob.md)).

- **Subida**: `PUT /api/books/:id/cover` con un `multipart/form-data` cuyo campo
  `cover` es la imagen (hasta 4 MB, `coverLimits` en `src/shared/covers.ts`).
  Responde el `Book` con su `coverUrl`; 413 `FILE_TOO_LARGE` si pesa más, 415
  `UNSUPPORTED_IMAGE` si su contenido no es JPEG, PNG, GIF, WebP, AVIF o TIFF
  (se mira por sus bytes, `sniffImageFormat`, nunca por extensión o MIME) y 404
  si el libro no es del usuario. `DELETE /api/books/:id/cover` la quita y
  devuelve el `Book`.
- **Procesado** (`src/server/covers/cover-image.ts`, Sharp): aplica la
  orientación EXIF, quita todos los metadatos, reduce a 800 px de ancho sin
  agrandar y guarda WebP de calidad fija.
- **Almacenamiento**: el puerto `CoverStorage` (`src/server/covers/cover-storage.ts`)
  tiene tres adaptadores, elegidos por `COVER_STORAGE`: `blob` (Vercel Blob con
  `@vercel/blob`, store público; por defecto en Vercel), `memory` (por defecto
  fuera de Vercel: desarrollo, pruebas y E2E), cuyas imágenes sirve la app en
  `/api/covers/<clave>`, y `r2` (Cloudflare R2 con `@aws-sdk/client-s3`, sólo si
  se configura). Con `blob`, la clave es el pathname del blob y la URL es
  `https://<storeId>.public.blob.vercel-storage.com/<clave>`, con el `storeId`
  sacado de `BLOB_READ_WRITE_TOKEN`; sin ese token el runtime no arranca y el BFF responde 500 desde la primera petición. En la
  base sólo se guarda la clave (`books.cover_key`); `toBook` la convierte en
  `coverUrl` con el adaptador. Las reglas viven en `Library.setCover`
  y `Library.removeCover`, que devuelven el libro actualizado.
- **`GET /api/covers/<clave>`** (`src/app/api/covers/[...key]/route.ts`): sirve
  las imágenes del adaptador `memory` (desarrollo y E2E) como lo haría un bucket
  público: sin sesión (las claves son aleatorias), `image/webp` y caché
  inmutable. Con `blob` o `r2` responde 404: el navegador carga las portadas del store.
- **Claves inmutables**: cada subida usa una clave nueva, `<bookId>/<uuid>.webp`,
  así que una URL de portada nunca cambia de contenido y se cachea un año
  (`Cache-Control: public, max-age=31536000, immutable` con `memory` y `r2`;
  Vercel Blob sólo admite el `max-age`, `cacheControlMaxAge`). Reemplazar o quitar una
  portada, o borrar su libro, borra la imagen anterior (si falla, se registra y
  queda huérfana, sin romper la petición).
- **Navegador** (`src/components/books/`): `CoverEditor`, en la página del libro,
  y `CoverChooser`, en el formulario de un libro nuevo, ofrecen galería o cámara,
  muestran la vista previa antes de guardar y avisan antes de enviar
  (`useCoverPicker` y `prepareCoverFile`: formato por sus bytes y tamaño). Las fotos HEIC
  del iPhone se convierten a JPEG en el navegador con `heic-to`, que se carga
  sólo cuando hace falta. `BookCover` muestra la imagen (un `<img>` normal: ya
  está optimizada) o un marcador de posición.
- **Pruebas**: las de integración usan Sharp real y el adaptador en memoria
  (`bff.coverStorage`, con `read(clave)` para comprobar qué quedó guardado).

### Configurar Vercel Blob (producción, plan gratuito)

Vercel Blob viene con el plan Hobby de Vercel: no pide tarjeta ni otra cuenta.

1. En el panel de Vercel, abrir el proyecto de Rice Reads → pestaña **Storage**
   → **Create Database** → **Blob** → **Continue**.
2. Darle un nombre (p. ej. `rice-reads-covers`), elegir la región más cercana a
   la de las funciones y acceso **Public** (las portadas se cargan con un
   `<img>` sin sesión; sus claves son aleatorias). **Create**.
3. En **Connect Project**, conectar el store al proyecto en los entornos
   **Production** y **Preview** (y **Development** si se quiere probar en
   local). Vercel crea sola la variable `BLOB_READ_WRITE_TOKEN`.
4. `COVER_STORAGE` puede quedar sin definir: en Vercel vale `blob`. Si estaba en
   `r2`, cambiarla a `blob` o borrarla, y quitar las `R2_*`.
5. **Redeploy** del último deploy para que tome la variable. Si falta el token,
   el runtime no arranca: el BFF responde 500 desde la primera petición y los
   logs de la función muestran `COVER_STORAGE=blob needs BLOB_READ_WRITE_TOKEN`.
6. Comprobar: subir, reemplazar y quitar una portada; en **Storage → el store →
   Browser** debe aparecer la imagen nueva y desaparecer la anterior. El uso
   está en **Usage → Blob** (si se acaba la cuota, Vercel avisa: no cobra).

### Configurar R2 (alternativa, pide medio de pago)

R2 pide registrar una tarjeta o PayPal para activarse, aunque no cobra dentro
de sus 10 GB gratuitos.

1. Cloudflare → R2 → **Create bucket** (p. ej. `rice-reads-covers`).
2. En el bucket, **Settings → Custom Domains → Connect Domain** (recomendado:
   cacheable en la CDN de Cloudflare) o, sólo para probar, **Public Development
   URL → Enable** (`https://pub-<hash>.r2.dev`, con límite de peticiones). Esa
   URL, sin barra final, es `R2_PUBLIC_BASE_URL`.
3. **Settings → CORS Policy**: permitir `GET` y `HEAD` desde el origen de la app
   (p. ej. `[{"AllowedOrigins":["https://<tu-app>.vercel.app"],"AllowedMethods":["GET","HEAD"]}]`),
   para que el service worker de la PWA pueda guardar las portadas en caché.
4. R2 → **Manage API tokens → Create API token**, permiso **Object Read &
   Write** limitado a ese bucket: da `R2_ACCESS_KEY_ID` y `R2_SECRET_ACCESS_KEY`.
   `R2_ACCOUNT_ID` es el ID de la cuenta.
5. En Vercel: `COVER_STORAGE=r2` y las cinco variables `R2_*`.

## Recomendaciones

- **Puerto** `RecommendationProvider` (`src/server/recommendations/provider.ts`):
  recibe el historial de lectura (título, autor y valoración de los
  libros leídos), los títulos ya presentes en la biblioteca y el idioma, y devuelve
  `{ title, author, synopsis }[]` (`Recommendation`, en
  `src/shared/recommendations.ts`, salido del esquema Zod
  `recommendationSchema`). Falla siempre con `RecommendationProviderError`:
  `unavailable` (caída, sobrecarga, timeout o cuota agotada) o `failed`
  (respuesta fuera del contrato o petición rechazada). Esa clase no sale del
  backend: `recommendations.ts` la convierte en un fallo de `Outcome`.
- **Adaptadores**, elegidos con `RECOMMENDATION_PROVIDER`
  (`provider-from-env.ts`): `mock` (determinista, sin red: lo usan `pnpm dev`, las
  pruebas y las E2E) y `gemini` (`gemini.ts`, Google AI Studio con
  `@google/genai`): pide salida estructurada con un JSON Schema
  (`responseJsonSchema`, derivado del esquema Zod con `z.toJSONSchema`) y valida la respuesta con ese
  mismo esquema; 20 s de timeout y sin reintentos, para no gastar cuota. Sin
  `RECOMMENDATION_PROVIDER` vale `mock` fuera de Vercel y `gemini` en Vercel:
  un deploy sin `GEMINI_API_KEY` falla al arrancar en vez de servir el mock.
- **Backend** (`recommendations.ts`): `recommendations.recommend(userId, locale)`
  arma la petición desde la biblioteca, devuelve el fallo `"no-history"` sin
  libros leídos y vuelve a quitar, sin mayúsculas ni acentos, lo que ya está en
  la biblioteca aunque la IA lo sugiera. No guarda nada.
- **BFF**: `POST /api/recommendations` (`{ recommendations }`, en el idioma de
  la petición); 409 `NO_READING_HISTORY`, 503 `RECOMMENDATIONS_UNAVAILABLE`,
  502 `RECOMMENDATIONS_FAILED`.
- **Pantalla** `/recommendations` (`src/components/recommendations/`): la
  consulta `recommendationsQuery(locale)` sólo corre cuando el usuario la pide
  (`enabled: false`, sin refresco en segundo plano ni reintentos) y la última
  respuesta queda en caché durante la sesión. Aceptar una recomendación es
  `useAddBook` con `ownership: "wanted"`.
- **Resumen IA** (`book-summaries.ts`, `POST /api/books/:id/summary`): lo pide solo
  el panel del libro cuando no lo hay, se guarda y no se vuelve a pedir
  ([ADR 0008](docs/adr/0008-textos-de-ia-guardados.md)). Cambiar el título o el autor
  lo descarta. No se puede editar. Ocupa 300 caracteres como máximo y la Siguiente
  lectura 400 (`aiTextLimits`): se le pide a la IA y se recorta al guardar.
- **Siguiente lectura** (`next-reads.ts`): marcar un libro como leído la solicita
  dentro de `Library.updateBook`; `POST /api/next-read` hace que la IA elija (una vez
  por solicitud) y `GET /api/next-read` da la guardada. Elige entre los pendientes
  de la biblioteca; si no hay, entre los deseados; si tampoco, propone un libro de
  fuera, con portada de Open Library (`COVER_FINDER`), y `POST /api/next-read/book` lo
  añade a deseados.
- Los textos de la IA se guardan en un solo párrafo (`singleParagraph`) y no repiten
  el título ni el autor, que ya se ven al lado.
- **Pruebas**: el adaptador de Gemini se prueba con respuestas grabadas en
  `test/fixtures/gemini/` (con el formato de la API); el BFF, con
  `startTestBff({ recommendationProvider })` para inyectar otro proveedor.

### Configurar Gemini (producción)

1. [Google AI Studio](https://aistudio.google.com/apikey) → **Create API key**.
2. En Vercel: `RECOMMENDATION_PROVIDER=gemini` y `GEMINI_API_KEY=<la clave>`.
   `GEMINI_MODEL` es opcional (por defecto `gemini-3.5-flash-lite`, del plan
   gratuito). En el plan gratuito Google puede usar las peticiones para mejorar
   sus productos: viajan títulos, autores y las valoraciones
   con su comentario.

## PWA y modo sin conexión

La app se instala en la pantalla de inicio y, sin conexión, se puede consultar
pero no cambiar ([ADR 0005](docs/adr/0005-sin-conexion-solo-lectura.md)).

- **Manifest**: `src/app/manifest.ts` (`/manifest.webmanifest`: nombre, `standalone`,
  `start_url` `/library`, color negro). Los íconos (`public/icons/`, `src/app/icon.svg`,
  `src/app/apple-icon.png`) y el
  favicon son la marca de la cabecera y salen de `scripts/generate-icons.mjs`
  (`node scripts/generate-icons.mjs`) y se commitean.
- **Service worker** ([Serwist](https://serwist.pages.dev), `@serwist/turbopack`): el
  código está en `src/sw/sw.ts` (con su propio `tsconfig`, por los tipos de worker) y
  lo empaqueta con esbuild la ruta `src/app/serwist/[path]/route.ts`, que `next build`
  prerenderiza como `/serwist/sw.js` (con `"use cache"`: Cache Components ignora el
  `dynamic` de Serwist). `SerwistProvider`, en el layout raíz, lo registra **sólo en
  producción**. Qué guarda:
  - **Precaché**: los estáticos de Next, `public/` y la página `/~offline`, que se
    muestra al abrir sin conexión una página nunca visitada.
  - **Portadas**: `CacheFirst` (500, un año) para toda URL `<bookId>/<uuid>.webp`, en Vercel
    Blob (`*.public.blob.vercel-storage.com`), en R2 o en `/api/covers/*` (`isCoverImage` en `src/sw/requests.ts`). Nunca
    `/api/books/:id/cover`.
  - **BFF**: nunca (`NetworkOnly`, `isPrivateApi`): sus datos son del usuario.
  - **Páginas visitadas** (HTML y RSC) con `NetworkFirst` (`defaultCache` de Serwist).
- **Datos** (TanStack Query): `QueryProvider` guarda la caché en IndexedDB
  (`query-persistence.ts`, `idb-keyval`, una semana; `gcTime` igual). El id del
  usuario es el `buster`: la caché de otro usuario se descarta, no se muestra. Lo
  restaurado cuenta como viejo: se ve al momento y se vuelve a pedir en cuanto hay
  conexión. Sin conexión las consultas se pausan y se refrescan solas al volver
  (`refetchOnReconnect`).
- **Cerrar sesión** borra la caché de consultas y las cachés del service worker salvo
  la precaché (`clearOfflineData`, `src/components/offline/offline-data.ts`).
- **Sólo lectura sin conexión**: `OfflineNotice` (en `AppShell`) avisa y, al volver la
  conexión, lo dice un momento. **Toda acción que cambia datos** (crear, editar, borrar,
  subir, cerrar sesión) usa la guarda de `src/components/offline/offline-guard.tsx`:

  ```tsx
  const guard = useOfflineGuard();
  <Button {...guard(mutation.isPending)}>Guardar</Button>
  ```

  `guard(ocupado)` da `disabled` (sin conexión u ocupado) y, sin conexión, enlaza el
  control con el aviso (`aria-describedby`): un solo spread por control, así que no se
  puede olvidar la mitad. `guard.offline` dice si no hay conexión. Un
  enlace a un formulario usa `<RequiresConnectionLink href=…>` en vez de `<Link>`. El
  estado sale de `useIsOnline()` (el `onlineManager` de TanStack Query, empezando por
  `navigator.onLine`).
- **Pruebas**: las E2E del service worker (`e2e/offline.spec.ts`) sólo corren contra el
  build de producción (`pnpm build && CI=1 pnpm test:e2e`) y en Chromium.
- **Dependencias**: `pnpm-workspace.yaml` fuerza una sola versión de `browserslist`
  para `@serwist/turbopack`; con dos, `serwist` se instala dos veces y la página de
  respaldo deja de funcionar en silencio.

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
- **Avisos** ([sonner](https://sonner.emilkowal.ski)): cada hook de mutación que
  guarda algo confirma el cambio desde su propio `onSuccess` con `useConfirm`
  (`src/components/query/use-confirm.ts`): un mensaje del grupo `Toasts` y sus
  valores (`{title}`, `{name}`), tomados de lo guardado.
  Los errores no van en un aviso: se muestran junto al control que falló. El
  `Toaster` (`src/components/layout/toaster.tsx`) vive en `AppShell`, sobre la barra
  inferior en el móvil.
- **Movimiento**: sólo CSS, sin librería. Lo que llega y se posa en su sitio usa la
  utilidad `animate-settle`; las animaciones respetan `prefers-reduced-motion` en
  `globals.css`. Las que dependen de dónde está cada cosa usan `element.animate()` y
  sólo se mueven si `canMove()` (`src/lib/motion.ts`): la portada que viaja al panel
  (`book-flight.ts`), los libros al filtrar (`use-shelf-motion.ts`) y el cambio de
  página (`page-turn.tsx`).
- **Navegación**: `src/components/layout/app-shell.tsx` enmarca todas las páginas de
  `src/app/(client)`, con barra inferior en móvil y todo en la cabecera desde `md`
  (Colecciones y Prestados, desde `lg`; en pantallas menores se llega desde la
  biblioteca). Los destinos están en `src/components/layout/nav-items.ts`. La portada
  es sólo para quien no ha entrado: con sesión, `/` lleva a `/library`. Los objetivos táctiles miden
  al menos 44 px (`size="touch"` e `size="icon-touch"` en `Button`).

## Dirección visual: "Tela y oro"

Toda pantalla nueva sigue esta dirección (y se diseña con la skill
`frontend-design:frontend-design`). La app es un libro
encuadernado: otoño de día (avena, tinta castaña, hoja rojiza y ocre), tela negra mate
estampada en oro de noche.

- **Tipografía** (`next/font`, autoalojadas: funcionan sin conexión): **Ysabeau
  Office** (`font-heading`), una humanista sin remates con las proporciones de Garamond
  y cifras alineadas para los números de una serie, en títulos de página, títulos de
  libro y cabeceras de sección; **Instrument Sans** (`font-sans`) en todo lo demás. Autor de un libro en cursiva. Escala: `text-display` (portada),
  título de página 2–2.5 rem (`PageHeader`), sección `text-lg`–`text-2xl`, cuerpo
  `text-base`/`text-lg` con `leading-relaxed`, líneas de menos de ~75 caracteres.
- **Paleta** (tokens de `src/app/globals.css`; nunca colores sueltos): en claro, Avena
  `#d9cbb8` (`background`), Castaña `#2a1c14` (`foreground`), Hoja `#87391b` en los botones
  (`action`; enlaces y navegación, `primary`, `#7a3216`) y Ocre `#8a5206` en las estrellas y
  la cinta (`gilt`); en oscuro, Tela negra `#100f0f` y Oro `#eab54e` en todo lo anterior. Además:
  `bg-shelf` (el estante), `shadow-book` (la sombra de un libro) y `bg-scrim`
  (detrás de los diálogos), `shadow-shelf` (la del estante) y `shadow-press` (la
  del botón principal), teñidas de Tinta. Las telas de
  encuadernación son `--cloth-1`…`--cloth-5` con su tinta `--cloth-ink` (iguales en
  los dos temas: un libro es un objeto). Los colores que viven fuera del CSS (el
  color de la barra del navegador, que pone `ThemeColor`, el manifest, los íconos) salen de
  `src/lib/brand-colors.ts`, que una prueba compara con `globals.css`. Texto ≥ 4.5:1
  y bordes de controles (`input`) ≥ 3:1 en los dos temas.
- **Lo memorable es el libro**: `BookCover` sin portada dibuja una
  encuadernación de tela ilustrada, con una de dieciocho escenas (`BindingScene`) y las letras en oro
  (tela y escena salen del título; sólo la inicial si mide menos de 6 rem) y los libros
  se apoyan en un estante (`bg-shelf`). El resto de la interfaz es sobrio.
- **Al compartir un enlace** sale una tarjeta con título, descripción e imagen
  (`openGraph` y `twitter` en `src/app/layout.tsx`, `src/app/opengraph-image.jpg`).
  La imagen se vuelve a generar con `pnpm screenshots`.
- **Radios por jerarquía**: portadas `rounded-cover` (3 px, objeto físico),
  controles `rounded-lg`, tarjetas y paneles `rounded-2xl`, chips `rounded-full`.
- **Espaciado**: márgenes de página `px-4` / `md:px-10`, `gap-6`–`gap-8` entre
  bloques, `gap-4` dentro de una tarjeta. Táctil: 44 px mínimo
  (`size="touch"`, `Input` ya mide 44 px).
- **Componentes compartidos**: `PageHeader` (título, entradilla y acciones),
  `EmptyState` (un vacío como invitación a actuar), `QueryView` (el esqueleto de lo que
  viene, error con reintento o los datos: un error de un refresco nunca tapa lo que ya se ve),
  `ConfirmDestructive` (una acción que borra, con su confirmación),
  `BookCover`/`CoverPlaceholder`, y los de `src/components/ui`
  (`FormField`: etiqueta, marca de opcional, pista y error enlazados al control;
  `Chip`/`ChipGroup`; `Select`, un desplegable de pocas opciones, y `Combobox`, uno
  largo en el que se escribe para buscar; `Skeleton`; `buttonVariants` y `textLink` para los enlaces). Todo botón o
  enlace responde al pasar el cursor. El destino actual de la navegación se marca con una cinta de
  marcapáginas, y la misma cinta cuelga de cada aviso.
- **Carga**: nunca un texto ni un spinner a la vista (salvo el botón que agrega un libro, que lo dice). Cada cosa que espera datos tiene su
  esqueleto, con sus mismas medidas, hecho con `Skeleton` (`BookCardSkeleton`, `NextReadSkeleton`…),
  y `LoadingStatus` lo dice solo a los lectores de pantalla. Las páginas usan los mismos en su `loading.tsx`.
- **Avisos**: toda operación que guarda, borra o cierra la sesión lo confirma con `useConfirm`;
  un fallo se dice junto a su control.
- **Tarjeta de libro**: siempre tan alta como su portada; el título se corta a dos líneas,
  las estrellas salen aunque estén vacías y el estado va al pie. Va sobre una superficie suave
  (`bookCardClass`), separada de las demás por espacio y sin líneas, y bajo el cursor crece un poco, y la portada algo más.
- **Hojas de otoño**: `FallingLeaves` deja caer hojas sobre el fondo, detrás de todo,
  en los dos temas. Se detienen con un diálogo abierto, con `prefers-reduced-motion` y desde
  "Acerca de" (`LeavesPicker`, cookie `LEAVES`), que también las oculta.
- **Ancho**: todas las páginas usan `pageClass`, tan ancho como el contenido de la cabecera; el texto
  largo se limita dentro. Solo los formularios de entrar y crear cuenta son una tarjeta estrecha.
- **Movimiento**: además de las hojas, un solo momento orquestado (los libros asentándose en el
  estante de la portada, `LandingShelf`) y movimientos que responden a una acción
  (el panel de filtros que se despliega, las recomendaciones que llegan, diálogos y
  chips). Con `prefers-reduced-motion` nada se desplaza.
- **Sí**: alinear a la izquierda, separar con filetes (`border-t`) en vez de
  apilar tarjetas iguales (las recomendaciones y las colecciones son filas;
  solo los libros de la biblioteca y los préstamos llevan tarjeta), frases cortas y verbos claros. **No**: rótulos en
  mayúsculas sobre los títulos, degradados decorativos, sombras grises
  genéricas, fondos crema, numerar lo que no es una secuencia.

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
| `pnpm screenshots` | Vuelve a capturar las imágenes de este README    |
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
| `COVER_STORAGE`, `BLOB_READ_WRITE_TOKEN`, `R2_*` | Almacenamiento de portadas (`memory`, `blob` o `r2`, ver [Portadas](#portadas)) |
| `RECOMMENDATION_PROVIDER`, `GEMINI_*`     | Proveedor de recomendaciones (`mock` o `gemini`)        |
| `COVER_FINDER`                            | Portada de la siguiente lectura (`openlibrary` o `none`) |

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

  `startTestBff()` apunta el backend a esa base (también expone `db` y `auth`;
  los adaptadores externos son los falsos salvo que se le pasen otros),
  `signUp()` crea cada vez un usuario distinto (o el que se le pase),
  `signOut(headers)` cierra su sesión y `addBook(user, libro?)` añade un libro
  directamente en el backend. La preparación de una prueba va por el backend
  (`bff.addBook`, `bff.collections…`) y sólo lo que se prueba pasa por la
  route handler, con `jsonRequest(método, ruta, { headers, json })` y
  `routeContext(params)` de `@test/bff`. Cada archivo abre su propio PGlite
  con las migraciones en `beforeAll`, por eso `hookTimeout` es de 30 s. Para probar un módulo del backend sin auth,
  `createTestDb()` de `@test/db` da solo la base migrada.
- **Playwright** (`pnpm test:e2e`): pruebas en `e2e/` con tres perfiles, móvil
  Android (Pixel 7), móvil iOS (iPhone 15) y escritorio (Chrome). En local levanta
  `pnpm dev` y, antes de las pruebas, pide una vez cada página y ruta del BFF
  (`e2e/warm-up.ts`) para que el compilador de desarrollo no gaste el tiempo de
  una prueba; corre con dos workers y plazos más largos. En CI, el build de
  producción, con un worker. La primera vez instala los navegadores
  con `pnpm exec playwright install chromium webkit`. El puerto se cambia con `PORT`.
  El servidor de las E2E arranca con una base PGlite en memoria (nueva en cada
  arranque) y un secreto de Better Auth de prueba, así que no necesita Neon ni
  Google; cada prueba se registra con un correo aleatorio.

CI (GitHub Actions) corre lint, typecheck, Vitest, build y Playwright en cada PR.

## Licencia

[MIT](LICENSE) © Mickel Arroz
