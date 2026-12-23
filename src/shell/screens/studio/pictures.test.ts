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

describe("draft pictures", () => {
  it("gives each side of a pair the picture that matches its words", async () => {
    const { draftToQuestion, emptyDraft } = await import("./draft");
    const d = emptyDraft("pairs");
    d.prompt = "Nối từ";
    d.pairs = [{ left: "con mèo", right: "cat" }, { left: "2", right: "quả chuối" }, { left: "", right: "" }];
    expect(draftToQuestion(d).pairs).toEqual([
      { left: "con mèo", right: "cat", leftImage: "cat" },
      { left: "2", right: "quả chuối", rightImage: "banana" },
    ]);
  });
});
