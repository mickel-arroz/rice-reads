import { apiError } from "@/app/api/_lib/errors";
import { readJsonBody } from "@/app/api/_lib/json-body";
import { withUser } from "@/app/api/_lib/with-user";
import { nameTaken } from "@/server/library/collections";
import { getRuntime } from "@/server/runtime";
import { collectionInputSchema } from "@/shared/collections";

/** The session user's collections, by name, with their book counts: `{ collections: Collection[] }`. */
export const GET = withUser(async (_request, user) => {
  const { collections } = await getRuntime();
  return Response.json({ collections: await collections.listCollections(user.id) });
});

/**
 * Creates an empty collection (`collectionInputSchema`) and returns it with 201;
 * 409 `COLLECTION_NAME_TAKEN` if the user already has one with that name.
 */
export const POST = withUser(async (request, user) => {
  const body = await readJsonBody(request, collectionInputSchema);
  if (!body.ok) return body.response;
  const { collections } = await getRuntime();
  const collection = await collections.createCollection(user.id, body.data);
  if (collection === nameTaken) return apiError(request, "COLLECTION_NAME_TAKEN");
  return Response.json(collection, { status: 201 });
});
