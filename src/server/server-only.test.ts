import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

// ADR 0001: the internal backend must never reach the browser. Next.js fails the
// build when a client component imports a module marked `server-only`, but only
// if every backend module carries the marker.
const serverDir = join(process.cwd(), "src", "server");

function backendModules(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name));
}

describe("internal backend (src/server)", () => {
  it.each(backendModules(serverDir).map((file) => [relative(serverDir, file), file]))(
    "%s is marked server-only",
    (_name, file) => {
      expect(readFileSync(file, "utf8")).toMatch(/^import "server-only";$/m);
    },
  );
});
