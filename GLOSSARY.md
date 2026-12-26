# Rice Reads

Biblioteca personal para catalogar los libros de cada usuario, seguir sus lecturas,
agruparlos en colecciones y recibir recomendaciones de lectura generadas por IA.

## Language

### Biblioteca

**Biblioteca**:
El conjunto de libros de un usuario. Cada usuario tiene una sola y nadie más puede
verla.
_Avoid_: Catálogo, inventario, estantería

**Libro**:
Una entrada en la biblioteca de un usuario, con título, autor,
portada y resumen IA. Dos usuarios con la misma obra tienen dos libros distintos.
_Avoid_: Ejemplar, item, obra, título (como sustantivo)

**Autor**:
El nombre de quien escribió un libro, tal como el usuario lo escribe. No es una
entidad propia: dos libros comparten autor sólo si el texto coincide.
_Avoid_: Escritor

**Resumen IA**:
Un párrafo corto y sin spoilers sobre un libro, escrito por la IA una sola vez. El
usuario no puede editarlo.
_Avoid_: Descripción, sinopsis (la de una recomendación)

**Valoración**:
La nota que el usuario pone a un libro leído o abandonado, de 0,5 a 5 estrellas de
media en media, con un comentario opcional. Guía a la IA.
_Avoid_: Calificación, puntuación, reseña

**Estado de lectura**:
Hasta dónde llegó el usuario con un libro: pendiente, leyendo, leído o abandonado.
Un libro deseado no tiene estado de lectura.
_Avoid_: Estatus, progreso

**Posesión**:
Si el usuario tiene el libro: deseado, en mi biblioteca, prestado o ya no lo tengo
(vendido, regalado o perdido; `sold` en el código). Es independiente del estado de
lectura: un libro leído puede estar prestado o ya no tenerse.
_Avoid_: Estatus, disponibilidad, estado (a secas)

**Libro deseado**:
Un libro que el usuario aún no tiene y quiere conseguir.
_Avoid_: Wishlist, lista de deseos (como término)

**Historial de lectura**:
Los libros leídos de un usuario, tenga o no todavía el libro. Es la base de las
recomendaciones.
_Avoid_: Lecturas, historial (a secas)

**Préstamo**:
El registro de que un libro del usuario está en manos de otra persona: a quién se
prestó y desde cuándo.
_Avoid_: Alquiler

**Portada**:
La imagen de un libro, guardada siempre en una versión optimizada.
_Avoid_: Cover, imagen, foto

**Colección**:
Una agrupación de libros creada y nombrada por el usuario. Un libro puede estar en
varias colecciones o en ninguna.
_Avoid_: Lista, estante, carpeta

### Recomendaciones

**Recomendación**:
Un libro que la IA sugiere leer, con autor y sinopsis, a partir de los
libros que el usuario ya leyó y de sus valoraciones. No forma parte de la biblioteca hasta que el usuario
lo añade.
_Avoid_: Sugerencia, suggestion

**Siguiente lectura**:
El único libro que la IA propone leer después del último que el usuario marcó como
leído: uno pendiente de su biblioteca, si no uno deseado, y si no uno de fuera.
_Avoid_: Próximo libro, recomendación (que es un libro de fuera, en Descubrir)
