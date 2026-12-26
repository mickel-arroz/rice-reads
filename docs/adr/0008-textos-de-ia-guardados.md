# La IA escribe una vez y se guarda

El Resumen IA y la Siguiente lectura se piden una sola vez y se guardan en
Postgres. El resumen se pide al crear el libro (o la primera vez que se abre uno
que no lo tiene) y sólo se descarta si cambian el título o el autor. La Siguiente
lectura se pide sólo cuando un libro pasa a leído, nunca de forma programada. Así
el gasto depende de lo que hace el usuario, no de cuántas veces abre la app, y
cabe en el plan gratuito de Google AI Studio.

Se le pide a la IA que no pase de 300 caracteres en el resumen ni de 400 en la
Siguiente lectura, y se recorta al guardar (por la última frase entera) si se pasa.

La portada de un libro sugerido no la busca la IA, que inventaría la dirección:
el servidor la pide a Open Library (gratis, sin clave) con el título y el autor.

## Considered Options

- Generar al mostrar: gasta cuota en cada visita y el texto cambia cada vez.
- Una tarea programada: gasta aunque el usuario no haya leído nada nuevo.
- Google Books para las portadas: pide clave y tiene cuota diaria.
