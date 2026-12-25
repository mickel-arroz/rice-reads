import "server-only";

// The whole database schema. drizzle-kit reads this file to generate migrations,
// and the Drizzle client is typed with it: every new table module is re-exported
// here.
export * from "./auth";
export * from "./library";
