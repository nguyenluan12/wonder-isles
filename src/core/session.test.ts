import { describe, expect, it } from "vitest";
import type { ItemSource } from "../content/types";
import { answer, createSession, missStreak, skip, summarize, type SessionState } from "./session";
import { NEW_SKILL } from "./skill";

/** Nguồn giả: mỗi lần gọi trả về một câu mới với id duy nhất. */
const source: ItemSource = (req) => ({
  id: `${req.skillId}-d${req.difficulty}-n${req.excludeIds.size}`,
  skillId: req.skillId,
  tier: "choi",
  difficulty: req.difficulty,
  minigame: "number-input",
  payload: { answer: 1 },
  prompt: "?",
  hints: ["a", "b", "c"],
});

const emptySource: ItemSource = () => null;

const ok = { correct: true };
const no = { correct: false };

function play(state: SessionState, results: { correct: boolean; errorTag?: string }[]) {
  return results.reduce((s, r) => answer(s, r, source), state);
}

const skills = { "math.add": NEW_SKILL, "math.sub": NEW_SKILL };

describe("practice session", () => {
  const start = () => createSession({ kind: "practice", skillIds: ["math.add", "math.sub"], skills }, source);

  it("starts with a current item", () => {
    const s = start();
    expect(s.current).not.toBeNull();
    expect(s.itemsUsed).toBe(1);
    expect(s.done).toBe(false);
  });

  it("finishes after 6 items and awards 3 stars for a perfect run", () => {
    const s = play(start(), Array(6).fill(ok));
    expect(s.done).toBe(true);
    const sum = summarize(s);
    expect(sum).toMatchObject({ firstTryCorrect: 6, firstTryTotal: 6, ratio: 1, stars: 3, shells: 11 });
  });

  it("raises hint level on wrong answers up to 3 and stays on the same item", () => {
    const s0 = start();
    const s = play(s0, [no, no, no, no]);
    expect(s.hintLevel).toBe(3);
    expect(s.current?.id).toBe(s0.current?.id);
    expect(s.firstTryTotal).toBe(1);
    expect(s.firstTryCorrect).toBe(0);
  });

  it("advances and resets the hint after a correct answer following mistakes", () => {
    const s = play(start(), [no, ok]);
    expect(s.hintLevel).toBe(0);
    expect(s.itemsUsed).toBe(2);
    expect(s.firstTryCorrect).toBe(0);
  });

  it("alternates skills round-robin", () => {
    let s = start();
    const ids: string[] = [s.current!.skillId];
    for (let i = 0; i < 3; i++) {
      s = answer(s, ok, source);
      ids.push(s.current!.skillId);
    }
    expect(ids).toEqual(["math.add", "math.sub", "math.add", "math.sub"]);
  });

  it("adapts difficulty within the session", () => {
    let s = createSession({ kind: "practice", skillIds: ["math.add"], skills }, source);
    s = play(s, [ok, ok, ok]);
    expect(s.current?.difficulty).toBe(2);
  });

  it("counts a combo of first-try correct answers and breaks it on a mistake", () => {
    let s = play(start(), [ok, ok, ok]);
    expect(s.combo).toBe(3);
    s = play(s, [no]);
    expect(s.combo).toBe(0);
    s = play(s, [ok]); // đúng sau khi sai: không tính vào chuỗi
    expect(s.combo).toBe(0);
    s = play(s, [ok]);
    expect(s.combo).toBe(1);
  });

  it("remembers items missed on the first try for a review at the end (up to 3), without changing the score", () => {
    const s = play(start(), [no, ok, ok, no, ok, no, ok, no, ok, ok]);
    expect(s.done).toBe(true);
    expect(s.missed.map((i) => i.id)).toHaveLength(3);
    expect(new Set(s.missed.map((i) => i.id)).size).toBe(3);
    expect(summarize(s)).toMatchObject({ firstTryCorrect: 2, firstTryTotal: 6 });
  });

  it("does not collect missed items outside practice", () => {
    const c = createSession({ kind: "challenge", skillIds: ["math.add"], skills }, source);
    expect(answer(c, no, source).missed).toEqual([]);
  });

  it("collects error tags", () => {
    const s = play(start(), [{ correct: false, errorTag: "add.forgot-carry" }, ok]);
    expect(summarize(s).errorTags).toEqual(["add.forgot-carry"]);
  });
});

