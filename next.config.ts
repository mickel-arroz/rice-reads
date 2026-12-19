import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Wires src/i18n/request.ts as next-intl's per-request config.
const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The dev indicator floats over a screen corner, and every corner of the app
  // shell holds a control (sidebar preferences, bottom navigation). Build and
  // runtime errors still open the dev overlay.
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
