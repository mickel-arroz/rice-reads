# Portadas guardadas en Vercel Blob en vez de R2

Sustituye la parte de almacenamiento del ADR 0003: las portadas se guardan en un
store público de Vercel Blob, incluido en el plan Hobby de Vercel, y no en
Cloudflare R2, que pide registrar una tarjeta o PayPal para activarse aunque no
cobre dentro de su cuota gratuita, y el proyecto sólo usa planes gratuitos sin
medio de pago. El resto del ADR 0003 sigue en pie: máximo 4 MB, conversión a
WebP con Sharp en el servidor y HEIC convertido en el navegador.

El pathname del blob es la clave de la portada (`<bookId>/<uuid>.webp`, sin
sufijo aleatorio): en la base sólo se guarda la clave, y su URL pública,
`https://<storeId>.public.blob.vercel-storage.com/<clave>`, se deriva de ella y
del ID del store que lleva `BLOB_READ_WRITE_TOKEN`. Cada subida usa una clave
nueva, así que la URL es inmutable y se cachea un año (ADR 0005).

## Considered Options

- Cloudflare R2: cuota gratuita mayor (10 GB), pero exige un medio de pago. El
  adaptador `r2` se mantiene y se elige con `COVER_STORAGE=r2`.
- Guardar la URL que devuelve `put` en vez de la clave: ataría la base al store
  y al proveedor; la clave sirve con cualquier adaptador.

## Consequences

La cuota gratuita de Vercel Blob es mucho menor que la de R2; con portadas WebP
de 800 px (decenas de KB) alcanza para una biblioteca personal. En Vercel, sin
`COVER_STORAGE` se usa `blob`, y sin `BLOB_READ_WRITE_TOKEN` el runtime no
arranca (el BFF responde 500 desde la primera petición) en vez de guardar las
portadas en memoria y perderlas. Vercel Blob sólo deja fijar el `max-age`, así
que sus portadas no llevan `immutable`; el service worker las cachea igual un año.
