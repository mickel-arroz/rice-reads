// Llena la biblioteca de una cuenta de prueba en el servidor de desarrollo, para
// ver la app con muchos libros: `node scripts/seed-dev.mjs [http://localhost:3000]`.
// Solo acepta una dirección local, así que nunca toca datos reales.

const origin = new URL(process.argv[2] ?? "http://localhost:3000").origin;
if (!["localhost", "127.0.0.1"].includes(new URL(origin).hostname)) {
  throw new Error(`Solo se puede sembrar un servidor local, no ${origin}.`);
}

const account = { name: "Lectora de prueba", email: "lectora@example.com", password: "biblioteca-de-prueba" };

const headers = { "content-type": "application/json", origin };
const post = (path, body) =>
  fetch(`${origin}${path}`, { method: "POST", headers, body: JSON.stringify(body) });

let session = await post("/api/auth/sign-up/email", account);
if (!session.ok) session = await post("/api/auth/sign-in/email", account);
if (!session.ok) throw new Error(`No se pudo entrar: ${session.status} ${await session.text()}`);
headers.cookie = session.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");

const { libraryTotal } = await (await fetch(`${origin}/api/books?limit=1`, { headers })).json();
if (libraryTotal > 0) {
  console.log(`La cuenta ${account.email} ya tiene ${libraryTotal} libros.`);
  process.exit();
}

const singles = [
  ["Cien años de soledad", "Gabriel García Márquez"],
  ["Rayuela", "Julio Cortázar"],
  ["Ficciones", "Jorge Luis Borges"],
  ["Pedro Páramo", "Juan Rulfo"],
  ["La casa de los espíritus", "Isabel Allende"],
  ["Los detectives salvajes", "Roberto Bolaño"],
  ["Crónica de una muerte anunciada", "Gabriel García Márquez"],
  ["Doña Bárbara", "Rómulo Gallegos"],
  ["Meditaciones", "Marco Aurelio"],
  ["El hombre en busca de sentido", "Viktor E. Frankl"],
];
const series = [
  ["El archivo de las tormentas", "Brandon Sanderson", ["El camino de los reyes", "Palabras radiantes", "Juramentada", "El ritmo de la guerra", "Viento y verdad"]],
  ["Nacidos de la bruma", "Brandon Sanderson", ["El imperio final", "El pozo de la ascensión", "El héroe de las eras", "Aleación de ley", "Sombras de identidad", "Brazales de duelo", "El metal perdido"]],
  ["Canción de hielo y fuego", "George R. R. Martin", ["Juego de tronos", "Choque de reyes", "Tormenta de espadas", "Festín de cuervos", "Danza de dragones"]],
  ["Las crónicas de Narnia", "C. S. Lewis", ["El sobrino del mago", "El león, la bruja y el armario", "El caballo y el muchacho", "El príncipe Caspian", "La travesía del viajero del alba", "La silla de plata", "La última batalla"]],
  ["Mundodisco", "Terry Pratchett", Array.from({ length: 41 }, (_, i) => `Novela del Mundodisco número ${i + 1}`)],
];
const books = [
  ...singles.map(([title, author]) => ({ title, author })),
  ...series.flatMap(([name, author, titles]) =>
    titles.map((title, index) => ({ title: `${title} (${name} ${index + 1})`, author })),
  ),
];
const statuses = ["pending", "read", "pending", "reading", "read", "pending", "abandoned"];

for (const [index, book] of books.entries()) {
  const status =
    index % 9 === 8
      ? { ownership: "wanted" }
      : index % 13 === 12
        ? { readingStatus: "read", ownership: "lent", loan: { to: "Ana", since: "2026-11-02" } }
        : { readingStatus: index > 10 && index % 7 === 3 ? "pending" : statuses[index % 7] };
  const response = await post("/api/books", { ...book, ...status });
  if (!response.ok) throw new Error(`${book.title}: ${response.status} ${await response.text()}`);
}
console.log(`${books.length} libros en la cuenta ${account.email} (la contraseña está en este script).`);
