# Neon + Better Auth en vez de Supabase

Los datos viven en Postgres en Neon (con Drizzle) y la autenticación (correo y
contraseña, Google) la lleva Better Auth dentro de `src/server`, con sus tablas en
la misma base. Se descarta Supabase, aunque `to-do-priority` lo usa, porque su plan
gratis pausa el proyecto tras ~7 días sin uso y la app de portafolio aparecería
caída; Neon se suspende pero despierta sola en la siguiente consulta.

## Considered Options

- Supabase (base, auth, storage y realtime juntos): un solo proveedor, pero la
  pausa por inactividad.
- Neon Auth: menos código, pero ata la autenticación al proveedor de la base.
- Bases NoSQL (MongoDB Atlas, Firestore): los datos son relacionales (colecciones
  muchos a muchos, filtros por autor y categoría).

## Consequences

Neon no guarda archivos ni ofrece tiempo real: las portadas van a un almacenamiento de objetos (ADR 0003, ADR 0006) y
la sincronización entre dispositivos se resuelve sin push (ADR 0004).
