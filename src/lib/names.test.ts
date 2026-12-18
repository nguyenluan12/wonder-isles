import { describe, expect, it } from "vitest";
import { compareVietnameseNames } from "./names";

describe("compareVietnameseNames", () => {
  it("sorts like a Vietnamese class list: by given name (last word), then by the full name", () => {
    const names = ["Lê Chi", "Nguyễn An", "Phạm Dũng", "Trần Bình", "Đỗ An", "bé Út", "Ánh"];
    expect([...names].sort(compareVietnameseNames)).toEqual(["Đỗ An", "Nguyễn An", "Ánh", "Trần Bình", "Lê Chi", "Phạm Dũng", "bé Út"]);
  });
});
