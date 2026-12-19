import { apiError } from "@/app/api/_lib/errors";
import { BookStatusError } from "@/server/library/library";

/** Runs `respond`, turning a broken status rule into a 400 `INVALID_STATUS`. */
export async function orInvalidStatus(request: Request, respond: () => Promise<Response>): Promise<Response> {
  try {
    return await respond();
  } catch (error) {
    if (error instanceof BookStatusError) return apiError(request, "INVALID_STATUS");
    throw error;
  }
}
