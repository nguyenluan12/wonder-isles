import { describe, expect, it } from "vitest";
import { buildServiceWorker, cacheVersion } from "./swSource";

describe("buildServiceWorker", () => {
  it("embeds the precache list and version", () => {
    const src = buildServiceWorker(["assets/index-abc.js", "index.html"], "v1");
    expect(src).toContain('"./assets/index-abc.js"');
    expect(src).toContain('"./"');
    expect(src).toContain('const CACHE = "qdtt-v1"');
    expect(src).not.toContain('"./index.html"');
  });

  it("changes the cache version when the files change", () => {
    expect(cacheVersion(["a.js"])).not.toBe(cacheVersion(["b.js"]));
    expect(cacheVersion(["a.js", "b.js"])).toBe(cacheVersion(["b.js", "a.js"]));
  });
});
