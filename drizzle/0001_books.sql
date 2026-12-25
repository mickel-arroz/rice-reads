CREATE TYPE "public"."ownership" AS ENUM('wanted', 'owned', 'lent', 'sold');--> statement-breakpoint
CREATE TYPE "public"."reading_status" AS ENUM('pending', 'reading', 'read', 'abandoned');--> statement-breakpoint
CREATE TABLE "book_categories" (
	"book_id" uuid NOT NULL,
	"code" text NOT NULL,
	CONSTRAINT "book_categories_book_id_code_pk" PRIMARY KEY("book_id","code")
);
--> statement-breakpoint
CREATE TABLE "books" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"author" text NOT NULL,
	"description" text,
	"search_text" text NOT NULL,
	"cover_key" text,
	"reading_status" "reading_status" DEFAULT 'pending',
	"ownership" "ownership" DEFAULT 'owned' NOT NULL,
	"lent_to" text,
	"lent_since" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "book_categories" ADD CONSTRAINT "book_categories_book_id_books_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "books" ADD CONSTRAINT "books_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "book_categories_code_idx" ON "book_categories" USING btree ("code");--> statement-breakpoint
CREATE INDEX "books_user_id_created_at_idx" ON "books" USING btree ("user_id","created_at");