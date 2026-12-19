# Modo sin conexión de sólo lectura

Sin conexión, la PWA muestra la biblioteca y las portadas desde la caché local
(IndexedDB y service worker), pero no permite crear, editar ni borrar: esas
acciones se deshabilitan hasta recuperar la conexión. Se descarta la edición sin
conexión con cola de cambios porque obliga a resolver conflictos entre
dispositivos y a guardar portadas pendientes de subir, demasiado coste para una
biblioteca personal.
