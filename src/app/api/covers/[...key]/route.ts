import { apiError } from "@/app/api/_lib/errors";
import { coverCacheControl } from "@/server/covers/cover-storage";
import { getRuntime } from "@/server/runtime";

/**
 * Serves Portada images kept in memory (`COVER_STORAGE=memory`: development
 * and E2E). Like a public Blob store, it needs no session: keys are random.
 * With `blob` or `r2` the browser loads covers from the store, so this answers 404.
 */
export async function GET(request: Request, { params }: RouteContext<"/api/covers/[...key]">) {
  const { key } = await params;
  const { coverStorage } = await getRuntime();
  const image = coverStorage.kind === "memory" ? coverStorage.read(key.join("/")) : undefined;
  if (!image) return apiError(request, "NOT_FOUND");
  return new Response(image, {
    headers: { "content-type": "image/webp", "cache-control": coverCacheControl },
  });
}
