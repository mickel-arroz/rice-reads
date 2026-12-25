import { requestMessages } from "@/app/api/_lib/messages";
import { categoryCodes } from "@/shared/categories";

/**
 * Every category (Thema's main subject sections) with its label in the
 * request's language: `{ categories: { code, label }[] }`. Public, static data.
 */
export function GET(request: Request) {
  const labels = requestMessages(request).Categories;
  return Response.json({ categories: categoryCodes.map((code) => ({ code, label: labels[code] })) });
}
