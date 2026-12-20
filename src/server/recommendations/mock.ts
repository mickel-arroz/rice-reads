import "server-only";

import type { Locale } from "@/i18n/locale";
import { normalizeForSearch } from "@/server/library/search-text";
import type { CategoryCode } from "@/shared/categories";
import type { Recommendation } from "@/shared/recommendations";

import type { RecommendationProvider } from "./provider";

type CatalogBook = {
  author: string;
  categories: CategoryCode[];
  title: Record<Locale, string>;
  synopsis: Record<Locale, string>;
};

// A fixed shelf of well-known books, with titles and synopses in both languages.
const catalog: CatalogBook[] = [
  {
    author: "Carlos Ruiz Zafón",
    categories: ["F"],
    title: { es: "La sombra del viento", en: "The Shadow of the Wind" },
    synopsis: {
      es: "En la Barcelona de posguerra, Daniel descubre en el Cementerio de los Libros Olvidados una novela cuyo autor parece haber sido borrado del mundo.",
      en: "In post-war Barcelona, young Daniel finds a novel in the Cemetery of Forgotten Books whose author seems to have been erased from the world.",
    },
  },
  {
    author: "Juan Rulfo",
    categories: ["F"],
    title: { es: "Pedro Páramo", en: "Pedro Páramo" },
    synopsis: {
      es: "Juan Preciado viaja a Comala para buscar a su padre y encuentra un pueblo habitado por murmullos y fantasmas.",
      en: "Juan Preciado travels to Comala to find his father and discovers a town inhabited by whispers and ghosts.",
    },
  },
  {
    author: "Ursula K. Le Guin",
    categories: ["F"],
    title: { es: "Los desposeídos", en: "The Dispossessed" },
    synopsis: {
      es: "Un físico deja su mundo anarquista para visitar el planeta rico del que sus antepasados huyeron, y pone a prueba lo que significa ser libre.",
      en: "A physicist leaves his anarchist moon for the wealthy planet his ancestors fled, and tests what it means to be free.",
    },
  },
  {
    author: "Marjane Satrapi",
    categories: ["X", "D"],
    title: { es: "Persépolis", en: "Persepolis" },
    synopsis: {
      es: "Las memorias en viñetas de una niña que crece en Irán durante la revolución islámica y la guerra.",
      en: "The graphic memoir of a girl growing up in Iran during the Islamic Revolution and the war that followed.",
    },
  },
  {
    author: "Yuval Noah Harari",
    categories: ["N", "J"],
    title: { es: "Sapiens. De animales a dioses", en: "Sapiens: A Brief History of Humankind" },
    synopsis: {
      es: "Un recorrido por la historia de la humanidad, desde los primeros cazadores-recolectores hasta las revoluciones que nos trajeron hasta hoy.",
      en: "A sweeping history of humankind, from the first hunter-gatherers to the revolutions that shaped the modern world.",
    },
  },
  {
    author: "Viktor E. Frankl",
    categories: ["Q", "V"],
    title: { es: "El hombre en busca de sentido", en: "Man's Search for Meaning" },
    synopsis: {
      es: "Un psiquiatra superviviente de los campos de concentración reflexiona sobre cómo encontrar sentido incluso en el sufrimiento.",
      en: "A psychiatrist who survived the concentration camps reflects on finding meaning even in the midst of suffering.",
    },
  },
  {
    author: "Stephen Hawking",
    categories: ["P"],
    title: { es: "Breve historia del tiempo", en: "A Brief History of Time" },
    synopsis: {
      es: "Del big bang a los agujeros negros, una explicación clara de las grandes preguntas sobre el origen y el destino del universo.",
      en: "From the big bang to black holes, a clear account of the big questions about the origin and fate of the universe.",
    },
  },
  {
    author: "Antoine de Saint-Exupéry",
    categories: ["F", "Y"],
    title: { es: "El principito", en: "The Little Prince" },
    synopsis: {
      es: "Un aviador perdido en el desierto conoce a un pequeño príncipe que le cuenta sus viajes por otros planetas.",
      en: "A pilot stranded in the desert meets a little prince who tells him about his journeys across other planets.",
    },
  },
];

const recommendationCount = 5;

/**
 * The deterministic provider for development and tests: no network, no quota.
 * It recommends from a fixed shelf, books that share categories with the
 * reading history first, skipping the titles already in the library.
 */
export function createMockRecommendationProvider(): RecommendationProvider {
  return {
    async recommend({ history, excludeTitles, locale }) {
      const readCategories = new Set(history.flatMap((book) => book.categories));
      const excluded = new Set(excludeTitles.map(normalizeForSearch));
      const affinity = (book: CatalogBook) => book.categories.filter((code) => readCategories.has(code)).length;
      return catalog
        .filter((book) => !excluded.has(normalizeForSearch(book.title[locale])))
        .map((book, index) => ({ book, index, affinity: affinity(book) }))
        .sort((a, b) => b.affinity - a.affinity || a.index - b.index)
        .slice(0, recommendationCount)
        .map(({ book }): Recommendation => ({
          title: book.title[locale],
          author: book.author,
          categories: book.categories,
          synopsis: book.synopsis[locale],
        }));
    },
  };
}
