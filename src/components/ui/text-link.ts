import { cva } from "class-variance-authority";

/**
 * The classes of a link that is text (a title, a word in a sentence), for
 * <Link>, <a> and `BookLink`. A link that looks like a button uses
 * `buttonVariants` instead. Every link of the app answers to the pointer
 * through one of the two.
 */
export const textLink = cva(
  "rounded-sm underline-offset-4 transition-colors outline-none hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50",
  {
    variants: {
      tone: {
        /** The colour of the text around it: a book's title. */
        plain: "",
        /** Told apart from the sentence it is in. */
        accent: "font-medium text-primary underline decoration-primary/40 hover:decoration-current",
      },
    },
    defaultVariants: { tone: "plain" },
  },
);
