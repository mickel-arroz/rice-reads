import { defineConfig } from "drizzle-kit";

// Migrations are versioned SQL files in ./drizzle, generated from the schema with
// `pnpm db:generate` and applied with `pnpm db:migrate` (Neon) or automatically
// when the app or a test opens a PGlite database.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema/index.ts",
  out: "./drizzle",
  // Migrations need Neon's direct connection, not the pooler.
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "" },
  strict: true,
  verbose: true,
});
