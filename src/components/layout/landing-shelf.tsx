"use client";

import { motion } from "motion/react";

import { BookCover } from "@/components/books/book-cover";

/**
 * The hero's shelf: real books, bound the way Rice Reads binds a book without
 * a cover. Heights and the one leaning book make it read as a shelf, not a grid.
 */
const shelf = [
  { title: "Doña Bárbara", author: "Rómulo Gallegos", size: "92%", lean: 0 },
  { title: "Cien años de soledad", author: "Gabriel García Márquez", size: "100%", lean: 0 },
  { title: "Rayuela", author: "Julio Cortázar", size: "86%", lean: 0 },
  { title: "Pedro Páramo", author: "Juan Rulfo", size: "80%", lean: 0 },
  { title: "Ficciones", author: "Jorge Luis Borges", size: "90%", lean: 7 },
] as const;

/** The page's ease: quick to start, settling slowly, like a book set down. */
const settle = [0.22, 1, 0.36, 1] as const;

/**
 * The landing's one orchestrated moment: the books settle onto the shelf one
 * after another. With reduced motion they are simply there.
 */
export function LandingShelf() {
  return (
    <div aria-hidden className="relative">
      <div className="flex items-end justify-center gap-3 px-3 sm:gap-5 sm:px-6">
        {shelf.map((book, i) => (
          <motion.div
            key={book.title}
            // On a phone three books stand overlapped, wide enough to show their
            // titles; from `sm` all five stand apart.
            className="flex min-w-0 origin-bottom-right items-end justify-center max-sm:w-30 max-sm:flex-none max-sm:not-first:-ml-5 max-sm:nth-[n+4]:hidden sm:max-w-44 sm:flex-1"
            initial={{ opacity: 0, y: 18, rotate: book.lean }}
            animate={{ opacity: 1, y: 0, rotate: book.lean }}
            transition={{ duration: 0.7, ease: settle, delay: i * 0.09 + 0.12 }}
          >
            <BookCover book={{ ...book, coverUrl: null }} className="shrink-0" style={{ width: book.size }} />
          </motion.div>
        ))}
      </div>
      <div className="h-3 rounded-sm bg-shelf shadow-shelf" />
    </div>
  );
}
