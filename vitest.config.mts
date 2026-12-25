import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// `server-only` throws outside a React Server Components bundle, so tests swap it
// for an empty module. Next.js still enforces it at build time.
const serverOnlyStub = fileURLToPath(new URL("./test/server-only-stub.ts", import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    alias: { "server-only": serverOnlyStub },
  },
  test: {
    // Many files open their own PGlite and apply every migration in `beforeAll`,
    // in parallel: on a busy machine that outgrows Vitest's 10 s default.
    hookTimeout: 30_000,
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["src/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "dom",
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
          setupFiles: ["./test/setup-dom.ts"],
        },
      },
    ],
  },
});
