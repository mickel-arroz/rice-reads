/// <reference lib="esnext" />
/// <reference lib="webworker" />
// The service worker (ADR 0005), bundled by `src/app/serwist/[path]/route.ts`
// and typechecked on its own (`src/sw/tsconfig.json`): worker globals clash
// with the DOM's.
import { defaultCache } from "@serwist/turbopack/worker";
import {
  CacheFirst,
  CacheableResponsePlugin,
  ExpirationPlugin,
  NetworkOnly,
  Serwist,
  type PrecacheEntry,
  type SerwistGlobalConfig,
} from "serwist";

import { isCoverImage, isPrivateApi } from "./requests";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const appOrigin = new URL(self.location.origin);

const serwist = new Serwist({
  // The app shell: Next's static assets, `public/` and the offline page.
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  // The first matching rule wins.
  runtimeCaching: [
    {
      // A Portada's URL never changes content: once seen, it is read from the
      // cache. Opaque (status 0) answers count too: Vercel Blob (or R2) images
      // load cross-origin.
      matcher: ({ url }) => isCoverImage(url),
      handler: new CacheFirst({
        cacheName: "covers",
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({ maxEntries: 500, maxAgeSeconds: 60 * 60 * 24 * 365, purgeOnQuotaError: true }),
        ],
      }),
    },
    {
      // The BFF answers with the user's data: never kept here (TanStack Query
      // saves it per user in IndexedDB). Includes `/api/books/:id/cover`.
      matcher: ({ url }) => isPrivateApi(url, appOrigin),
      handler: new NetworkOnly(),
    },
    // Visited pages and their RSC payloads (network first), static assets…
    ...defaultCache,
  ],
  // A page never visited, opened offline.
  fallbacks: {
    entries: [{ url: "/~offline", matcher: ({ request }) => request.destination === "document" }],
  },
});

serwist.addEventListeners();
