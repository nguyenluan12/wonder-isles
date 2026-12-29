import { describe, expect, it } from "vitest";
import { ART } from "./art.generated";
import { CUSTOM_ART } from "./custom-art";
import { THEME } from "./theme";

describe("art", () => {
  it("has a picture for every theme key (run `npm run art` after adding keys)", () => {
    const missing = Object.keys(THEME).filter((k) => !ART[k] && !CUSTOM_ART[k]);
    expect(missing).toEqual([]);
  });
});
