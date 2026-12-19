# Una sola app de Next.js: BFF en `app/api` y backend interno en `src/server`

El navegador nunca habla con el backend real: llama sólo a las route handlers de
`src/app/api/*` (el BFF), que validan la sesión y delegan en módulos de
`src/server/*` marcados `server-only`, sin URL propia. Todo vive en una única app
de Next.js con un solo deploy en Vercel, igual que `to-do-priority`, que ya
funciona así en producción.

## Considered Options

- Next.js + backend Fastify aparte (dos proyectos de Vercel del mismo repo), con un
  secreto compartido entre BFF y backend: más piezas y una URL de backend pública
  que proteger, sin beneficio mientras no haga falta escalar el backend por
  separado.

## Consequences

`src/server/` no debe importar nada de Next.js, para poder extraerlo a un servicio
propio sin reescribirlo si algún día hiciera falta.
