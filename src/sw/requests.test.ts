import { describe, expect, it } from "vitest";

import { isCoverImage, isPrivateApi } from "./requests";

const app = "https://rice-reads.example";
const bookId = "6f1c2a8e-8d0f-4a51-9a3b-2f1e7c9d4b10";
const uuid = "0b7e2c4d-1a9f-4e3b-8c6d-5f2a1b9e7d30";

describe("isCoverImage", () => {
  it("matches a Portada stored in Vercel Blob", () => {
    expect(isCoverImage(new URL(`https://abcd1234efgh5678.public.blob.vercel-storage.com/${bookId}/${uuid}.webp`))).toBe(
      true,
    );
  });

  it("matches a Portada stored in R2", () => {
    expect(isCoverImage(new URL(`https://covers.rice-reads.example/${bookId}/${uuid}.webp`))).toBe(true);
    expect(isCoverImage(new URL(`https://pub-abc123.r2.dev/${bookId}/${uuid}.webp`))).toBe(true);
  });

  it("matches a Portada served by the app from memory storage", () => {
    expect(isCoverImage(new URL(`${app}/api/covers/${bookId}/${uuid}.webp`))).toBe(true);
  });

  it("never matches the authenticated cover upload endpoint", () => {
    expect(isCoverImage(new URL(`${app}/api/books/${bookId}/cover`))).toBe(false);
  });

  it("ignores other images", () => {
    expect(isCoverImage(new URL(`${app}/icons/icon-192.png`))).toBe(false);
    expect(isCoverImage(new URL(`${app}/photo.webp`))).toBe(false);
  });
});

describe("isPrivateApi", () => {
  it("matches the app's BFF calls, which carry the user's data", () => {
    expect(isPrivateApi(new URL(`${app}/api/books`), new URL(app))).toBe(true);
    expect(isPrivateApi(new URL(`${app}/api/books/${bookId}/cover`), new URL(app))).toBe(true);
  });

  it("leaves out the cached Portadas and other origins", () => {
    expect(isPrivateApi(new URL(`${app}/api/covers/${bookId}/${uuid}.webp`), new URL(app))).toBe(false);
    expect(isPrivateApi(new URL("https://other.example/api/books"), new URL(app))).toBe(false);
    expect(isPrivateApi(new URL(`${app}/library`), new URL(app))).toBe(false);
  });
});
