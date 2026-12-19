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
Una entrada en la biblioteca de un usuario, con título, autor, categoría,
descripción y portada. Dos usuarios con la misma obra tienen dos libros distintos.
_Avoid_: Ejemplar, item, obra, título (como sustantivo)

**Autor**:
El nombre de quien escribió un libro, tal como el usuario lo escribe. No es una
entidad propia: dos libros comparten autor sólo si el texto coincide.
_Avoid_: Escritor

**Categoría**:
Un género de una lista fija basada en las clasificaciones estándar del mercado
editorial. Un libro puede tener varias categorías; el usuario no puede crearlas.
_Avoid_: Género, etiqueta, tag

**Estado de lectura**:
Hasta dónde llegó el usuario con un libro: pendiente, leyendo, leído o abandonado.
Un libro deseado no tiene estado de lectura.
_Avoid_: Estatus, progreso

**Posesión**:
Si el usuario tiene el libro: deseado, en mi biblioteca, prestado o vendido. Es
independiente del estado de lectura: un libro leído puede estar prestado o vendido.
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
Un libro que la IA sugiere leer, con autor, categoría y sinopsis, a partir de los
libros que el usuario ya leyó. No forma parte de la biblioteca hasta que el usuario
lo añade.
_Avoid_: Sugerencia, suggestion
