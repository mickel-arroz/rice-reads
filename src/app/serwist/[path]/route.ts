import { spawnSync } from "node:child_process";

import { createSerwistRoute } from "@serwist/turbopack";
import { cacheLife } from "next/cache";

/** Changes with every deploy, so the precached offline page is refreshed. */
const revision =
  process.env.VERCEL_GIT_COMMIT_SHA ??
  (spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" }).stdout?.trim() || crypto.randomUUID());

const serwist = createSerwistRoute({
  additionalPrecacheEntries: [{ url: "/~offline", revision }],
  swSrc: "src/sw/sw.ts",
  useNativeEsbuild: true,
});

const ONE_YEAR_S = 60 * 60 * 24 * 365;

/**
 * Bundles a service worker file (esbuild, plus the precache manifest read
 * from `.next/static`). Cached for the deploy's lifetime, so `next build`
 * prerenders it: at runtime neither esbuild nor the build folder is needed.
 * (Cache Components ignores Serwist's `dynamic = "force-static"`.)
 */
async function serwistFile(path: string): Promise<{ body: string; contentType: string }> {
  "use cache";
  cacheLife({ stale: ONE_YEAR_S, revalidate: ONE_YEAR_S, expire: 2 * ONE_YEAR_S });
  const response = await serwist.GET(new Request(`http://localhost/serwist/${path}`), {
    params: Promise.resolve({ path }),
  });
  return { body: await response.text(), contentType: response.headers.get("Content-Type") ?? "text/plain" };
}

export const generateStaticParams = serwist.generateStaticParams;

/** Serves the service worker at /serwist/sw.js (and its source map), with scope `/`. */
export async function GET(_request: Request, { params }: RouteContext<"/serwist/[path]">) {
  const { path } = await params;
  const { body, contentType } = await serwistFile(path);
  return new Response(body, {
    headers: { "Content-Type": contentType, "Service-Worker-Allowed": "/", "Cache-Control": "no-cache" },
  });
}
