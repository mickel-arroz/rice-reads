import { apiError } from "@/app/api/_lib/errors";
import { CollectionNameTakenError } from "@/server/library/collections";

/** Runs `handler`, answering 409 `COLLECTION_NAME_TAKEN` if the name is already in use. */
export async function orNameTaken(request: Request, handler: () => Promise<Response>): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    if (error instanceof CollectionNameTakenError) return apiError(request, "COLLECTION_NAME_TAKEN");
    throw error;
  }
}
