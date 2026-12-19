# Sincronización entre dispositivos por refresco, sin servicio de tiempo real

Un cambio hecho en un dispositivo aparece en los demás porque cada pestaña vuelve
a pedir sus datos al recuperar visibilidad y periódicamente (cada ~20–30 s)
mientras está visible; entre pestañas del mismo dispositivo el aviso es inmediato
por `BroadcastChannel`. Se acepta un retraso de segundos entre dispositivos a
cambio de no añadir proveedores: en una biblioteca personal no hace falta
inmediatez.

Es una desviación deliberada de `to-do-priority` (su ADR 0010 usa Supabase
Realtime Broadcast), que aquí no aplica porque Neon no tiene tiempo real.

## Considered Options

- Supabase sólo para Realtime: tercer proveedor y la misma pausa por inactividad.
- Ably o Pusher en plan gratis: otro proveedor y otras claves.
- SSE desde una función de Vercel: consume tiempo de función y se corta por timeout.
