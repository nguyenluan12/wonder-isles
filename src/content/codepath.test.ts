import { describe, expect, it } from "vitest";
import { nextMove, runProgram, shortestPath, type CodeMap } from "./codepath";

// 3 hàng × 4 cột; thỏ ở góc dưới trái, cà rốt góc trên phải; đá ở (1,1) và (2,2).
const map: CodeMap = { cols: 4, rows: 3, start: [2, 0], goal: [0, 3], walls: [[1, 1], [2, 2]] };

describe("code path", () => {
  it("finds a shortest route, or none when walled in", () => {
    expect(shortestPath(map, map.start)).toHaveLength(5);
    expect(shortestPath({ ...map, walls: [[1, 0], [2, 1]] }, map.start)).toBeNull();
  });

  it("runs a program step by step: stops at a stone or the edge, wins on reaching the goal", () => {
    expect(runProgram(map, ["r", "r"])).toEqual({ path: [[2, 0], [2, 1]], crash: 1, reached: false });
    expect(runProgram(map, ["l"])).toEqual({ path: [[2, 0]], crash: 0, reached: false });
    expect(runProgram(map, ["u", "u", "r", "r", "r"]).reached).toBe(true);
    expect(runProgram(map, ["u", "u", "r"])).toMatchObject({ crash: null, reached: false });
    // Tới đích giữa chừng là xong, các bước sau không chạy.
    expect(runProgram(map, ["u", "u", "r", "r", "r", "d"])).toMatchObject({ reached: true, crash: null });
  });

  it("suggests the next move: an arrow, take one back, or run", () => {
    expect(nextMove(map, [], 6)).toBe("u");
    expect(nextMove(map, ["r", "r"], 6)).toBe("back");
    expect(nextMove(map, ["u", "u", "r", "r", "r"], 6)).toBe("run");
    expect(nextMove(map, ["u", "d", "u", "d", "u", "d"], 6)).toBe("back");
  });
});
