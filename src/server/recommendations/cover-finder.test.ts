import { describe, expect, it, vi } from "vitest";

import { coverFinderFromEnv, createOpenLibraryCoverFinder, noCoverFinder } from "./cover-finder";

const book = { title: "Piranesi", author: "Susanna Clarke" };
const cover = "https://covers.openlibrary.org/b/id/42-L.jpg";

describe("the Open Library cover finder", () => {
  it("gives the first cover of the search, telling only the title and the author", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => Response.json({ docs: [{}, { cover_i: 42 }, { cover_i: 7 }] }));

    expect(await createOpenLibraryCoverFinder(fetcher).find(book)).toBe(cover);
    const url = new URL(String(fetcher.mock.calls[0][0]));
    expect(url.origin).toBe("https://openlibrary.org");
    expect(Object.fromEntries(url.searchParams)).toEqual({ ...book, fields: "cover_i", limit: "5" });
  });

  it.each([
    ["nothing has a cover", async () => Response.json({ docs: [{}] })],
    ["the answer isn't what it should be", async () => new Response("<html>")],
    ["the service fails", async () => new Response(null, { status: 503 })],
    ["there is no network", () => Promise.reject(new TypeError("fetch failed"))],
  ])("finds none when %s", async (_case, fetcher) => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await createOpenLibraryCoverFinder(fetcher).find(book)).toBeNull();
  });

  it("downloads images from Open Library and nowhere else", async () => {
    const fetcher = vi.fn(async () => new Response(new Uint8Array([1, 2])));
    const finder = createOpenLibraryCoverFinder(fetcher);

    expect(await finder.download(cover)).toEqual(new Uint8Array([1, 2]));
    expect(await finder.download("http://localhost/secret")).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});

describe("coverFinderFromEnv", () => {
  it("looks for covers on Vercel only, unless told otherwise", () => {
    expect(coverFinderFromEnv({})).toBe(noCoverFinder);
    expect(coverFinderFromEnv({ VERCEL: "1" })).not.toBe(noCoverFinder);
    expect(coverFinderFromEnv({ COVER_FINDER: "openlibrary" })).not.toBe(noCoverFinder);
    expect(coverFinderFromEnv({ VERCEL: "1", COVER_FINDER: "none" })).toBe(noCoverFinder);
    expect(() => coverFinderFromEnv({ COVER_FINDER: "google" })).toThrow(/openlibrary.*none/);
  });
});
