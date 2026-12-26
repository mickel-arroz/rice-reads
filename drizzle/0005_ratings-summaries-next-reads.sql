CREATE TABLE "next_reads" (
	"user_id" text PRIMARY KEY NOT NULL,
	"finished_book_id" uuid NOT NULL,
	"status" text DEFAULT 'requested' NOT NULL,
	"asked_at" timestamp with time zone,
	"book_id" uuid,
	"suggestion" jsonb,
	"reason" text
);
--> statement-breakpoint
ALTER TABLE "books" ADD COLUMN "summary" text;--> statement-breakpoint
ALTER TABLE "books" ADD COLUMN "summary_requested_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "books" ADD COLUMN "rating_stars" smallint;--> statement-breakpoint
ALTER TABLE "books" ADD COLUMN "rating_comment" text;--> statement-breakpoint
ALTER TABLE "next_reads" ADD CONSTRAINT "next_reads_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "next_reads" ADD CONSTRAINT "next_reads_finished_book_id_books_id_fk" FOREIGN KEY ("finished_book_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "next_reads" ADD CONSTRAINT "next_reads_book_id_books_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "books" ADD CONSTRAINT "books_rating_stars_range" CHECK ("books"."rating_stars" between 1 and 5);--> statement-breakpoint
ALTER TABLE "books" ADD CONSTRAINT "books_rating_comment_needs_stars" CHECK ("books"."rating_comment" is null or "books"."rating_stars" is not null);