describe("challenge session", () => {
  const start = () =>
    createSession({ kind: "challenge", skillIds: ["math.add", "math.sub"], skills }, source);

  it("defeats the guardian after 6 first-try correct answers", () => {
    let s = start();
    expect(s.bossHp).toBe(6);
    s = answer(s, ok, source);
    expect(s.lastEvent).toBe("boss-hit");
    expect(s.bossHp).toBe(5);
    s = play(s, Array(5).fill(ok));
    expect(s.done).toBe(true);
    expect(summarize(s)).toMatchObject({ itemsUsed: 6, stars: 3 });
  });

  it("raises a shield on a wrong answer and does not hit after a hint", () => {
    let s = answer(start(), no, source);
    expect(s.lastEvent).toBe("boss-shield");
    expect(s.bossHp).toBe(6);
    s = answer(s, ok, source);
    expect(s.bossHp).toBe(6);
    expect(s.lastEvent).toBe("correct");
  });

  it("lets the child through after 14 items even if the guardian stands", () => {
    const s = play(start(), Array(14).fill([no, ok]).flat());
    expect(s.done).toBe(true);
    expect(s.bossHp).toBe(6);
    expect(summarize(s)).toMatchObject({ itemsUsed: 14, stars: 1 });
  });
});

describe("patrol session", () => {
  it("starts with the lowest-mastery skill", () => {
    const s = createSession(
      {
        kind: "patrol",
        skillIds: ["math.add", "math.sub"],
        skills: { "math.add": { ...NEW_SKILL, mastery: 80 }, "math.sub": { ...NEW_SKILL, mastery: 10 } },
      },
      source,
    );
    expect(s.current?.skillId).toBe("math.sub");
  });

  it("finishes after 5 items, with no stars and no node bonus", () => {
    let s = createSession({ kind: "patrol", skillIds: ["math.add"], skills }, source);
    s = play(s, Array(5).fill(ok));
    expect(s.done).toBe(true);
    expect(summarize(s)).toMatchObject({ stars: 0, shells: 5, ratio: 1 });
  });
});

describe("empty content", () => {
  it("ends immediately with nothing awarded", () => {
    const s = createSession({ kind: "practice", skillIds: ["math.add"], skills }, emptySource);
    expect(s.done).toBe(true);
    expect(s.current).toBeNull();
    expect(summarize(s)).toMatchObject({ itemsUsed: 0, stars: 0, shells: 0 });
  });

  it("ignores answers once done", () => {
    const s = createSession({ kind: "practice", skillIds: ["math.add"], skills }, emptySource);
    expect(answer(s, ok, source)).toBe(s);
  });
});

describe("skip", () => {
  it("moves to the next item without scoring or hitting the guardian", () => {
    const s0 = createSession({ kind: "challenge", skillIds: ["math.add"], skills }, source);
    const s = skip(s0, source);
    expect(s.current?.id).not.toBe(s0.current?.id);
    expect(s.itemsUsed).toBe(2);
    expect(s.firstTryTotal).toBe(0);
    expect(s.bossHp).toBe(6);
    expect(s.skills).toEqual(s0.skills);
  });

  it("resets the hint level", () => {
    const s0 = createSession({ kind: "practice", skillIds: ["math.add"], skills }, source);
    expect(skip(answer(s0, no, source), source).hintLevel).toBe(0);
  });

  it("ends the session when skipping the last item", () => {
    let s = createSession({ kind: "patrol", skillIds: ["math.add"], skills }, source);
    for (let i = 0; i < 5; i++) s = skip(s, source);
    expect(s.done).toBe(true);
  });
});

describe("first tries per question", () => {
  it("remembers whether each question was right on the first try (retries do not change it)", () => {
    const s0 = createSession({ kind: "practice", skillIds: ["math.add"], skills }, source);
    const firstId = s0.current!.id;
    const s1 = answer(answer(s0, no, source), ok, source);
    const secondId = s1.current!.id;
    const s2 = answer(s1, ok, source);
    expect(summarize(s2).firstTries).toEqual({ [firstId]: false, [secondId]: true });
  });
});

describe("missStreak", () => {
  const start = () => createSession({ kind: "practice", skillIds: ["math.add"], skills }, source);

  it("counts questions in a row missed on the first try (retries on the same question don't add)", () => {
    let s = play(start(), [no, no, ok]);
    expect(missStreak(s)).toBe(1);
    s = play(s, [no, ok, no]);
    expect(missStreak(s)).toBe(3);
  });

  it("starts over after a question answered right first time", () => {
    const s = play(start(), [no, ok, no, ok, ok, no]);
    expect(missStreak(s)).toBe(1);
    expect(missStreak(start())).toBe(0);
  });
});
