import type { NextConfig } from "next";
import { withSerwist } from "@serwist/turbopack";
import createNextIntlPlugin from "next-intl/plugin";

// Wires src/i18n/request.ts as next-intl's per-request config.
const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The dev indicator floats over a screen corner, and every corner of the app
  // shell holds a control (header preferences, bottom navigation, "back to top"). Build and
  // runtime errors still open the dev overlay.
  devIndicators: false,
  // PGlite (the local database when DATABASE_URL is unset) loads its WebAssembly
  // and data files from its own package folder, so it must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// withSerwist keeps esbuild (which bundles the service worker) out of the server bundle.
export default withNextIntl(withSerwist(nextConfig));
