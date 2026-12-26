# La biblioteca se pide por lotes, con un cursor

`/library` ya no descarga la biblioteca entera: pide lotes de 24 libros según se
desplaza la página. La búsqueda, los filtros, el orden y el total se resuelven en
el backend sobre toda la biblioteca, así que el resultado no depende de lo que
esté cargado.

Cada lote trae un cursor opaco: la posición del último libro dentro del orden
pedido, no un número de página. Si entre dos lotes se añade o se borra un libro,
ninguno se repite ni se salta. Título y autor se ordenan con `compareText` en el
servidor (Postgres no ordena igual que el navegador), así que para cada lote se
leen sólo las claves de orden de toda la lista y las filas completas del lote.
Con bibliotecas personales de cientos o pocos miles de libros eso es barato.

## Consequences

- Sin conexión sólo se leen los lotes que ya se cargaron
  ([ADR 0005](0005-sin-conexion-solo-lectura.md)).
- Refrescar ([ADR 0004](0004-sincronizacion-por-refresco-sin-tiempo-real.md))
  vuelve a pedir todos los lotes cargados: el intervalo crece con ellos.

## Considered Options

- `OFFSET`: repite o salta libros cuando la lista cambia entre lotes.
- Ordenar con una colación de Postgres: el orden cambiaría entre Neon, PGlite y el navegador.
- Descargar todo y mostrar por partes: es lo que se quería evitar.
