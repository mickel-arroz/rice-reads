import { readJsonBody } from "@/app/api/_lib/json-body";
import { outcomeResponse } from "@/app/api/_lib/respond";
import { withUser } from "@/app/api/_lib/with-user";
import { getRuntime } from "@/server/runtime";
import { collectionInputSchema } from "@/shared/collections";

type Context = RouteContext<"/api/collections/[id]">;

/**
 * Renames a collection (`collectionInputSchema`) and returns it; 404 if it isn't
 * the user's, 409 `COLLECTION_NAME_TAKEN` if another of theirs has that name.
 */
export const PATCH = withUser<Context>(async (request, user, { params }) => {
  const { id } = await params;
  const body = await readJsonBody(request, collectionInputSchema);
  if (!body.ok) return body.response;
  const { collections } = await getRuntime();
  return outcomeResponse(request, await collections.renameCollection(user.id, id, body.data));
});

/** Deletes a collection (never its books): 204, or 404 if it isn't the user's. */
export const DELETE = withUser<Context>(async (request, user, { params }) => {
  const { id } = await params;
  const { collections } = await getRuntime();
  return outcomeResponse(request, await collections.removeCollection(user.id, id), { status: 204 });
});
