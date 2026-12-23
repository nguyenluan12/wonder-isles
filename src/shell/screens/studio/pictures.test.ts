import { describe, expect, it } from "vitest";
import { pictureFor } from "./pictures";

describe("pictureFor", () => {
  it("finds a picture whose name matches the card, with or without the classifier word", () => {
    expect(pictureFor("Con cá")).toBe("fish");
    expect(pictureFor("mèo")).toBe("cat");
    expect(pictureFor("  QUẢ CHUỐI ")).toBe("banana");
    expect(pictureFor("chuối")).toBe("banana");
    expect(pictureFor("con gà")).toBe("chicken");
  });

  it("returns null for words it has no picture for, and never offers interface icons", () => {
    expect(pictureFor("số chẵn")).toBeNull();
    expect(pictureFor("")).toBeNull();
    expect(pictureFor("góc phụ huynh")).toBeNull();
  });
});
