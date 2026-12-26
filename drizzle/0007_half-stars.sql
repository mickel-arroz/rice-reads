ALTER TABLE "books" DROP CONSTRAINT "books_rating_stars_range";--> statement-breakpoint
ALTER TABLE "books" ALTER COLUMN "rating_stars" SET DATA TYPE numeric(2, 1);--> statement-breakpoint
ALTER TABLE "books" ADD CONSTRAINT "books_rating_stars_range" CHECK ("books"."rating_stars" between 0.5 and 5 and "books"."rating_stars" * 2 = trunc("books"."rating_stars" * 2));