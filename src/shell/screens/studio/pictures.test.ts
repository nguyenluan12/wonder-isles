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

describe("withPictures", () => {
  it("gives pasted sorting and pairing questions their pictures, and leaves the rest alone", async () => {
    const { withPictures } = await import("./pictures");
    const { parsePastedQuestions } = await import("../../../content/custom");
    const { questions } = parsePastedQuestions("Con nào sống ở đâu? | Dưới nước: cá, tôm | Trên cạn: mèo, chó\nNối từ | mèo = cat | 2 = hai\n2 + 2 = ? | = 4");
    const [groups, pairs, plain] = questions.map(withPictures);
    expect(groups!.groups).toEqual([
      { name: "Dưới nước", items: ["cá", "tôm"], images: ["fish", null] },
      { name: "Trên cạn", items: ["mèo", "chó"], images: ["cat", "dog"] },
    ]);
    expect(pairs!.pairs).toEqual([{ left: "mèo", right: "cat", leftImage: "cat" }, { left: "2", right: "hai" }]);
    expect(plain).toEqual(questions[2]);
  });
});

describe("pictures for lab things", () => {
  it("drops more classifier words: que kem, thanh sô-cô-la, miếng bơ, hòn đá", () => {
    expect(pictureFor("que kem")).toBe("ice-cream");
    expect(pictureFor("thanh sô-cô-la")).toBe("chocolate");
    expect(pictureFor("miếng bơ")).toBe("butter");
    expect(pictureFor("hòn đá")).toBe("stone");
  });
});
