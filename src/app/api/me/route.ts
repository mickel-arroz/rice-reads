import { withUser } from "@/app/api/_lib/with-user";

/** The signed-in user. */
export const GET = withUser(async (_request, user) => Response.json(user));
