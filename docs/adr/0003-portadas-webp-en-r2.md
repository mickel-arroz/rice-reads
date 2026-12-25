# Portadas: máximo 4 MB, convertidas a WebP en el servidor y guardadas en R2

> El almacenamiento en R2 queda sustituido por Vercel Blob
> ([ADR 0006](0006-portadas-en-vercel-blob.md)); el resto sigue vigente.

Se acepta cualquier formato de imagen de hasta 4 MB; el servidor la redimensiona y
la convierte siempre a WebP con Sharp antes de subirla a Cloudflare R2, y en la
base sólo se guarda su clave en el bucket (la URL se deriva de ella). El límite de 4 MB queda por debajo del máximo de
~4.5 MB por petición de las funciones de Vercel. Las fotos HEIC de iPhone se
convierten a JPEG en el navegador antes de subirlas, porque Sharp en Vercel no
lee HEIC.

## Considered Options

- Vercel Blob: más simple, pero cuota gratuita mucho menor que los 10 GB de R2.
- Cloudinary: optimiza por sí mismo, pero añade un proveedor con créditos y
  dejaría Sharp sin uso.
- Guardar la imagen en Postgres: infla la base y agota la cuota gratis de Neon.
