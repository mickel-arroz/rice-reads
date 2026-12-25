/**
 * Which requests the service worker treats specially. Plain functions of URLs
 * (no worker globals) so they can be tested and typechecked with the app.
 */

/** `<bookId>/<uuid>.webp`, the immutable key of a Portada (see `Library.setCover`). */
const COVER_KEY = /\/[^/]+\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/i;

/**
 * A Portada image, recognised by its key whatever the origin: in Vercel Blob
 * (`https://<store>.public.blob.vercel-storage.com/<key>`), in R2
 * (`<R2_PUBLIC_BASE_URL>/<key>`) or served by the app (`/api/covers/<key>`). Its URL never changes content, so it can
 * be cached for good. Never the upload endpoint `/api/books/:id/cover`.
 */
export function isCoverImage(url: URL): boolean {
  return COVER_KEY.test(url.pathname);
}

/**
 * A call to the BFF: it answers with the signed-in user's data, which must
 * not outlive the session in a shared cache (TanStack Query keeps its own,
 * per user, in IndexedDB).
 */
export function isPrivateApi(url: URL, appOrigin: URL): boolean {
  return url.origin === appOrigin.origin && url.pathname.startsWith("/api/") && !isCoverImage(url);
}
