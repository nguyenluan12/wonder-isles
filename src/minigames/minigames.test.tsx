import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Item, MiniGameType } from "../content/types";
import { REVEAL_MS } from "./float-sink-lab";
import { FLIP_BACK_MS, previewMs } from "./memory-flip";
import { PULL_MS } from "./magnet-lab";
import { SHINE_MS } from "./light-lab";
import { DOTS_REVEAL_MS } from "./connect-dots";
import { BALANCE_MS } from "./balance-scale";
import { BUILD_FINISH_MS } from "./shape-build";
import { PATH_FINISH_MS } from "./safe-path";
import { CHART_FINISH_MS } from "./hundred-chart";
import { BODY_FINISH_MS } from "./body-map";
import { MELT_MS } from "./melt-lab";
import { PLACE_MS } from "./place-it";
import { SHADOW_MS } from "./shadow-lab";
import { MAP_MS } from "./compass-map";
import { CAL_MS } from "./calendar-read";
import { SHARE_MS } from "./share-equal";
import { SIZE_MS } from "./size-order";
import { SPOT_MS } from "./spot-difference";
import { CODE_MS, CODE_STEP_MS } from "./code-path";
import { WS_MS } from "./word-search";
import { FRAME_MS } from "./ten-frame";
import { GC_MS } from "./grid-copy";
import { PUNCT_MS } from "./punctuate";
import { ABSORB_MS } from "./absorb-lab";
import { CLAP_MS } from "./clap-syllables";
import { PAINT_MS } from "./paint-it";
import { BODY_PARTS } from "../content/body";
import { validateItem } from "../content/validate";
import { getPlugin } from "./registry";
import type { HintLevel } from "./types";

function makeItem(minigame: MiniGameType, payload: unknown): Item {
  return { id: `it-${minigame}`, skillId: "s", tier: "choi", difficulty: 1, minigame, payload, prompt: "?", hints: ["a", "b", "c"] };
}

function renderPlugin(item: Item, hintLevel: HintLevel = 0) {
  const onAnswer = vi.fn();
  const { Component } = getPlugin(item.minigame);
  const utils = render(<Component item={item} tier="choi" hintLevel={hintLevel} onAnswer={onAnswer} />);
  return { onAnswer, ...utils };
}

afterEach(() => vi.useRealTimers());

describe("registry", () => {
  it("has a plugin for every minigame type whose schema accepts its payloads", () => {
    for (const type of ["multiple-choice", "number-input", "drag-match", "order-sequence", "listen-choose", "float-sink-lab", "sort-bins", "memory-flip", "magnet-lab", "light-lab", "connect-dots", "sound-lab", "spot-hazard"] as const) {
      expect(getPlugin(type).type).toBe(type);
    }
  });
});

const mcPayload = {
  visuals: [{ asset: "apple", count: 2 }],
  choices: [
    { id: "c1", text: "1", errorTag: "count.only-one-group" },
    { id: "c2", text: "2" },
    { id: "c3", text: "3" },
  ],
  answerId: "c2",
};

describe("multiple-choice", () => {
  it("reports a correct answer", () => {
    const { onAnswer } = renderPlugin(makeItem("multiple-choice", mcPayload));
    fireEvent.click(screen.getByRole("button", { name: /2/ }));
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
  });

  it("reports a wrong answer with its error tag and disables that choice", () => {
    const { onAnswer } = renderPlugin(makeItem("multiple-choice", mcPayload));
    const wrong = screen.getByRole("button", { name: /1/ });
    fireEvent.click(wrong);
    expect(onAnswer).toHaveBeenCalledWith({ correct: false, errorTag: "count.only-one-group" });
    expect(wrong).toBeDisabled();
  });

  it("removes one wrong choice at hint level 2", () => {
    renderPlugin(makeItem("multiple-choice", mcPayload), 2);
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("highlights the correct choice at hint level 3", () => {
    renderPlugin(makeItem("multiple-choice", mcPayload), 3);
    expect(screen.getByRole("button", { name: /2/ })).toHaveAttribute("data-hint", "true");
  });

  it("shows a short reading passage above the question, with a button to hear it", () => {
    const passage = "Bé Na có một chú mèo. Chú mèo tên là Mướp.";
    renderPlugin(makeItem("multiple-choice", { ...mcPayload, visuals: undefined, passage }));
    expect(screen.getByTestId("mc-passage")).toHaveTextContent(passage);
  });

  it("marks the passage language separately from the question (English story, Vietnamese question)", () => {
    const item = { ...makeItem("multiple-choice", { ...mcPayload, passage: "Tom has a red ball.", passageLang: "en-US" }), promptLang: "vi-VN" as const };
    renderPlugin(item);
    expect(screen.getByTestId("mc-passage").querySelector("p")).toHaveAttribute("lang", "en");
  });

  it("accepts a passage only up to a few short sentences", () => {
    const { payloadSchema } = getPlugin("multiple-choice");
    expect(payloadSchema.safeParse({ ...mcPayload, passage: "Ngắn." }).success).toBe(true);
    expect(payloadSchema.safeParse({ ...mcPayload, passage: "a".repeat(501) }).success).toBe(false);
  });
});

describe("number-input", () => {
  const payload = { expression: "28 + 15 = ?", answer: 43, errorTags: [{ value: 33, tag: "add.forgot-carry" }] };
  const press = (keys: string) => {
    for (const k of keys) fireEvent.click(screen.getByRole("button", { name: k }));
    fireEvent.click(screen.getByRole("button", { name: "OK" }));
  };

  it("reports a correct answer typed on the keypad", () => {
    const { onAnswer } = renderPlugin(makeItem("number-input", payload));
    press("43");
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
  });

  it("tags a known mistake", () => {
    const { onAnswer } = renderPlugin(makeItem("number-input", payload));
    press("33");
    expect(onAnswer).toHaveBeenCalledWith({ correct: false, errorTag: "add.forgot-carry" });
  });

  it("reports an untagged mistake and clears the entry", () => {
    const { onAnswer } = renderPlugin(makeItem("number-input", payload));
    press("40");
    expect(onAnswer).toHaveBeenCalledWith({ correct: false });
    expect(screen.getByTestId("number-entry")).toHaveTextContent("");
  });

  it("accepts the physical keyboard", () => {
    const { onAnswer } = renderPlugin(makeItem("number-input", payload));
    fireEvent.keyDown(window, { key: "4" });
    fireEvent.keyDown(window, { key: "3" });
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
  });

  it("shows the answer at hint level 3", () => {
    renderPlugin(makeItem("number-input", payload), 3);
    expect(screen.getByTestId("number-hint")).toHaveTextContent("43");
  });
});

describe("drag-match", () => {
  const payload = {
    pairs: [
      { left: { text: "apple" }, right: { asset: "apple" } },
      { left: { text: "banana" }, right: { asset: "banana" } },
    ],
  };
  const left = (name: string) => screen.getByRole("button", { name });
  const right = (label: string) => screen.getByRole("button", { name: new RegExp(label) });

  it("reports correct once every pair is matched", () => {
    const { onAnswer } = renderPlugin(makeItem("drag-match", payload));
    fireEvent.click(left("apple"));
    fireEvent.click(right("quả táo"));
    expect(onAnswer).not.toHaveBeenCalled();
    fireEvent.click(left("banana"));
    fireEvent.click(right("quả chuối"));
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
  });

  it("reports a wrong pairing", () => {
    const { onAnswer } = renderPlugin(makeItem("drag-match", payload));
    fireEvent.click(left("apple"));
    fireEvent.click(right("quả chuối"));
    expect(onAnswer).toHaveBeenCalledWith({ correct: false, errorTag: "match.wrong" });
  });

  it("highlights a matching pair at hint level 3", () => {
    renderPlugin(makeItem("drag-match", payload), 3);
    expect(left("apple")).toHaveAttribute("data-hint", "true");
    expect(right("quả táo")).toHaveAttribute("data-hint", "true");
  });
});

describe("memory-flip", () => {
  const payload = {
    pairs: [
      { left: { text: "cat" }, right: { text: "con mèo" } },
      { left: { text: "dog" }, right: { text: "con chó" } },
    ],
  };
  const slots = () => screen.getAllByRole("button");
  /** Trong lúc xem trước mọi thẻ đều ngửa: ghi lại thẻ nào ở ô nào. */
  const layout = () => slots().map((b) => b.textContent ?? "");
  const tap = (i: number) => fireEvent.click(slots()[i]!);
  const partner: Record<string, string> = { cat: "con mèo", "con mèo": "cat", dog: "con chó", "con chó": "dog" };

  it("shows every card first, then turns them face down", () => {
    vi.useFakeTimers();
    renderPlugin(makeItem("memory-flip", payload));
    expect(slots()).toHaveLength(4);
    expect(slots().every((b) => b.dataset.face === "up")).toBe(true);
    act(() => vi.advanceTimersByTime(previewMs(2)));
    expect(slots().every((b) => b.dataset.face === "down")).toBe(true);
    expect(slots()[0]).toHaveAccessibleName(/Thẻ úp/);
  });

  it("keeps matched pairs open and reports correct when all are found", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("memory-flip", payload));
    const cards = layout();
    act(() => vi.advanceTimersByTime(previewMs(2)));
    const a = cards.indexOf("cat");
    tap(a);
    tap(cards.indexOf(partner.cat!));
    expect(slots()[a]).toHaveAttribute("data-face", "up");
    expect(onAnswer).not.toHaveBeenCalled();
    tap(cards.indexOf("dog"));
    tap(cards.indexOf("con chó"));
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
  });

  it("turns a mismatch back over, and only counts it wrong when the partner was already seen", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("memory-flip", payload));
    const cards = layout();
    act(() => vi.advanceTimersByTime(previewMs(2)));
    // lượt 1: cat + con chó — chưa từng thấy bạn của cat sau khi úp → chỉ là lượt dò, không tính sai
    tap(cards.indexOf("cat"));
    tap(cards.indexOf("con chó"));
    expect(onAnswer).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(FLIP_BACK_MS));
    expect(slots().every((b) => b.dataset.face === "down")).toBe(true);
    // lượt 2: con chó đã lật rồi, chọn dog lại ghép với cat → biết mà vẫn nhầm
    tap(cards.indexOf("dog"));
    tap(cards.indexOf("cat"));
    expect(onAnswer).toHaveBeenCalledWith({ correct: false, errorTag: "match.wrong" });
  });

  it("says the word aloud when a picture card is turned over (for children who cannot read yet)", () => {
    vi.useFakeTimers();
    const said: string[] = [];
    vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
    vi.stubGlobal("speechSynthesis", { speak: (u: { text: string }) => said.push(u.text), cancel() {}, getVoices: () => [] });
    const pictures = {
      lang: "en-US",
      pairs: [
        { left: { asset: "apple" }, right: { asset: "apple", text: "apple" }, say: "apple" },
        { left: { asset: "banana" }, right: { asset: "banana", text: "banana" }, say: "banana" },
      ],
    };
    renderPlugin(makeItem("memory-flip", pictures));
    act(() => vi.advanceTimersByTime(previewMs(2)));
    tap(0);
    expect(said).toHaveLength(1);
    expect(["apple", "banana"]).toContain(said[0]);
    vi.unstubAllGlobals();
  });

  it("glows a matching pair at hint level 3", () => {
    vi.useFakeTimers();
    renderPlugin(makeItem("memory-flip", payload), 3);
    act(() => vi.advanceTimersByTime(previewMs(2)));
    expect(slots().filter((b) => b.dataset.hint === "true")).toHaveLength(2);
  });
});

describe("order-sequence", () => {
  const payload = { tokens: ["I", "like", "apples"] };
  const tapPool = (word: string) => fireEvent.click(screen.getByTestId("order-pool").querySelector(`[data-token="${word}"]`)!);

  it("reports correct when tokens are placed in order", () => {
    const { onAnswer } = renderPlugin(makeItem("order-sequence", payload));
    ["I", "like", "apples"].forEach(tapPool);
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
  });

  it("reports a wrong order and resets the placement", () => {
    const { onAnswer } = renderPlugin(makeItem("order-sequence", payload));
    ["like", "I", "apples"].forEach(tapPool);
    expect(onAnswer).toHaveBeenCalledWith({ correct: false, errorTag: "order.wrong" });
    expect(screen.getByTestId("order-answer").querySelectorAll("button")).toHaveLength(0);
  });

  it("lets a placed token be taken back", () => {
    renderPlugin(makeItem("order-sequence", payload));
    tapPool("like");
    fireEvent.click(screen.getByTestId("order-answer").querySelector('[data-token="like"]')!);
    expect(screen.getByTestId("order-answer").querySelectorAll("button")).toHaveLength(0);
  });

  it("highlights the next correct token at hint level 3", () => {
    renderPlugin(makeItem("order-sequence", payload), 3);
    expect(screen.getByTestId("order-pool").querySelector('[data-token="I"]')).toHaveAttribute("data-hint", "true");
  });
});

describe("listen-choose", () => {
  const payload = {
    say: "banana",
    lang: "en-US",
    choices: [
      { id: "a", asset: "apple" },
      { id: "b", asset: "banana" },
    ],
    answerId: "b",
  };

  it("shows the word as text when speech is unavailable", () => {
    renderPlugin(makeItem("listen-choose", payload));
    expect(screen.getByTestId("listen-fallback")).toHaveTextContent("banana");
  });

  it("reports the chosen answer", () => {
    const { onAnswer } = renderPlugin(makeItem("listen-choose", payload));
    fireEvent.click(screen.getByRole("button", { name: /quả chuối/ }));
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
  });
});

describe("float-sink-lab", () => {
  const payload = { object: { asset: "ship", name: "Con tàu" }, floats: true, misconceptionTag: "physics.heavy-always-sinks" };

  it("reveals the result and then reports a correct prediction", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("float-sink-lab", payload));
    fireEvent.click(screen.getByRole("button", { name: /Nổi/ }));
    expect(onAnswer).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(REVEAL_MS));
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
    expect(screen.getByRole("status")).toHaveTextContent("Con tàu nổi!");
  });

  it("reports the misconception on a wrong prediction", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("float-sink-lab", payload));
    fireEvent.click(screen.getByRole("button", { name: /Chìm/ }));
    act(() => vi.advanceTimersByTime(REVEAL_MS));
    expect(onAnswer).toHaveBeenCalledWith({ correct: false, errorTag: "physics.heavy-always-sinks" });
  });

  it("highlights the right button at hint level 3", () => {
    renderPlugin(makeItem("float-sink-lab", payload), 3);
    expect(screen.getByRole("button", { name: /Nổi/ })).toHaveAttribute("data-hint", "true");
  });
});

describe("magnet-lab", () => {
  const ring = { object: { asset: "ring", name: "Nhẫn vàng" }, magnetic: false, misconceptionTag: "physics.all-metals-magnetic" };
  const nail = { object: { asset: "nail", name: "Con ốc sắt" }, magnetic: true };

  it("slides the magnet over, then reports a correct prediction", () => {
    vi.useFakeTimers();
    const { onAnswer, container } = renderPlugin(makeItem("magnet-lab", nail));
    fireEvent.click(screen.getByRole("button", { name: /^Bị hút/ }));
    expect(onAnswer).not.toHaveBeenCalled();
    expect(container.querySelector(".mlab")).toHaveAttribute("data-phase", "pull");
    act(() => vi.advanceTimersByTime(PULL_MS));
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
    expect(screen.getByRole("status")).toHaveTextContent("Con ốc sắt bị nam châm hút!");
    expect(container.querySelector(".mlab")).toHaveAttribute("data-stuck", "true");
  });

  it("reports the misconception when a non-iron metal is expected to stick", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("magnet-lab", ring));
    fireEvent.click(screen.getByRole("button", { name: /^Bị hút/ }));
    act(() => vi.advanceTimersByTime(PULL_MS));
    expect(onAnswer).toHaveBeenCalledWith({ correct: false, errorTag: "physics.all-metals-magnetic" });
    expect(screen.getByRole("status")).toHaveTextContent("Nhẫn vàng không bị hút.");
  });

  it("highlights the right button at hint level 3", () => {
    renderPlugin(makeItem("magnet-lab", ring), 3);
    expect(screen.getByRole("button", { name: /Không bị hút/ })).toHaveAttribute("data-hint", "true");
  });
});

describe("light-lab", () => {
  const glass = { object: { asset: "window", name: "Tấm kính" }, transparent: true };
  const book = { object: { asset: "book", name: "Quyển sách" }, transparent: false };

  it("switches on the torch, then reports a correct prediction and shows light on the wall", () => {
    vi.useFakeTimers();
    const { onAnswer, container } = renderPlugin(makeItem("light-lab", glass));
    fireEvent.click(screen.getByRole("button", { name: /Cho ánh sáng đi qua/ }));
    expect(container.querySelector(".llab")).toHaveAttribute("data-on", "true");
    expect(onAnswer).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(SHINE_MS));
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
    expect(screen.getByRole("status")).toHaveTextContent("Ánh sáng đi qua Tấm kính!");
    expect(container.querySelector(".llab-spot")).not.toBeNull();
    expect(container.querySelector(".llab-shadow")).toBeNull();
  });

  it("casts a shadow behind something that blocks light", () => {
    vi.useFakeTimers();
    const { onAnswer, container } = renderPlugin(makeItem("light-lab", book));
    fireEvent.click(screen.getByRole("button", { name: /Cho ánh sáng đi qua/ }));
    act(() => vi.advanceTimersByTime(SHINE_MS));
    expect(onAnswer).toHaveBeenCalledWith({ correct: false });
    expect(screen.getByRole("status")).toHaveTextContent("Quyển sách chắn ánh sáng, tạo ra cái bóng.");
    expect(container.querySelector(".llab-shadow")).not.toBeNull();
  });

  it("highlights the right button at hint level 3", () => {
    renderPlugin(makeItem("light-lab", book), 3);
    expect(screen.getByRole("button", { name: /Chắn ánh sáng/ })).toHaveAttribute("data-hint", "true");
  });
});

describe("sound-lab", () => {
  const drums = {
    ask: "low",
    options: [
      { id: "big", asset: "drum", name: "Trống to", freq: 110, volume: 0.8 },
      { id: "small", asset: "drum", name: "Trống nhỏ", freq: 440, volume: 0.8 },
      { id: "bell", asset: "bell", name: "Chuông nhỏ", freq: 1200, volume: 0.5 },
    ],
    answerId: "big",
    misconceptionTag: "physics.small-low",
  };

  it("lets the child tap to hear each thing (its sound waves appear), pick one and check", () => {
    const { onAnswer } = renderPlugin(makeItem("sound-lab", drums));
    const big = screen.getByRole("button", { name: /Trống to/ });
    fireEvent.click(big);
    expect(big).toHaveAttribute("aria-pressed", "true");
    expect(big).toHaveAttribute("data-heard", "true");
    fireEvent.click(screen.getByRole("button", { name: "Là cái này!" }));
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
  });

  it("reports the misconception for a wrong pick and lets the child try another", () => {
    const { onAnswer } = renderPlugin(makeItem("sound-lab", drums));
    expect(screen.getByRole("button", { name: "Là cái này!" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /Chuông nhỏ/ }));
    fireEvent.click(screen.getByRole("button", { name: "Là cái này!" }));
    expect(onAnswer).toHaveBeenCalledWith({ correct: false, errorTag: "physics.small-low" });
    expect(screen.getByRole("button", { name: /Chuông nhỏ/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Là cái này!" })).toBeDisabled();
  });

  it("drops a wrong option at hint level 2 and points at the answer at hint level 3", () => {
    const { rerender } = renderPlugin(makeItem("sound-lab", drums), 2);
    expect(screen.getAllByRole("button", { name: /Trống|Chuông/ }).filter((b) => (b as HTMLButtonElement).disabled)).toHaveLength(1);
    const { Component } = getPlugin("sound-lab");
    rerender(<Component item={makeItem("sound-lab", drums)} tier="choi" hintLevel={3} onAnswer={() => {}} />);
    expect(screen.getByRole("button", { name: /Trống to/ })).toHaveAttribute("data-hint", "true");
  });
});

describe("connect-dots", () => {
  const tent = { points: [{ x: 50, y: 15 }, { x: 88, y: 82 }, { x: 12, y: 82 }], picture: "obj-tent", name: "cái lều" };

  it("connects the numbers in order, then reveals the picture and reports success", () => {
    vi.useFakeTimers();
    const { onAnswer, container } = renderPlugin(makeItem("connect-dots", tent));
    for (const n of ["1", "2", "3"]) fireEvent.click(screen.getByRole("button", { name: n }));
    expect(screen.getByRole("button", { name: "1" })).toBeDisabled();
    expect(container.querySelector(".dots")).toHaveAttribute("data-done", "true");
    expect(onAnswer).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(DOTS_REVEAL_MS));
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
    expect(screen.getByRole("status")).toHaveTextContent("Cái lều!");
  });

  it("reports a counting slip when a number is skipped, and keeps the path so far", () => {
    const { onAnswer } = renderPlugin(makeItem("connect-dots", tent));
    fireEvent.click(screen.getByRole("button", { name: "1" }));
    fireEvent.click(screen.getByRole("button", { name: "3" }));
    expect(onAnswer).toHaveBeenCalledWith({ correct: false, errorTag: "count.sequence" });
    expect(screen.getByRole("button", { name: "1" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "2" })).toBeEnabled();
  });

  it("labels skip-counting dots by the step and tags slips as skip-counting", () => {
    const { onAnswer } = renderPlugin(makeItem("connect-dots", { ...tent, start: 5, step: 5 }));
    expect(screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual(["5", "10", "15"]);
    fireEvent.click(screen.getByRole("button", { name: "10" }));
    expect(onAnswer).toHaveBeenCalledWith({ correct: false, errorTag: "count.skip" });
  });

  it("makes the next number glow at hint level 3", () => {
    renderPlugin(makeItem("connect-dots", tent), 3);
    expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("data-hint", "true");
  });
});

describe("spot-hazard", () => {
  const payload = {
    scene: "home",
    spots: [
      { asset: "knife", label: "con dao", x: 20, y: 30, danger: true, why: "Dao sắc làm đứt tay." },
      { asset: "teddy", label: "gấu bông", x: 50, y: 60, danger: false },
      { asset: "plug", label: "ổ cắm điện", x: 80, y: 40, danger: true },
      { asset: "ball", label: "quả bóng", x: 82, y: 82, danger: false, errorTag: "life.danger" },
    ],
  };
  const spot = (name: string) => screen.getByRole("button", { name: new RegExp(name) });

  it("reports correct once every dangerous thing is found, and explains why", () => {
    const { onAnswer } = renderPlugin(makeItem("spot-hazard", payload));
    expect(screen.getByText(/Còn 2 chỗ nguy hiểm/)).toBeInTheDocument();
    fireEvent.click(spot("con dao"));
    expect(screen.getByText("Dao sắc làm đứt tay.")).toBeInTheDocument();
    expect(spot("con dao")).toHaveAttribute("data-found", "true");
    expect(onAnswer).not.toHaveBeenCalled();
    fireEvent.click(spot("ổ cắm điện"));
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
  });

  it("reports a safe thing as a mistake with its tag (or the default) and locks it", () => {
    const { onAnswer } = renderPlugin(makeItem("spot-hazard", payload));
    fireEvent.click(spot("quả bóng"));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "life.danger" });
    expect(spot("quả bóng")).toBeDisabled();
    fireEvent.click(spot("gấu bông"));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "hazard.safe" });
  });

  it("fades a safe thing at hint level 2 and highlights a hazard at level 3", () => {
    const { rerender } = renderPlugin(makeItem("spot-hazard", payload), 2);
    expect(document.querySelectorAll("[data-eliminated]")).toHaveLength(1);
    const { Component } = getPlugin("spot-hazard");
    rerender(<Component item={makeItem("spot-hazard", payload)} tier="choi" hintLevel={3} onAnswer={() => {}} />);
    const hinted = document.querySelector('[data-hint="true"]');
    expect(hinted?.getAttribute("aria-label")).toMatch(/con dao|ổ cắm điện/);
  });

  it("rejects payloads without any hazard", () => {
    const schema = getPlugin("spot-hazard").payloadSchema;
    expect(schema.safeParse({ ...payload, spots: payload.spots.map((s) => ({ ...s, danger: false })) }).success).toBe(false);
    expect(schema.safeParse(payload).success).toBe(true);
  });

  it("rejects spots placed on top of each other", () => {
    const schema = getPlugin("spot-hazard").payloadSchema;
    const crowded = { ...payload, spots: payload.spots.map((s, i) => (i === 1 ? { ...s, x: 30, y: 40 } : s)) };
    expect(schema.safeParse(crowded).success).toBe(false);
  });
});

describe("ruler-read", () => {
  const payload = {
    asset: "pencil",
    label: "bút chì",
    start: 2,
    length: 7,
    choices: [
      { id: "a", text: "7" },
      { id: "w0", text: "9", errorTag: "length.ruler" },
      { id: "w1", text: "8", errorTag: "length.ruler" },
    ],
    answerId: "a",
  };

  it("draws a centimetre ruler with the object lying from one mark to another", () => {
    renderPlugin(makeItem("ruler-read", payload));
    const ruler = screen.getByRole("img", { name: "Thước kẻ: bút chì đặt từ vạch 2 đến vạch 9" });
    expect(ruler.querySelectorAll("[data-cm]")).toHaveLength(11);
    expect(ruler.querySelector('[data-cm="0"]')).toHaveTextContent("0");
    expect(ruler.querySelector("[data-object]")).toBeInTheDocument();
  });

  it("scores the length, and tags reading the end mark as a ruler mistake", () => {
    const { onAnswer } = renderPlugin(makeItem("ruler-read", payload));
    fireEvent.click(screen.getByRole("button", { name: "9" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "length.ruler" });
    fireEvent.click(screen.getByRole("button", { name: "7" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("marks where the object starts and ends from hint level 2, and the answer at level 3", () => {
    const { rerender } = renderPlugin(makeItem("ruler-read", payload), 1);
    expect(document.querySelectorAll("[data-edge]")).toHaveLength(0);
    const { Component } = getPlugin("ruler-read");
    rerender(<Component item={makeItem("ruler-read", payload)} tier="choi" hintLevel={2} onAnswer={() => {}} />);
    expect([...document.querySelectorAll("[data-edge]")].map((e) => e.getAttribute("data-edge"))).toEqual(["2", "9"]);
    rerender(<Component item={makeItem("ruler-read", payload)} tier="choi" hintLevel={3} onAnswer={() => {}} />);
    expect(document.querySelector('[data-hint="true"]')).toHaveTextContent("7");
  });

  it("rejects an object that runs off the ruler", () => {
    expect(getPlugin("ruler-read").payloadSchema.safeParse({ ...payload, start: 10, length: 8 }).success).toBe(false);
  });
});

describe("thermometer-read", () => {
  const payload = {
    min: 0,
    max: 50,
    step: 2,
    value: 26,
    context: { asset: "cup", label: "cốc nước ấm" },
    choices: [
      { id: "a", text: "26" },
      { id: "w0", text: "23", errorTag: "heat.thermometer" },
      { id: "w1", text: "28", errorTag: "heat.thermometer" },
    ],
    answerId: "a",
  };

  it("draws a thermometer with a numbered mark every 10 degrees and the red column up to the reading", () => {
    renderPlugin(makeItem("thermometer-read", payload));
    const t = screen.getByRole("img", { name: "Nhiệt kế đo cốc nước ấm: từ 0 đến 50 độ C, mỗi vạch nhỏ 2 độ" });
    expect([...t.querySelectorAll("[data-deg]")].map((e) => e.textContent)).toEqual(["0", "10", "20", "30", "40", "50"]);
    expect(t.querySelectorAll("[data-tick]")).toHaveLength(26);
    const column = t.querySelector("[data-column]")!;
    expect(Number(column.getAttribute("data-level"))).toBeCloseTo(26 / 50);
  });

  it("scores the reading and tags a misread scale", () => {
    const { onAnswer } = renderPlugin(makeItem("thermometer-read", payload));
    fireEvent.click(screen.getByRole("button", { name: "23" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "heat.thermometer" });
    fireEvent.click(screen.getByRole("button", { name: "26" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("marks the numbered line just below the column from hint level 2", () => {
    const { rerender } = renderPlugin(makeItem("thermometer-read", payload), 1);
    expect(document.querySelector("[data-near]")).toBeNull();
    const { Component } = getPlugin("thermometer-read");
    rerender(<Component item={makeItem("thermometer-read", payload)} tier="choi" hintLevel={2} onAnswer={() => {}} />);
    expect(document.querySelector("[data-near]")!.getAttribute("data-near")).toBe("20");
  });

  it("rejects a reading off the scale or between marks, and scales that are not in tens", () => {
    const schema = getPlugin("thermometer-read").payloadSchema;
    expect(schema.safeParse(payload).success).toBe(true);
    expect(schema.safeParse({ ...payload, value: 60 }).success).toBe(false);
    expect(schema.safeParse({ ...payload, value: 27 }).success).toBe(false);
    expect(schema.safeParse({ ...payload, max: 45 }).success).toBe(false);
    expect(schema.safeParse({ ...payload, min: -20, max: 110 }).success).toBe(false);
  });
});

describe("tap-count", () => {
  const payload = { groups: [{ asset: "apple", count: 3 }, { asset: "apple", count: 2 }], choices: [4, 5, 3] };
  const things = () => within(screen.getByRole("group", { name: "Chạm để đếm" })).getAllByRole("button");

  it("numbers each thing as the child taps it and says the number aloud; tapping again does not count twice", () => {
    const said: string[] = [];
    vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
    vi.stubGlobal("speechSynthesis", { speak: (u: { text: string }) => said.push(u.text), cancel() {}, getVoices: () => [] });
    renderPlugin(makeItem("tap-count", payload));
    expect(things()).toHaveLength(5);
    fireEvent.click(things()[0]!);
    fireEvent.click(things()[0]!);
    fireEvent.click(things()[3]!);
    expect(screen.getByRole("button", { name: "Đã đếm 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Đã đếm 2" })).toBeInTheDocument();
    expect(said).toEqual(["một", "hai"]);
    fireEvent.click(screen.getByRole("button", { name: "Đếm lại" }));
    expect(screen.queryByRole("button", { name: "Đã đếm 1" })).toBeNull();
    vi.unstubAllGlobals();
  });

  it("counts aloud in English when the payload says so", () => {
    const said: { text: string; lang?: string }[] = [];
    vi.stubGlobal("SpeechSynthesisUtterance", class { lang = ""; constructor(public text: string) {} });
    vi.stubGlobal("speechSynthesis", { speak: (u: { text: string; lang: string }) => said.push({ text: u.text, lang: u.lang }), cancel() {}, getVoices: () => [] });
    renderPlugin(makeItem("tap-count", { ...payload, lang: "en-US" }));
    fireEvent.click(things()[4]!);
    fireEvent.click(things()[2]!);
    expect(said).toEqual([{ text: "one", lang: "en-US" }, { text: "two", lang: "en-US" }]);
    vi.unstubAllGlobals();
  });

  it("grades the number: all of them is right, only one group is its own mistake", () => {
    const { onAnswer } = renderPlugin(makeItem("tap-count", payload));
    fireEvent.click(screen.getByRole("button", { name: "3" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "count.only-one-group" });
    fireEvent.click(screen.getByRole("button", { name: "4" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "count.sequence" });
    fireEvent.click(screen.getByRole("button", { name: "5" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("at hint level 3 drops a wrong number and lights up the answer", () => {
    renderPlugin(makeItem("tap-count", payload), 3);
    expect(screen.getByRole("button", { name: "5" })).toHaveAttribute("data-hint", "true");
    // Bậc 2 trở lên bỏ bớt một số sai.
    expect(screen.queryByRole("button", { name: "4" })).toBeNull();
    expect(screen.getByRole("button", { name: "3" })).not.toHaveAttribute("data-hint");
  });

  it("keeps to at most 10 things and the answer among the numbers", () => {
    const schema = getPlugin("tap-count").payloadSchema;
    expect(schema.safeParse(payload).success).toBe(true);
    expect(schema.safeParse({ ...payload, choices: [4, 6, 3] }).success).toBe(false);
    expect(schema.safeParse({ groups: [{ asset: "apple", count: 7 }, { asset: "pear", count: 4 }], choices: [11, 10] }).success).toBe(false);
  });
});

describe("money-pay", () => {
  const payload = { price: 7000, notes: [1000, 2000, 5000, 10000], asset: "candy", name: "gói kẹo" };
  const wallet = () => screen.getByRole("group", { name: "Ví của em" });
  const tray = () => screen.getByRole("group", { name: "Em đưa" });
  const note = (v: string) => within(wallet()).getByRole("button", { name: `Tờ ${v} đồng` });

  it("pays by tapping notes; too much or too little is a different mistake", () => {
    const { onAnswer } = renderPlugin(makeItem("money-pay", payload));
    expect(screen.getByText("7.000 đồng")).toBeInTheDocument();
    fireEvent.click(note("10.000"));
    fireEvent.click(screen.getByRole("button", { name: "Trả tiền" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "money.pay-more" });
    // Chạm tờ trong khay để lấy lại.
    fireEvent.click(within(tray()).getByRole("button", { name: "Lấy lại tờ 10.000 đồng" }));
    fireEvent.click(note("5.000"));
    fireEvent.click(screen.getByRole("button", { name: "Trả tiền" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "money.pay-less" });
    fireEvent.click(note("1.000"));
    fireEvent.click(note("1.000"));
    fireEvent.click(screen.getByRole("button", { name: "Trả tiền" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("shows the running total, and at hint level 3 lights up the notes to use", () => {
    renderPlugin(makeItem("money-pay", payload), 3);
    fireEvent.click(note("2.000"));
    expect(tray()).toHaveTextContent("2.000 đồng");
    expect(note("5.000")).toHaveAttribute("data-hint", "true");
    expect(note("2.000")).toHaveAttribute("data-hint", "true");
    expect(note("10.000")).not.toHaveAttribute("data-hint");
  });

  it("only accepts prices the wallet can make", () => {
    const schema = getPlugin("money-pay").payloadSchema;
    expect(schema.safeParse(payload).success).toBe(true);
    expect(schema.safeParse({ ...payload, price: 7500 }).success).toBe(false);
    expect(schema.safeParse({ ...payload, notes: [5000, 10000], price: 7000 }).success).toBe(false);
  });
});

describe("clock-set", () => {
  it("speaks English on the English island", () => {
    renderPlugin(makeItem("clock-set", { hour: 7, minute: 30, move: "both", lang: "en-US" }));
    expect(screen.getByRole("button", { name: "Short hand (hours)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Long hand (minutes)" })).toBeInTheDocument();
    expect(within(screen.getByRole("group", { name: "Clock face" })).getByRole("button", { name: "Number 6" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
  });

  const dial = () => screen.getByRole("group", { name: "Mặt đồng hồ" });
  const num = (n: number) => within(dial()).getByRole("button", { name: `Số ${n}` });

  it("sets the short hand by tapping a number (the long hand already points where it should)", () => {
    const { onAnswer } = renderPlugin(makeItem("clock-set", { hour: 3, minute: 0, move: "hour" }));
    expect(screen.queryByRole("button", { name: /Kim dài/ })).toBeNull();
    fireEvent.click(num(4));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "time.hour" });
    fireEvent.click(num(3));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("moves both hands, one at a time, and spots hands swapped", () => {
    const { onAnswer } = renderPlugin(makeItem("clock-set", { hour: 2, minute: 30, move: "both" }));
    expect(screen.getByRole("button", { name: /Kim ngắn/ })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(num(6));
    fireEvent.click(screen.getByRole("button", { name: /Kim dài/ }));
    fireEvent.click(num(2));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "time.hands" });
    fireEvent.click(num(6));
    fireEvent.click(screen.getByRole("button", { name: /Kim ngắn/ }));
    fireEvent.click(num(2));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("tells a wrong minute from a wrong hour", () => {
    const { onAnswer } = renderPlugin(makeItem("clock-set", { hour: 7, minute: 15, move: "both" }));
    fireEvent.click(num(7));
    fireEvent.click(screen.getByRole("button", { name: /Kim dài/ }));
    fireEvent.click(num(4));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "time.minute" });
  });

  it("shows where the hands go at hint level 3", () => {
    renderPlugin(makeItem("clock-set", { hour: 9, minute: 30, move: "both" }), 3);
    expect(num(9)).toHaveAttribute("data-hint", "true");
    expect(num(6)).toHaveAttribute("data-hint", "true");
    expect(num(3)).not.toHaveAttribute("data-hint");
  });

  it("never starts on the answer: Xong straight away is wrong even for 12 o'clock", () => {
    for (const hour of [12, 6, 3]) {
      const { onAnswer, unmount } = renderPlugin(makeItem("clock-set", { hour, minute: 0, move: "hour" }));
      fireEvent.click(screen.getByRole("button", { name: "Xong" }));
      expect(onAnswer).toHaveBeenLastCalledWith(expect.objectContaining({ correct: false }));
      unmount();
    }
  });

  it("rejects minutes off the five-minute marks", () => {
    expect(getPlugin("clock-set").payloadSchema.safeParse({ hour: 3, minute: 7, move: "both" }).success).toBe(false);
    expect(getPlugin("clock-set").payloadSchema.safeParse({ hour: 13, minute: 0, move: "hour" }).success).toBe(false);
  });
});

describe("pattern-next", () => {
  const payload = {
    cells: [{ asset: "apple" }, { asset: "banana" }, { asset: "apple" }, { asset: "banana" }, { asset: "apple" }, null],
    unit: 2,
    choices: [
      { id: "banana", asset: "banana" },
      { id: "apple", asset: "apple", errorTag: "pattern.repeat" },
      { id: "orange", asset: "orange", errorTag: "pattern.repeat" },
    ],
    answerId: "banana",
  };

  it("shows the row with one empty box and fills it once answered right", () => {
    const { onAnswer } = renderPlugin(makeItem("pattern-next", payload));
    const row = screen.getByRole("list", { name: "Dãy có quy luật" });
    expect(row.querySelectorAll("li")).toHaveLength(6);
    expect(row.querySelector("[data-gap]")).toHaveTextContent("?");
    fireEvent.click(screen.getByRole("button", { name: /quả táo/ }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "pattern.repeat" });
    expect(row.querySelector("[data-gap]")).toHaveTextContent("?");
    fireEvent.click(screen.getByRole("button", { name: /quả chuối/ }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
    expect(row.querySelector("[data-gap]")).toHaveAttribute("data-filled", "true");
  });

  it("lets a row of long words wrap instead of squeezing them into tiny boxes", () => {
    const days = { cells: [{ text: "Monday" }, { text: "Tuesday" }, null], choices: [{ id: "a", text: "Wednesday" }, { id: "b", text: "Friday" }], answerId: "a" };
    renderPlugin(makeItem("pattern-next", days));
    expect(screen.getByRole("list", { name: "Dãy có quy luật" })).toHaveAttribute("data-words", "true");
    cleanup();
    renderPlugin(makeItem("pattern-next", payload));
    expect(screen.getByRole("list", { name: "Dãy có quy luật" })).not.toHaveAttribute("data-words");
  });

  it("rings the part that repeats from hint level 2", () => {
    const { rerender } = renderPlugin(makeItem("pattern-next", payload), 1);
    expect(document.querySelectorAll("[data-unit]")).toHaveLength(0);
    const { Component } = getPlugin("pattern-next");
    rerender(<Component item={makeItem("pattern-next", payload)} tier="mam" hintLevel={2} onAnswer={() => {}} />);
    expect(document.querySelectorAll("[data-unit]")).toHaveLength(2);
  });

  it("needs exactly one empty box", () => {
    const schema = getPlugin("pattern-next").payloadSchema;
    expect(schema.safeParse(payload).success).toBe(true);
    expect(schema.safeParse({ ...payload, cells: payload.cells.slice(0, 5) }).success).toBe(false);
    expect(schema.safeParse({ ...payload, cells: [...payload.cells, null] }).success).toBe(false);
    expect(schema.safeParse({ ...payload, unit: 9 }).success).toBe(false);
  });
});

describe("sort-bins", () => {
  const payload = {
    bins: [
      { id: "yes", label: "Bị hút", asset: "magnet" },
      { id: "no", label: "Không bị hút" },
    ],
    items: [
      { card: { text: "đinh" }, bin: "yes" },
      { card: { text: "nhẫn vàng" }, bin: "no", errorTag: "physics.all-metals-magnetic" },
    ],
  };
  const item = (name: string) => screen.getByTestId("sort-pool").querySelector(`[data-item="${name}"]`) as HTMLElement;
  const bin = (name: RegExp) => screen.getByRole("button", { name });

  it("reports correct once every item is in its bin", () => {
    const { onAnswer } = renderPlugin(makeItem("sort-bins", payload));
    fireEvent.click(item("đinh"));
    fireEvent.click(bin(/^Bị hút/));
    expect(onAnswer).not.toHaveBeenCalled();
    fireEvent.click(item("nhẫn vàng"));
    fireEvent.click(bin(/Không bị hút/));
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
  });

  it("reports a wrong bin with the item's error tag and keeps the item in the pool", () => {
    const { onAnswer } = renderPlugin(makeItem("sort-bins", payload));
    fireEvent.click(item("nhẫn vàng"));
    fireEvent.click(bin(/^Bị hút/));
    expect(onAnswer).toHaveBeenCalledWith({ correct: false, errorTag: "physics.all-metals-magnetic" });
    expect(item("nhẫn vàng")).toBeInTheDocument();
  });

  it("falls back to a generic error tag", () => {
    const { onAnswer } = renderPlugin(makeItem("sort-bins", payload));
    fireEvent.click(item("đinh"));
    fireEvent.click(bin(/Không bị hút/));
    expect(onAnswer).toHaveBeenCalledWith({ correct: false, errorTag: "sort.wrong" });
  });

  it("highlights an item and its bin at hint level 3", () => {
    renderPlugin(makeItem("sort-bins", payload), 3);
    expect(item("đinh")).toHaveAttribute("data-hint", "true");
    expect(bin(/^Bị hút/)).toHaveAttribute("data-hint", "true");
  });
});

describe("trace-letter", () => {
  const pad = () => screen.getByRole("img", { name: /Tô chữ/ }) as unknown as SVGSVGElement;
  const fitPad = () => {
    // Khung SVG 100×140 trùng tọa độ màn hình, để điểm chạm = điểm trong khung.
    pad().getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 140, right: 100, bottom: 140, x: 0, y: 0, toJSON() {} }) as DOMRect;
  };
  const traceStroke = (stroke: { x: number; y: number }[]) => {
    fireEvent.pointerDown(pad(), { clientX: stroke[0]!.x, clientY: stroke[0]!.y, pointerId: 1 });
    for (const p of stroke.slice(1)) fireEvent.pointerMove(pad(), { clientX: p.x, clientY: p.y, pointerId: 1 });
    fireEvent.pointerUp(pad(), { pointerId: 1 });
  };

  it("finishes the letter once the finger has gone over every stroke", async () => {
    const { letterCheckpoints } = await import("../content/letters");
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("trace-letter", { letter: "a", say: "a" }));
    fitPad();
    const [bowl, stem] = letterCheckpoints("a");
    traceStroke(bowl!);
    expect(pad().querySelectorAll('[data-stroke-done="true"]')).toHaveLength(1);
    act(() => vi.advanceTimersByTime(2000));
    expect(onAnswer).not.toHaveBeenCalled();
    traceStroke(stem!);
    act(() => vi.advanceTimersByTime(2000));
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
    vi.useRealTimers();
  });

  it("does not count a scribble far from the letter, and can start again", async () => {
    const { letterCheckpoints } = await import("../content/letters");
    const { onAnswer } = renderPlugin(makeItem("trace-letter", { letter: "l" }));
    fitPad();
    traceStroke([{ x: 90, y: 10 }, { x: 95, y: 130 }]);
    expect(pad().querySelectorAll('[data-hit="true"]')).toHaveLength(0);
    traceStroke(letterCheckpoints("l")[0]!.slice(0, 5));
    expect(pad().querySelectorAll('[data-hit="true"]').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Tô lại" }));
    expect(pad().querySelectorAll('[data-hit="true"]')).toHaveLength(0);
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("says the letter in English when the payload is English", async () => {
    const { letterCheckpoints } = await import("../content/letters");
    const said: { text: string; lang?: string }[] = [];
    vi.stubGlobal("SpeechSynthesisUtterance", class { lang = ""; constructor(public text: string) {} });
    vi.stubGlobal("speechSynthesis", { speak: (u: { text: string; lang: string }) => said.push({ text: u.text, lang: u.lang }), cancel() {}, getVoices: () => [] });
    renderPlugin(makeItem("trace-letter", { letter: "z", say: "z, zebra", lang: "en-US" }));
    fitPad();
    for (const stroke of letterCheckpoints("z")) traceStroke(stroke);
    expect(said.at(-1)).toEqual({ text: "z, zebra", lang: "en-US" });
    vi.unstubAllGlobals();
  });

  it("shows the things to count above a digit to trace", () => {
    renderPlugin(makeItem("trace-letter", { letter: "3", say: "ba", visuals: [{ asset: "apple", count: 3 }] }));
    expect(screen.getByRole("img", { name: "Tô chữ 3" })).toBeInTheDocument();
    expect(document.querySelectorAll(".trace-things [data-asset]")).toHaveLength(3);
  });

  it("numbers where each stroke starts, and shows the way at the top hint", () => {
    renderPlugin(makeItem("trace-letter", { letter: "t" }), 3);
    expect(pad().querySelectorAll(".trace-start")).toHaveLength(2);
    expect(pad().querySelectorAll('[data-hint="true"]')).toHaveLength(1);
  });
});

describe("number-line", () => {
  const payload = { min: 0, max: 10, step: 1, labelEvery: 5, target: 7 };
  const ticks = () => screen.getAllByRole("button", { name: /^Vạch/ });

  it("shows only some numbers; the child taps the tick where the number belongs", () => {
    const { onAnswer } = renderPlugin(makeItem("number-line", payload));
    expect(ticks()).toHaveLength(11);
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.queryByText("7")).toBeNull();
    fireEvent.click(ticks()[8]!);
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "numberline.off-by-one" });
    expect(ticks()[8]).toBeDisabled();
    expect(screen.getByText("8")).toBeInTheDocument();
    fireEvent.click(ticks()[2]!);
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "numberline.place" });
    fireEvent.click(ticks()[7]!);
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("narrows to the stretch between the known numbers at hint 2, and points at the tick at hint 3", () => {
    const { rerender, onAnswer, Component, item } = (() => {
      const item = makeItem("number-line", payload);
      const r = renderPlugin(item, 2);
      return { ...r, item, Component: getPlugin("number-line").Component };
    })();
    expect(ticks().filter((b) => !(b as HTMLButtonElement).disabled).map((b) => b.getAttribute("data-value"))).toEqual(["5", "6", "7", "8", "9", "10"]);
    expect(document.querySelectorAll("[data-outside]")).toHaveLength(5);
    rerender(<Component item={item} tier="choi" hintLevel={3} onAnswer={onAnswer} />);
    expect(document.querySelector('[data-hint="true"]')?.getAttribute("data-value")).toBe("7");
  });
});

describe("spell-word", () => {
  const payload = { letters: ["m", "è", "o"], distractors: ["e", "a"], asset: "cat", say: "mèo" };
  const tile = (name: string) => screen.getAllByRole("button", { name: `Chữ ${name}` }).find((b) => !(b as HTMLButtonElement).disabled)!;
  const slots = () => [...document.querySelectorAll(".spell-slot")].map((s) => s.textContent);

  it("fills the slots one tap at a time; a wrong tile shakes and nothing moves", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("spell-word", payload));
    expect(screen.getAllByRole("button", { name: /^Chữ / })).toHaveLength(5);
    expect(slots()).toEqual(["", "", ""]);
    fireEvent.click(tile("m"));
    expect(slots()).toEqual(["m", "", ""]);
    fireEvent.click(tile("e"));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "spell.letter" });
    expect(slots()).toEqual(["m", "", ""]);
    fireEvent.click(tile("è"));
    fireEvent.click(tile("o"));
    expect(slots()).toEqual(["m", "è", "o"]);
    expect(onAnswer).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(1000));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("drops the extra tiles at hint 2 and lights the next tile at hint 3", () => {
    const item = makeItem("spell-word", payload);
    const { rerender, onAnswer } = renderPlugin(item, 2);
    expect(screen.getAllByRole("button", { name: /^Chữ / })).toHaveLength(3);
    const { Component } = getPlugin("spell-word");
    rerender(<Component item={item} tier="choi" hintLevel={3} onAnswer={onAnswer} />);
    expect(document.querySelector('[data-hint="true"]')).toHaveTextContent("m");
    fireEvent.click(tile("m"));
    expect(document.querySelector('[data-hint="true"]')).toHaveTextContent("è");
  });

  it("does not mark a letter wrong when the same letter is needed later", () => {
    const { onAnswer } = renderPlugin(makeItem("spell-word", { letters: ["b", "ố", "b"], asset: "ball" }));
    fireEvent.click(tile("b"));
    fireEvent.click(tile("b"));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "spell.letter" });
    fireEvent.click(tile("ố"));
    fireEvent.click(tile("b"));
    expect(slots()).toEqual(["b", "ố", "b"]);
  });
});

describe("circuit-lab", () => {
  it("slides the thing into the gap: a coin lights the bulb, so guessing “lights up” is right", async () => {
    vi.useFakeTimers();
    const { CONNECT_MS } = await import("./circuit-lab");
    const { onAnswer } = renderPlugin(makeItem("circuit-lab", { object: { asset: "coin", name: "đồng xu" }, conducts: true }));
    fireEvent.click(screen.getByRole("button", { name: /Đèn sáng/ }));
    expect(onAnswer).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(CONNECT_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
    expect(document.querySelector(".clab")).toHaveAttribute("data-lit", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Đèn sáng! Đồng xu cho dòng điện đi qua — là vật dẫn điện.");
  });

  it("a plastic ruler leaves the bulb dark; guessing it lights up is the insulator mix-up", async () => {
    vi.useFakeTimers();
    const { CONNECT_MS } = await import("./circuit-lab");
    const { onAnswer } = renderPlugin(makeItem("circuit-lab", { object: { asset: "ruler", name: "thước nhựa" }, conducts: false }));
    fireEvent.click(screen.getByRole("button", { name: /Đèn sáng/ }));
    act(() => vi.advanceTimersByTime(CONNECT_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "electric.insulator" });
    expect(document.querySelector(".clab")).not.toHaveAttribute("data-lit");
    expect(screen.getByRole("button", { name: /Đèn sáng/ })).toBeDisabled();
  });

  it("points at the right answer at hint 3", () => {
    renderPlugin(makeItem("circuit-lab", { object: { asset: "key", name: "chìa khóa" }, conducts: true }), 3);
    expect(document.querySelector('[data-hint="true"]')).toHaveTextContent(/Đèn sáng/);
  });
});

describe("fraction-shade", () => {
  const parts = () => screen.getAllByRole("button", { name: /^Phần \d+/ });
  const done = () => screen.getByRole("button", { name: "Xong" });

  it("shades and unshades parts by tapping; Xong checks that exactly the asked share is shaded", () => {
    const { onAnswer } = renderPlugin(makeItem("fraction-shade", { parts: 4, num: 3, den: 4, shape: "circle" }));
    expect(parts()).toHaveLength(4);
    expect(done()).toBeDisabled();
    fireEvent.click(parts()[0]!);
    fireEvent.click(parts()[1]!);
    expect(parts()[0]).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(done());
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "fraction.shade" });
    fireEvent.click(parts()[3]!);
    fireEvent.click(done());
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
    expect(parts()[2]).toHaveAttribute("aria-disabled", "true");
  });

  it("asks for an equal share on more parts: 1/2 of a bar of 6 is 3 parts; shading 1 part is the numerator mix-up", () => {
    const { onAnswer } = renderPlugin(makeItem("fraction-shade", { parts: 6, num: 1, den: 2, shape: "bar" }));
    fireEvent.click(parts()[4]!);
    fireEvent.click(done());
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "fraction.equivalent" });
    fireEvent.click(parts()[0]!);
    fireEvent.click(parts()[1]!);
    fireEvent.click(done());
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("lights the parts still to shade at hint 3", () => {
    renderPlugin(makeItem("fraction-shade", { parts: 5, num: 2, den: 5, shape: "bar" }), 3);
    expect(document.querySelectorAll('[data-hint="true"]')).toHaveLength(2);
    fireEvent.click(parts()[3]!);
    expect(document.querySelectorAll('[data-hint="true"]')).toHaveLength(1);
  });
});

describe("pick-all", () => {
  const payload = {
    scene: "rain",
    cards: [
      { id: "a", asset: "umbrella", text: "Ô", ok: true },
      { id: "b", asset: "coat", text: "Áo mưa", ok: true },
      { id: "c", asset: "sunglasses", text: "Kính râm", ok: false, errorTag: "weather.dress" },
      { id: "d", asset: "boots", text: "Ủng", ok: true },
    ],
  };
  const card = (name: string) => screen.getByRole("button", { name: new RegExp(name) });

  it("toggles cards; Xong is right only with every right card and no wrong one", () => {
    const { onAnswer } = renderPlugin(makeItem("pick-all", payload));
    const done = screen.getByRole("button", { name: "Xong" });
    expect(done).toBeDisabled();
    fireEvent.click(card("Ô"));
    fireEvent.click(card("Kính râm"));
    expect(card("Kính râm")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(done);
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "weather.dress" });
    fireEvent.click(card("Kính râm"));
    fireEvent.click(done);
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "pick.missed" });
    fireEvent.click(card("Áo mưa"));
    fireEvent.click(card("Ủng"));
    fireEvent.click(done);
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("says a card's words when it is picked (not when it is put back), in English when the payload is English", () => {
    const said: { text: string; lang?: string }[] = [];
    vi.stubGlobal("SpeechSynthesisUtterance", class { lang = ""; constructor(public text: string) {} });
    vi.stubGlobal("speechSynthesis", { speak: (u: { text: string; lang: string }) => said.push({ text: u.text, lang: u.lang }), cancel() {}, getVoices: () => [] });
    renderPlugin(makeItem("pick-all", payload));
    fireEvent.click(card("Ô"));
    fireEvent.click(card("Ô"));
    expect(said).toEqual([{ text: "Ô", lang: "vi-VN" }]);
    cleanup();
    renderPlugin(makeItem("pick-all", { lang: "en-US", cards: [{ id: "a", text: "cat", ok: true }, { id: "b", text: "dog", ok: true }, { id: "c", text: "book", ok: false }] }));
    fireEvent.click(card("cat"));
    expect(said.at(-1)).toEqual({ text: "cat", lang: "en-US" });
    vi.unstubAllGlobals();
  });

  it("drops a wrong card at hint 2 and lights the right ones still to pick at hint 3", () => {
    const item = makeItem("pick-all", payload);
    const { rerender, onAnswer } = renderPlugin(item, 2);
    expect(screen.queryByRole("button", { name: /Kính râm/ })).toBeNull();
    const { Component } = getPlugin("pick-all");
    fireEvent.click(card("Ô"));
    rerender(<Component item={item} tier="choi" hintLevel={3} onAnswer={onAnswer} />);
    expect(document.querySelectorAll('[data-hint="true"]')).toHaveLength(2);
  });
});

describe("balance-scale", () => {
  const payload = { object: { asset: "watermelon", name: "quả dưa hấu", mass: 7 }, unit: "kg", weights: [1, 2, 2, 5] };
  const tray = () => screen.getByRole("group", { name: "Quả cân" });
  const pan = () => screen.getByRole("group", { name: "Đĩa bên phải" });
  const release = () => screen.getByRole("button", { name: "Thả cân" });

  it("moves weights from the tray to the pan and back; the beam stays locked until it is let go", () => {
    const { onAnswer } = renderPlugin(makeItem("balance-scale", payload));
    expect(screen.getByText("7 kg")).toBeInTheDocument();
    expect(release()).toBeDisabled();
    fireEvent.click(within(tray()).getByRole("button", { name: "Quả cân 5 kg" }));
    expect(within(pan()).getByRole("button", { name: "Quả cân 5 kg" })).toBeInTheDocument();
    fireEvent.click(within(pan()).getByRole("button", { name: "Quả cân 5 kg" }));
    expect(within(tray()).getAllByRole("button")).toHaveLength(4);
    expect(document.querySelector(".balance-scale")).toHaveAttribute("data-tilt", "0");
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("tips toward the heavier side when let go, and is right only when level", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("balance-scale", payload));
    fireEvent.click(within(tray()).getByRole("button", { name: "Quả cân 5 kg" }));
    fireEvent.click(release());
    expect(document.querySelector(".balance-scale")).toHaveAttribute("data-tilt", "left");
    act(() => vi.advanceTimersByTime(BALANCE_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "balance.too-little" });
    fireEvent.click(within(tray()).getAllByRole("button", { name: "Quả cân 2 kg" })[0]!);
    expect(document.querySelector(".balance-scale")).toHaveAttribute("data-tilt", "0");
    fireEvent.click(within(tray()).getByRole("button", { name: "Quả cân 2 kg" }));
    fireEvent.click(release());
    expect(document.querySelector(".balance-scale")).toHaveAttribute("data-tilt", "right");
    act(() => vi.advanceTimersByTime(BALANCE_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "balance.too-much" });
    fireEvent.click(within(pan()).getAllByRole("button", { name: "Quả cân 2 kg" })[0]!);
    fireEvent.click(release());
    expect(document.querySelector(".balance-scale")).toHaveAttribute("data-tilt", "level");
    act(() => vi.advanceTimersByTime(BALANCE_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
    vi.useRealTimers();
  });

  it("shows the pan's total at hint 2 and lights a set of weights that balances at hint 3", () => {
    const item = makeItem("balance-scale", payload);
    const { rerender, onAnswer } = renderPlugin(item, 1);
    expect(screen.queryByText(/Đĩa phải:/)).toBeNull();
    const { Component } = getPlugin("balance-scale");
    rerender(<Component item={item} tier="choi" hintLevel={2} onAnswer={onAnswer} />);
    expect(screen.getByText("Đĩa phải: 0 kg")).toBeInTheDocument();
    rerender(<Component item={item} tier="choi" hintLevel={3} onAnswer={onAnswer} />);
    const lit = [...document.querySelectorAll('[data-hint="true"]')].map((b) => b.getAttribute("aria-label"));
    expect(lit.sort()).toEqual(["Quả cân 2 kg", "Quả cân 5 kg"]);
  });

  it("rejects weights that can never balance the object", () => {
    expect(validateItem(makeItem("balance-scale", { ...payload, weights: [2, 4] })).ok).toBe(false);
    expect(validateItem(makeItem("balance-scale", payload)).ok).toBe(true);
  });
});

describe("balance-scale: which is heavier (Mầm)", () => {
  const payload = { compare: { left: { asset: "feather" }, right: { asset: "watermelon" }, heavier: "right", ask: "heavier" } };

  it("puts both things on the pans; tapping one lets the beam go toward the heavier side, right only for the asked one", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("balance-scale", payload));
    expect(screen.queryByRole("button", { name: "Thả cân" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /chiếc lông vũ/ }));
    expect(document.querySelector(".balance-scale")).toHaveAttribute("data-tilt", "right");
    act(() => vi.advanceTimersByTime(BALANCE_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "length.compare" });
    fireEvent.click(screen.getByRole("button", { name: /quả dưa hấu/ }));
    act(() => vi.advanceTimersByTime(BALANCE_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
    vi.useRealTimers();
  });

  it("asks for the lighter one too, and lights the answer at hint 3", () => {
    renderPlugin(makeItem("balance-scale", { compare: { ...payload.compare, ask: "lighter" } }), 3);
    expect(screen.getByRole("button", { name: /chiếc lông vũ/ })).toHaveAttribute("data-hint", "true");
    expect(screen.getByRole("button", { name: /quả dưa hấu/ })).not.toHaveAttribute("data-hint");
  });
});

describe("shape-build", () => {
  const payload = {
    name: "ngôi nhà",
    slots: [
      { id: "body", shape: "square", x: 50, y: 90, w: 100, h: 90, color: "#fbbf24" },
      { id: "roof", shape: "triangle", x: 40, y: 30, w: 120, h: 60, color: "#ef4444" },
      { id: "door", shape: "rect", x: 88, y: 130, w: 24, h: 50, color: "#92400e" },
    ],
    extras: [{ shape: "circle", w: 40, h: 40, color: "#22c55e" }],
  };
  const tray = () => screen.getByRole("group", { name: "Các hình" });

  it("places a piece when its outline is tapped, counts a wrong outline as a mistake, and is right when the picture is whole", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("shape-build", payload));
    expect(within(tray()).getAllByRole("button")).toHaveLength(4);
    fireEvent.click(within(tray()).getByRole("button", { name: "Hình tam giác" }));
    expect(within(tray()).getByRole("button", { name: "Hình tam giác" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Chỗ trống 1" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "shapes.build" });
    fireEvent.click(screen.getByRole("button", { name: "Chỗ trống 2" }));
    expect(screen.queryByRole("button", { name: "Chỗ trống 2" })).toBeNull();
    expect(within(tray()).queryByRole("button", { name: "Hình tam giác" })).toBeNull();
    fireEvent.click(within(tray()).getByRole("button", { name: "Hình vuông" }));
    fireEvent.click(screen.getByRole("button", { name: "Chỗ trống 1" }));
    fireEvent.click(within(tray()).getByRole("button", { name: "Hình chữ nhật" }));
    fireEvent.click(screen.getByRole("button", { name: "Chỗ trống 3" }));
    act(() => vi.advanceTimersByTime(BUILD_FINISH_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
    expect(onAnswer).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("drops the extra pieces at hint 2 and lights a piece and its place at hint 3", () => {
    const item = makeItem("shape-build", payload);
    const { rerender, onAnswer } = renderPlugin(item, 2);
    expect(within(tray()).getAllByRole("button")).toHaveLength(3);
    const { Component } = getPlugin("shape-build");
    rerender(<Component item={item} tier="mam" hintLevel={3} onAnswer={onAnswer} />);
    const lit = document.querySelectorAll('[data-hint="true"]');
    expect(lit).toHaveLength(2);
  });

  it("places a piece with the keyboard too (Enter or Space on an outline)", () => {
    renderPlugin(makeItem("shape-build", payload));
    fireEvent.click(within(tray()).getByRole("button", { name: "Hình tam giác" }));
    fireEvent.keyDown(screen.getByRole("button", { name: "Chỗ trống 2" }), { key: " " });
    expect(screen.queryByRole("button", { name: "Chỗ trống 2" })).toBeNull();
  });

  it("tells pieces of the same shape apart by size", () => {
    renderPlugin(makeItem("shape-build", { name: "người tuyết", slots: [{ id: "a", shape: "circle", x: 60, y: 100, w: 80, h: 80, color: "#fff" }, { id: "b", shape: "circle", x: 75, y: 50, w: 50, h: 50, color: "#fff" }] }));
    expect(within(tray()).getByRole("button", { name: "Hình tròn to" })).toBeInTheDocument();
    expect(within(tray()).getByRole("button", { name: "Hình tròn nhỏ" })).toBeInTheDocument();
  });
});

describe("safe-path", () => {
  const payload = { rows: [".....", "RRZRR", "....."], start: [0, 0], goal: [2, 4] };
  const cell = (r: number, c: number) => document.querySelector(`[data-cell="${r}-${c}"]`) as HTMLElement;

  it("walks one step at a time onto the pavement and the crossing; stepping on the road is a mistake; reaching school is right", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("safe-path", payload));
    expect(cell(0, 0)).toHaveAttribute("data-here", "true");
    fireEvent.click(cell(1, 0));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "path.road" });
    expect(cell(0, 0)).toHaveAttribute("data-here", "true");
    fireEvent.click(cell(2, 4)); // không liền kề: không đi
    expect(cell(0, 0)).toHaveAttribute("data-here", "true");
    for (const [r, c] of [[0, 1], [0, 2], [1, 2], [2, 2], [2, 3], [2, 4]] as const) fireEvent.click(cell(r, c));
    act(() => vi.advanceTimersByTime(PATH_FINISH_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
    expect(onAnswer).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("walks with the arrow keys too", () => {
    const { onAnswer } = renderPlugin(makeItem("safe-path", payload));
    const map = screen.getByRole("group", { name: "Bản đồ đường đi" });
    fireEvent.keyDown(map, { key: "ArrowRight" });
    expect(cell(0, 1)).toHaveAttribute("data-here", "true");
    fireEvent.keyDown(map, { key: "ArrowDown" });
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "path.road" });
    fireEvent.keyDown(map, { key: "ArrowUp" }); // ra ngoài bản đồ: đứng yên
    expect(cell(0, 1)).toHaveAttribute("data-here", "true");
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it("calls water and building sites hazards", () => {
    const { onAnswer } = renderPlugin(makeItem("safe-path", { rows: [".W", "X."], start: [0, 0], goal: [1, 1] }));
    fireEvent.click(cell(0, 1));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "path.hazard" });
  });

  it("lights the next step of a safe way at hint 3, and always tells the next step for tests", () => {
    renderPlugin(makeItem("safe-path", payload), 3);
    expect(document.querySelector(".safe-path")).toHaveAttribute("data-next", "0-1");
    expect(cell(0, 1)).toHaveAttribute("data-hint", "true");
  });

  it("rejects maps with no safe way through", () => {
    expect(validateItem(makeItem("safe-path", { rows: ["...", "RRR", "..."], start: [0, 0], goal: [2, 2] })).ok).toBe(false);
    expect(validateItem(makeItem("safe-path", payload)).ok).toBe(true);
  });
});

describe("hundred-chart", () => {
  const find = { from: 41, rows: 3, find: { target: 57, blanks: [47, 56, 57, 67] } };
  const cell = (n: number) => document.querySelector(`[data-cell="${n}"]`) as HTMLElement;

  it("find: a gap one row off is a tens mistake, one square off is a ones mistake; the right gap is right", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("hundred-chart", find));
    expect(screen.getAllByRole("button")).toHaveLength(4);
    expect(screen.getByText("55")).toBeInTheDocument();
    fireEvent.click(cell(47));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "chart.tens" });
    fireEvent.click(cell(56));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "chart.ones" });
    fireEvent.click(cell(57));
    expect(cell(57)).toHaveTextContent("57");
    act(() => vi.advanceTimersByTime(CHART_FINISH_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
    vi.useRealTimers();
  });

  it("find: hint 2 lights the row, hint 3 the gap", () => {
    renderPlugin(makeItem("hundred-chart", find), 3);
    expect(cell(57)).toHaveAttribute("data-hint", "true");
    expect(cell(51)).toHaveAttribute("data-row-hint", "true");
    expect(cell(41)).not.toHaveAttribute("data-row-hint");
  });

  it("skip: colour every number counting on by 5, then Xong", () => {
    const { onAnswer } = renderPlugin(makeItem("hundred-chart", { from: 1, rows: 3, skip: { start: 5, step: 5 } }));
    for (const n of [5, 10, 15, 20, 25]) fireEvent.click(cell(n));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "chart.skip" });
    fireEvent.click(cell(30));
    expect(cell(30)).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("skip: hint 2 colours the first two for the child, hint 3 lights the next one", () => {
    renderPlugin(makeItem("hundred-chart", { from: 1, rows: 3, skip: { start: 5, step: 5 } }), 3);
    expect(cell(5)).toHaveAttribute("aria-pressed", "true");
    expect(cell(10)).toHaveAttribute("aria-pressed", "true");
    expect(cell(15)).toHaveAttribute("data-hint", "true");
  });

  it("rejects charts that do not start a row or run past 100, and gaps outside the chart", () => {
    expect(validateItem(makeItem("hundred-chart", find)).ok).toBe(true);
    expect(validateItem(makeItem("hundred-chart", { ...find, from: 40 })).ok).toBe(false);
    expect(validateItem(makeItem("hundred-chart", { ...find, from: 91 })).ok).toBe(false);
    expect(validateItem(makeItem("hundred-chart", { ...find, find: { target: 57, blanks: [47, 99] } })).ok).toBe(false);
    expect(validateItem(makeItem("hundred-chart", { from: 1, rows: 2, skip: { start: 9, step: 9 } })).ok).toBe(false);
  });
});

describe("body-map", () => {
  const part = (id: string) => document.querySelector(`[data-part="${id}"]`) as Element;

  it("asks for each part in turn; a wrong part is a mistake but the child keeps going; all found is right", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("body-map", { asks: ["nose", "knee"] }));
    expect(screen.getByText("cái mũi")).toBeInTheDocument();
    fireEvent.click(part("ear"));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "body.part" });
    fireEvent.click(part("nose"));
    expect(screen.getByText("đầu gối")).toBeInTheDocument();
    expect(document.querySelector(".body-map")).toHaveAttribute("data-ask", "knee");
    fireEvent.click(part("knee"));
    act(() => vi.advanceTimersByTime(BODY_FINISH_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
    expect(onAnswer).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("speaks English names on the English island", () => {
    renderPlugin(makeItem("body-map", { asks: ["shoulder"], lang: "en-US" }));
    expect(screen.getByText("shoulders")).toBeInTheDocument();
    expect(screen.getByText("Touch your")).toBeInTheDocument();
  });

  it("lights the part at hint 3, and every part is a button with its name", () => {
    renderPlugin(makeItem("body-map", { asks: ["hand"] }), 3);
    expect(part("hand")).toHaveAttribute("data-hint", "true");
    for (const id of BODY_PARTS.map((p) => p.id)) expect(part(id)).toHaveAttribute("role", "button");
  });

  it("rejects unknown parts and asking the same part twice", () => {
    expect(validateItem(makeItem("body-map", { asks: ["nose"] })).ok).toBe(true);
    expect(validateItem(makeItem("body-map", { asks: ["tail"] })).ok).toBe(false);
    expect(validateItem(makeItem("body-map", { asks: ["nose", "nose"] })).ok).toBe(false);
  });
});

describe("melt-lab", () => {
  const ice = { object: { asset: "ice-cream", name: "Que kem" }, melts: true };
  const spoon = { object: { asset: "spoon", name: "Chiếc thìa sắt" }, melts: false, heat: "sun", misconceptionTag: "heat.state" };

  it("puts the thing in the sun, then reports a right guess and shows it melting", () => {
    vi.useFakeTimers();
    const { onAnswer, container } = renderPlugin(makeItem("melt-lab", ice));
    fireEvent.click(screen.getByRole("button", { name: /^Tan chảy/ }));
    expect(onAnswer).not.toHaveBeenCalled();
    expect(container.querySelector(".melt")).toHaveAttribute("data-phase", "heat");
    act(() => vi.advanceTimersByTime(MELT_MS));
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
    expect(screen.getByRole("status")).toHaveTextContent("Que kem tan chảy rồi!");
    expect(container.querySelector(".melt")).toHaveAttribute("data-melted", "true");
  });

  it("reports the misconception when a solid that stays hard is expected to melt, and lets the child try the other button", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("melt-lab", spoon));
    fireEvent.click(screen.getByRole("button", { name: /^Tan chảy/ }));
    act(() => vi.advanceTimersByTime(MELT_MS));
    expect(onAnswer).toHaveBeenCalledWith({ correct: false, errorTag: "heat.state" });
    expect(screen.getByRole("status")).toHaveTextContent("Chiếc thìa sắt vẫn cứng như cũ.");
    expect(screen.getByRole("button", { name: /^Tan chảy/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /^Vẫn cứng/ })).toBeEnabled();
  });

  it("heats by the fire when asked, and lights the right button at hint 3", () => {
    renderPlugin(makeItem("melt-lab", { object: { asset: "candle", name: "Cây nến" }, melts: true, heat: "fire" }), 3);
    expect(screen.getByText(/Đặt gần lửa/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Tan chảy/ })).toHaveAttribute("data-hint", "true");
  });
});

describe("place-it", () => {
  const under = { thing: { asset: "ball", name: "quả bóng" }, place: "table", where: "under" };

  it("says where to put the thing; a wrong spot is a mistake, the right spot is right", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("place-it", under));
    expect(screen.getByText(/Đặt quả bóng ở/)).toHaveTextContent("Đặt quả bóng ở dưới cái bàn");
    expect(screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual(["trên cái bàn", "dưới cái bàn", "bên cạnh cái bàn"]);
    fireEvent.click(screen.getByRole("button", { name: "trên cái bàn" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "place.wrong" });
    fireEvent.click(screen.getByRole("button", { name: "dưới cái bàn" }));
    expect(document.querySelector(".place-it")).toHaveAttribute("data-at", "under");
    act(() => vi.advanceTimersByTime(PLACE_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
    vi.useRealTimers();
  });

  it("a box has an inside; English says “Put the … in the box.”", () => {
    renderPlugin(makeItem("place-it", { thing: { asset: "cat", name: "cat" }, place: "box", where: "in", lang: "en-US" }));
    expect(screen.getByText("Put the cat in the box.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "in the box" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "under the box" })).toBeNull();
  });

  it("lights the right spot at hint 3", () => {
    renderPlugin(makeItem("place-it", under), 3);
    expect(screen.getByRole("button", { name: "dưới cái bàn" })).toHaveAttribute("data-hint", "true");
  });

  it("rejects spots a place does not have", () => {
    expect(validateItem(makeItem("place-it", under)).ok).toBe(true);
    expect(validateItem(makeItem("place-it", { ...under, where: "in" })).ok).toBe(false);
    expect(validateItem(makeItem("place-it", { ...under, place: "box", where: "under" })).ok).toBe(false);
  });
});

describe("a reading passage above any game", () => {
  const story = "Tom has a red ball. He kicks the ball. The ball goes into the box.";

  it("shows the item's passage (English marked as English) above an ordering game", () => {
    const item = { ...makeItem("order-sequence", { tokens: ["Tom has a red ball.", "He kicks the ball."], lang: "en-US" }), passage: story, passageLang: "en-US" as const };
    expect(validateItem(item).ok).toBe(true);
    renderPlugin(item);
    expect(screen.getByTestId("passage")).toHaveTextContent(story);
    expect(screen.getByTestId("passage").querySelector("p")).toHaveAttribute("lang", "en");
  });

  it("multiple choice falls back to the item's passage; long passages are refused", () => {
    renderPlugin({ ...makeItem("multiple-choice", { choices: [{ id: "a", text: "ball" }, { id: "b", text: "cat" }], answerId: "a" }), passage: story });
    expect(screen.getByTestId("mc-passage")).toHaveTextContent(story);
    expect(screen.queryByTestId("passage")).toBeNull();
    expect(validateItem({ ...makeItem("order-sequence", { tokens: ["a", "b"] }), passage: "a".repeat(501) }).ok).toBe(false);
  });
});


describe("tone-mark", () => {
  const fish = { word: "cá", asset: "fish" };

  it("shows the bare syllable; a tone button puts that mark on it; Xong checks", () => {
    const { onAnswer } = renderPlugin(makeItem("tone-mark", fish));
    expect(screen.getByTestId("tone-word")).toHaveTextContent("ca");
    expect(screen.getAllByRole("button", { name: /^Dấu|Không dấu/ })).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "Dấu huyền" }));
    expect(screen.getByTestId("tone-word")).toHaveTextContent("cà");
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "tone.mark" });
    fireEvent.click(screen.getByRole("button", { name: "Dấu sắc" }));
    expect(screen.getByTestId("tone-word")).toHaveTextContent("cá");
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("names the hỏi/ngã mix-up", () => {
    const { onAnswer } = renderPlugin(makeItem("tone-mark", { word: "sữa" }));
    fireEvent.click(screen.getByRole("button", { name: "Dấu hỏi" }));
    expect(screen.getByTestId("tone-word")).toHaveTextContent("sửa");
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "tone.hoi-nga" });
  });

  it("Xong waits for a choice; hint 2 hides a wrong tone, hint 3 lights the right one", () => {
    renderPlugin(makeItem("tone-mark", fish), 3);
    expect(screen.getByRole("button", { name: "Xong" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Dấu sắc" })).toHaveAttribute("data-hint", "true");
    expect(screen.getAllByRole("button", { name: /^Dấu|Không dấu/ })).toHaveLength(5);
  });

  it("accepts one syllable whose mark sits where the rules put it", () => {
    expect(validateItem(makeItem("tone-mark", fish)).ok).toBe(true);
    expect(validateItem(makeItem("tone-mark", { word: "con cá" })).ok).toBe(false);
    expect(validateItem(makeItem("tone-mark", { word: "thuyền" })).ok).toBe(true);
    expect(validateItem(makeItem("tone-mark", { word: "hòa" })).ok).toBe(false);
  });
});

describe("picture-graph", () => {
  it("speaks English on the English island", () => {
    renderPlugin(makeItem("picture-graph", { rows: [{ asset: "cat", name: "cats", count: 2 }, { asset: "dog", name: "dogs", count: 1 }], lang: "en-US" }));
    expect(screen.getByRole("group", { name: "Things to count" })).toBeInTheDocument();
    expect(within(screen.getByRole("group", { name: "Row: cats" })).getByRole("button", { name: "Box 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
  });

  const fruit = { rows: [{ asset: "apple", name: "táo", count: 3 }, { asset: "banana", name: "chuối", count: 2 }] };

  it("scatters the things; tapping a row's cells fills it; Xong checks every row", () => {
    const { onAnswer } = renderPlugin(makeItem("picture-graph", fruit));
    expect(document.querySelectorAll(".pg-thing")).toHaveLength(5);
    const apples = screen.getByRole("group", { name: "Hàng táo" });
    const bananas = screen.getByRole("group", { name: "Hàng chuối" });
    fireEvent.click(within(apples).getByRole("button", { name: "Ô 3" }));
    expect(apples).toHaveAttribute("data-filled", "3");
    fireEvent.click(within(bananas).getByRole("button", { name: "Ô 3" }));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "graph.count" });
    // Chạm lại ô cuối đã tô thì bỏ bớt một ô.
    fireEvent.click(within(bananas).getByRole("button", { name: "Ô 3" }));
    expect(bananas).toHaveAttribute("data-filled", "2");
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("lets the child tick things off while counting", () => {
    renderPlugin(makeItem("picture-graph", fruit));
    const first = screen.getAllByRole("button", { name: /^táo/ })[0]!;
    fireEvent.click(first);
    expect(first).toHaveAttribute("aria-pressed", "true");
  });

  it("hint 3 shows how many cells each row needs", () => {
    renderPlugin(makeItem("picture-graph", fruit), 3);
    const apples = screen.getByRole("group", { name: "Hàng táo" });
    expect(within(apples).getAllByRole("button").filter((b) => b.getAttribute("data-hint") === "true")).toHaveLength(3);
  });

  it("takes 2–4 rows of 0–8 things, all different pictures", () => {
    expect(validateItem(makeItem("picture-graph", fruit)).ok).toBe(true);
    expect(validateItem(makeItem("picture-graph", { rows: [fruit.rows[0]] })).ok).toBe(false);
    expect(validateItem(makeItem("picture-graph", { rows: [fruit.rows[0], { ...fruit.rows[0], name: "táo xanh" }] })).ok).toBe(false);
    expect(validateItem(makeItem("picture-graph", { rows: [fruit.rows[0], { ...fruit.rows[1], count: 9 }] })).ok).toBe(false);
  });
});

describe("area-grid", () => {
  const six = { cols: 6, rows: 4, area: 6 };

  it("tapping squares colours them and counts the area; Xong checks a rectangle of that area", () => {
    const { onAnswer } = renderPlugin(makeItem("area-grid", six));
    const grid = screen.getByRole("group", { name: "Lưới ô vuông" });
    const tap = (r: number, c: number) => fireEvent.click(within(grid).getByRole("button", { name: `Hàng ${r}, cột ${c}` }));
    // 2 × 3 = 6 nhưng tô lệch một ô → không phải hình chữ nhật.
    [[1, 1], [1, 2], [1, 3], [2, 1], [2, 2], [2, 4]].forEach(([r, c]) => tap(r!, c!));
    expect(screen.getByRole("status")).toHaveTextContent("Diện tích: 6 ô vuông");
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "area.shape" });
    tap(2, 4);
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "area.count" });
    tap(2, 3);
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("with a perimeter, only the rectangle with both is right", () => {
    const { onAnswer } = renderPlugin(makeItem("area-grid", { cols: 8, rows: 4, area: 6, perimeter: 14 }));
    expect(screen.getByRole("status")).toHaveTextContent("Chu vi: 0");
    const grid = screen.getByRole("group", { name: "Lưới ô vuông" });
    const tap = (r: number, c: number) => fireEvent.click(within(grid).getByRole("button", { name: `Hàng ${r}, cột ${c}` }));
    [[1, 1], [1, 2], [1, 3], [2, 1], [2, 2], [2, 3]].forEach(([r, c]) => tap(r!, c!));
    expect(screen.getByRole("status")).toHaveTextContent("Chu vi: 10");
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "area.perimeter" });
    [[2, 1], [2, 2], [2, 3]].forEach(([r, c]) => tap(r!, c!));
    [[1, 4], [1, 5], [1, 6]].forEach(([r, c]) => tap(r!, c!));
    expect(screen.getByRole("status")).toHaveTextContent("Chu vi: 14");
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("hint 3 lights a rectangle that works", () => {
    renderPlugin(makeItem("area-grid", { cols: 8, rows: 4, area: 6, perimeter: 14 }), 3);
    const lit = document.querySelectorAll('.ag-cell[data-hint="true"]');
    expect(lit).toHaveLength(6);
  });

  it("refuses an area or perimeter no rectangle on the grid can have", () => {
    expect(validateItem(makeItem("area-grid", six)).ok).toBe(true);
    expect(validateItem(makeItem("area-grid", { cols: 4, rows: 3, area: 7 })).ok).toBe(false);
    expect(validateItem(makeItem("area-grid", { cols: 6, rows: 4, area: 6, perimeter: 11 })).ok).toBe(false);
  });
});

describe("shadow-lab", () => {
  it("morning sun in the east: the long shadow falls to the west", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("shadow-lab", { sun: "morning", object: { asset: "tree", name: "cái cây" } }));
    expect(document.querySelector(".shadow-lab")).toHaveAttribute("data-sun", "morning");
    fireEvent.click(screen.getByRole("button", { name: "Bóng dài phía Đông" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "shadow.side" });
    fireEvent.click(screen.getByRole("button", { name: "Bóng ngắn ngay dưới gốc" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "shadow.length" });
    fireEvent.click(screen.getByRole("button", { name: "Bóng dài phía Tây" }));
    expect(document.querySelector(".shadow-lab")).toHaveAttribute("data-cast", "west");
    act(() => vi.advanceTimersByTime(SHADOW_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("asks for the sun when it shows the shadow", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("shadow-lab", { sun: "noon", object: { asset: "tree", name: "cái cây" }, ask: "sun" }));
    expect(document.querySelector(".shadow-lab")).toHaveAttribute("data-cast", "under");
    fireEvent.click(screen.getByRole("button", { name: "Mặt Trời trên đỉnh đầu" }));
    act(() => vi.advanceTimersByTime(SHADOW_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("lights the right spot at hint 3", () => {
    renderPlugin(makeItem("shadow-lab", { sun: "afternoon", object: { asset: "tree", name: "cái cây" } }), 3);
    expect(screen.getByRole("button", { name: "Bóng dài phía Đông" })).toHaveAttribute("data-hint", "true");
  });
});

describe("shadow-lab: the sun on the shadow's side", () => {
  it("names putting the sun on the same side as the shadow", () => {
    const { onAnswer } = renderPlugin(makeItem("shadow-lab", { sun: "morning", object: { asset: "tree", name: "cái cây" }, ask: "sun" }));
    fireEvent.click(screen.getByRole("button", { name: "Mặt Trời phía Tây" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "shadow.side" });
    fireEvent.click(screen.getByRole("button", { name: "Mặt Trời trên đỉnh đầu" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "shadow.length" });
  });
});

describe("compass-map", () => {
  const places = [
    { asset: "school", name: "trường học", at: [2, 1] },
    { asset: "store", name: "cửa hàng", at: [0, 1] },
    { asset: "hospital", name: "bệnh viện", at: [2, 3] },
  ];

  it("asks which side one place is of another; the opposite side is named", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("compass-map", { cols: 4, rows: 3, places, ask: { kind: "dir", from: 0, to: 2 } }));
    fireEvent.click(screen.getByRole("button", { name: "Phía Tây" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "map.opposite" });
    fireEvent.click(screen.getByRole("button", { name: "Phía Bắc" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "map.direction" });
    expect(screen.getByRole("button", { name: "Phía Bắc" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Phía Đông" }));
    act(() => vi.advanceTimersByTime(MAP_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("walks from a place and taps where it ends", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("compass-map", { cols: 4, rows: 3, places, ask: { kind: "walk", from: 0, steps: [{ dir: "n", n: 1 }, { dir: "e", n: 2 }] } }));
    expect(screen.getByText(/1 ô về phía Bắc/)).toBeInTheDocument();
    // Đi ngược mọi hướng: xuống Nam 1 (ra ngoài) — chọn một ô sai bất kỳ.
    fireEvent.click(screen.getByRole("button", { name: "Hàng 1, cột 1" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "map.walk" });
    fireEvent.click(screen.getByRole("button", { name: "Hàng 2, cột 4" }));
    act(() => vi.advanceTimersByTime(MAP_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("names walking east for west as the opposite", () => {
    const { onAnswer } = renderPlugin(makeItem("compass-map", { cols: 5, rows: 3, places: [{ asset: "school", name: "trường học", at: [1, 2] }, { asset: "store", name: "cửa hàng", at: [0, 0] }], ask: { kind: "walk", from: 0, steps: [{ dir: "e", n: 2 }] } }));
    fireEvent.click(screen.getByRole("button", { name: "Hàng 2, cột 1" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "map.opposite" });
  });

  it("lights the right side at hint 3, and the right cell when walking", () => {
    renderPlugin(makeItem("compass-map", { cols: 4, rows: 3, places, ask: { kind: "dir", from: 2, to: 1, eight: true } }), 3);
    expect(screen.getByRole("button", { name: "Phía Tây Bắc" })).toHaveAttribute("data-hint", "true");
    cleanup();
    renderPlugin(makeItem("compass-map", { cols: 4, rows: 3, places, ask: { kind: "walk", from: 1, steps: [{ dir: "s", n: 1 }] } }), 3);
    expect(screen.getByRole("button", { name: "Hàng 2, cột 2" })).toHaveAttribute("data-hint", "true");
  });

  it("names each place and where it is for screen readers", () => {
    renderPlugin(makeItem("compass-map", { cols: 4, rows: 3, places, ask: { kind: "dir", from: 0, to: 2 } }));
    expect(screen.getByRole("img", { name: "trường học — hàng 3, cột 2" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "bệnh viện — hàng 3, cột 4" })).toBeInTheDocument();
  });

  it("refuses a straight-only question about places not in a line, and walks off the map", () => {
    const schema = getPlugin("compass-map").payloadSchema;
    expect(schema.safeParse({ cols: 4, rows: 3, places, ask: { kind: "dir", from: 2, to: 1 } }).success).toBe(false);
    expect(schema.safeParse({ cols: 4, rows: 3, places, ask: { kind: "dir", from: 2, to: 1, eight: true } }).success).toBe(true);
    expect(schema.safeParse({ cols: 4, rows: 3, places, ask: { kind: "walk", from: 1, steps: [{ dir: "n", n: 1 }] } }).success).toBe(false);
  });
});

describe("calendar-read", () => {
  it("speaks English on the English island: month name, weekday names", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("calendar-read", { year: 2027, month: 1, ask: { kind: "weekday", day: 15 }, lang: "en-US" }));
    expect(screen.getByText("January 2027")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Friday" })).toHaveTextContent("Fri");
    fireEvent.click(screen.getByRole("button", { name: "Friday" }));
    act(() => vi.advanceTimersByTime(CAL_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  // Tháng 1/2027: ngày 1 là thứ Sáu.
  it("asks the weekday of a date; a neighbouring day is named", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("calendar-read", { year: 2027, month: 1, ask: { kind: "weekday", day: 15 } }));
    expect(screen.getByText("Tháng 1 năm 2027")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thứ Năm" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "calendar.off-by-one" });
    fireEvent.click(screen.getByRole("button", { name: "Thứ Hai" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "calendar.weekday" });
    fireEvent.click(screen.getByRole("button", { name: "Thứ Sáu" }));
    act(() => vi.advanceTimersByTime(CAL_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("counts days on: the wrong way and one off are named", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("calendar-read", { year: 2027, month: 1, ask: { kind: "shift", from: 12, by: 3 } }));
    fireEvent.click(screen.getByRole("button", { name: "Ngày 9" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "calendar.direction" });
    fireEvent.click(screen.getByRole("button", { name: "Ngày 16" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "calendar.off-by-one" });
    fireEvent.click(screen.getByRole("button", { name: "Ngày 20" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "calendar.shift" });
    fireEvent.click(screen.getByRole("button", { name: "Ngày 15" }));
    act(() => vi.advanceTimersByTime(CAL_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("finds the first Monday; another Monday is named", () => {
    const { onAnswer } = renderPlugin(makeItem("calendar-read", { year: 2027, month: 1, ask: { kind: "find", weekday: 0 } }));
    fireEvent.click(screen.getByRole("button", { name: "Ngày 11" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "calendar.nth" });
    fireEvent.click(screen.getByRole("button", { name: "Ngày 5" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "calendar.weekday" });
  });

  it("lights the answer at hint 3", () => {
    renderPlugin(makeItem("calendar-read", { year: 2027, month: 1, ask: { kind: "find", weekday: 6, last: true } }), 3);
    expect(screen.getByRole("button", { name: "Ngày 31" })).toHaveAttribute("data-hint", "true");
  });

  it("refuses days outside the month and steps that leave it", () => {
    const schema = getPlugin("calendar-read").payloadSchema;
    expect(schema.safeParse({ year: 2027, month: 2, ask: { kind: "weekday", day: 29 } }).success).toBe(false);
    expect(schema.safeParse({ year: 2027, month: 1, ask: { kind: "shift", from: 30, by: 3 } }).success).toBe(false);
    expect(schema.safeParse({ year: 2027, month: 1, ask: { kind: "shift", from: 30, by: -7 } }).success).toBe(true);
  });
});

describe("share-equal", () => {
  const payload = { thing: { asset: "candy", name: "cái kẹo" }, total: 6, groups: 3 };

  it("speaks English on the English island", () => {
    renderPlugin(makeItem("share-equal", { thing: { asset: "cookie", name: "cookies" }, total: 4, groups: 2, lang: "en-US" }));
    fireEvent.click(screen.getByRole("button", { name: "Friend 1's plate: 0 cookies" }));
    expect(screen.getByRole("img", { name: "3 cookies left in the bowl" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Take one back from friend 1" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
  });

  it("tapping a plate moves one thing from the bowl; Done checks equal shares", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("share-equal", payload));
    expect(screen.getByTestId("share-bowl")).toHaveAttribute("data-left", "6");
    const plate = (k: number) => screen.getByRole("button", { name: new RegExp(`^Đĩa của bạn ${k}`) });
    fireEvent.click(plate(1));
    fireEvent.click(plate(1));
    fireEvent.click(plate(2));
    expect(screen.getByTestId("share-bowl")).toHaveAttribute("data-left", "3");
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "share.unequal" });
    fireEvent.click(screen.getByRole("button", { name: "Bớt một cái kẹo của bạn 1" }));
    fireEvent.click(plate(3));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "share.leftover" });
    fireEvent.click(plate(1));
    fireEvent.click(plate(2));
    fireEvent.click(plate(3));
    expect(plate(1)).toBeDisabled(); // bát hết kẹo
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    act(() => vi.advanceTimersByTime(SHARE_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("with a remainder, what can't be shared stays in the bowl", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("share-equal", { ...payload, total: 7, remainder: true }));
    for (let k = 0; k < 2; k++) for (const n of [1, 2, 3]) fireEvent.click(screen.getByRole("button", { name: new RegExp(`^Đĩa của bạn ${n}`) }));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    act(() => vi.advanceTimersByTime(SHARE_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("shows how many each plate needs at hint 3", () => {
    renderPlugin(makeItem("share-equal", payload), 3);
    expect(screen.getAllByTestId("share-slot")).toHaveLength(6);
  });

  it("refuses a total that doesn't share equally unless a remainder is allowed", () => {
    const schema = getPlugin("share-equal").payloadSchema;
    expect(schema.safeParse({ ...payload, total: 7 }).success).toBe(false);
    expect(schema.safeParse({ ...payload, total: 7, remainder: true }).success).toBe(true);
    expect(schema.safeParse({ ...payload, total: 2 }).success).toBe(false);
  });
});

describe("size-order", () => {
  const thing = (n: string) => screen.getByRole("button", { name: n });

  it("speaks English on the English island", () => {
    renderPlugin(makeItem("size-order", { asset: "elephant", name: "elephant", sizes: [2, 3, 1], order: "big-first", lang: "en-US" }));
    expect(screen.getByText("Biggest → smallest")).toBeInTheDocument();
    expect(thing("elephant, size 3")).toBeInTheDocument();
  });

  it("taps from the smallest to the biggest; a wrong tap is named and progress stays", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("size-order", { asset: "teddy", name: "gấu bông", sizes: [3, 1, 2], order: "small-first" }));
    // Nút gọi theo cỡ: "gấu bông cỡ 1" là nhỏ nhất.
    fireEvent.click(thing("gấu bông cỡ 1"));
    expect(thing("gấu bông cỡ 1")).toHaveAttribute("data-rank", "1");
    fireEvent.click(thing("gấu bông cỡ 3"));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "size.order" });
    expect(thing("gấu bông cỡ 1")).toHaveAttribute("data-rank", "1");
    fireEvent.click(thing("gấu bông cỡ 2"));
    fireEvent.click(thing("gấu bông cỡ 3"));
    act(() => vi.advanceTimersByTime(SIZE_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("can go from the biggest, and draws towers of blocks", () => {
    const { onAnswer } = renderPlugin(makeItem("size-order", { asset: "teddy", name: "tháp", sizes: [2, 4, 3], order: "big-first", style: "tower" }));
    expect(document.querySelectorAll(".so-block")).toHaveLength(9);
    fireEvent.click(thing("tháp cỡ 2"));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "size.order" });
  });

  it("lights the next one at hint 3", () => {
    renderPlugin(makeItem("size-order", { asset: "ball", name: "quả bóng", sizes: [2, 3, 1], order: "big-first" }), 3);
    expect(thing("quả bóng cỡ 3")).toHaveAttribute("data-hint", "true");
  });

  it("needs different sizes", () => {
    const schema = getPlugin("size-order").payloadSchema;
    expect(schema.safeParse({ asset: "ball", name: "quả bóng", sizes: [2, 2, 1], order: "big-first" }).success).toBe(false);
  });
});

describe("spot-difference", () => {
  const left = ["apple", "cat", null, "ball", "fish", "star"];
  const right = ["apple", "dog", null, "ball", null, "star"];

  it("taps the differences in the right picture; a same spot is named", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("spot-difference", { cols: 3, rows: 2, left, right }));
    const pic = screen.getByRole("group", { name: "Tranh bên phải" });
    expect(screen.getByText("Còn 2 chỗ khác")).toBeInTheDocument();
    fireEvent.click(within(pic).getByRole("button", { name: "Ô 1" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "spot.miss" });
    fireEvent.click(within(pic).getByRole("button", { name: "Ô 2" }));
    expect(within(pic).getByRole("button", { name: "Ô 2" })).toHaveAttribute("data-found", "true");
    expect(screen.getByText("Còn 1 chỗ khác")).toBeInTheDocument();
    fireEvent.click(within(pic).getByRole("button", { name: "Ô 5" }));
    act(() => vi.advanceTimersByTime(SPOT_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("speaks English on the English island", () => {
    renderPlugin(makeItem("spot-difference", { cols: 3, rows: 2, left, right, lang: "en-US" }));
    expect(screen.getByText("2 differences to find")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("group", { name: "Right picture" })).getByRole("button", { name: "Box 2" }));
    expect(screen.getByText("1 difference to find")).toBeInTheDocument();
  });

  it("can compare letters instead of pictures", () => {
    renderPlugin(makeItem("spot-difference", { cols: 3, rows: 2, left: ["b", "d", "b", "p", null, "q"], right: ["b", "b", "b", "p", null, "q"], glyphs: true }));
    const pic = screen.getByRole("group", { name: "Tranh bên phải" });
    expect(within(pic).getByRole("button", { name: "Ô 2" })).toHaveTextContent("b");
    expect(document.querySelectorAll(".sd-glyph")).toHaveLength(10);
    expect(getPlugin("spot-difference").payloadSchema.safeParse({ cols: 2, rows: 2, left: ["con mèo", "b", "b", "b"], right: ["b", "b", "b", "b"], glyphs: true }).success).toBe(false);
  });

  it("lights one difference left at hint 3", () => {
    renderPlugin(makeItem("spot-difference", { cols: 3, rows: 2, left, right }), 3);
    expect(document.querySelectorAll('[data-hint="true"]')).toHaveLength(1);
  });

  it("needs one to five differences and pictures of the same size", () => {
    const schema = getPlugin("spot-difference").payloadSchema;
    expect(schema.safeParse({ cols: 3, rows: 2, left, right: left }).success).toBe(false);
    expect(schema.safeParse({ cols: 3, rows: 2, left, right: right.slice(1) }).success).toBe(false);
  });
});

describe("code-path", () => {
  const map = { cols: 4, rows: 3, start: [2, 0], goal: [0, 3], walls: [[1, 1], [2, 2]], maxSteps: 6 };
  const add = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  const program = () => within(screen.getByRole("list", { name: "Chương trình" })).queryAllByRole("listitem").map((li) => li.textContent);

  it("builds a program of arrows, runs it; bumping a stone is named and the program stays to fix", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("code-path", map));
    add("Thêm bước: sang phải");
    add("Thêm bước: sang phải");
    expect(program()).toEqual(["→", "→"]);
    add("Chạy");
    act(() => vi.advanceTimersByTime(CODE_STEP_MS * 2));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "code.wall" });
    expect(screen.getByRole("button", { name: "Xóa bước cuối" })).toBeDisabled();
    // Thỏ quay về chỗ cũ rồi mới sửa được; chương trình giữ nguyên.
    act(() => vi.advanceTimersByTime(CODE_STEP_MS * 2));
    expect(program()).toEqual(["→", "→"]);
    add("Xóa bước cuối");
    add("Xóa bước cuối");
    for (const d of ["lên", "lên", "sang phải", "sang phải", "sang phải"]) add(`Thêm bước: ${d}`);
    add("Chạy");
    act(() => vi.advanceTimersByTime(CODE_STEP_MS * 6 + CODE_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("names a program that stops short of the carrot", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("code-path", map));
    add("Thêm bước: lên");
    add("Chạy");
    act(() => vi.advanceTimersByTime(CODE_STEP_MS * 3));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "code.miss" });
  });

  it("allows only maxSteps arrows and lights the next one at hint 3", () => {
    renderPlugin(makeItem("code-path", { ...map, maxSteps: 5 }), 3);
    expect(screen.getByRole("button", { name: "Thêm bước: lên" })).toHaveAttribute("data-hint", "true");
    for (let i = 0; i < 5; i++) add("Thêm bước: sang trái");
    expect(screen.getByRole("button", { name: "Thêm bước: lên" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Xóa bước cuối" })).toHaveAttribute("data-hint", "true");
  });

  it("works from the keyboard: arrows add steps, Backspace takes one back, Enter runs", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("code-path", map));
    const game = document.querySelector(".code-path")!;
    for (const key of ["ArrowUp", "ArrowUp", "ArrowLeft", "Backspace", "ArrowRight", "ArrowRight", "ArrowRight"]) fireEvent.keyDown(game, { key });
    expect(program()).toEqual(["↑", "↑", "→", "→", "→"]);
    fireEvent.keyDown(game, { key: "Enter" });
    act(() => vi.advanceTimersByTime(CODE_STEP_MS * 6 + CODE_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("can walk a child to school around the trees", () => {
    renderPlugin(makeItem("code-path", { ...map, hero: "girl", goalAsset: "school", wallAsset: "tree" }));
    expect(screen.getAllByRole("img", { name: "cây xanh" })).toHaveLength(2);
    expect(document.querySelectorAll('.cp-cell[data-stone] [data-asset="tree"]')).toHaveLength(2);
    expect(document.querySelector('.cp-hero [data-asset="girl"]')).not.toBeNull();
    expect(screen.getByRole("img", { name: "trường học" })).toBeInTheDocument();
  });

  it("speaks English on the English island", () => {
    renderPlugin(makeItem("code-path", { ...map, lang: "en-US" }));
    fireEvent.click(screen.getByRole("button", { name: "Add a step: up" }));
    expect(screen.getByRole("list", { name: "Program" })).toBeInTheDocument();
    expect(screen.getByText("1/6 steps")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Run" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Take the last step back" })).toBeEnabled();
  });

  it("refuses a map whose carrot can't be reached in maxSteps", () => {
    const schema = getPlugin("code-path").payloadSchema;
    expect(schema.safeParse(map).success).toBe(true);
    expect(schema.safeParse({ ...map, maxSteps: 4 }).success).toBe(false);
    expect(schema.safeParse({ ...map, walls: [[1, 0], [2, 1]] }).success).toBe(false);
    expect(schema.safeParse({ ...map, walls: [[2, 0]] }).success).toBe(false);
  });
});

describe("word-search", () => {
  // C A T X / O B D Y / W Z O Q / P K G L — cat ngang ở hàng 1; cow, dog dọc.
  const payload = {
    grid: [["C", "A", "T", "X"], ["O", "B", "D", "Y"], ["W", "Z", "O", "Q"], ["P", "K", "G", "L"]],
    words: [
      { text: "cat", at: [0, 0], dir: "r" },
      { text: "cow", at: [0, 0], dir: "d" },
      { text: "dog", at: [1, 2], dir: "d" },
    ],
    lang: "en-US",
  };
  const cell = (r: number, c: number) => within(screen.getByRole("group", { name: "Letter grid" })).getByRole("button", { name: new RegExp(`row ${r}, column ${c}$`) });

  it("tap the first and last letter of a word; a wrong line is named; all found → correct", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("word-search", payload));
    fireEvent.click(cell(1, 1));
    fireEvent.click(cell(1, 3));
    expect(screen.getByText("CAT")).toHaveAttribute("data-found", "true");
    // Chạm từ cuối lên đầu cũng được.
    fireEvent.click(cell(3, 1));
    fireEvent.click(cell(1, 1));
    expect(screen.getByText("COW")).toHaveAttribute("data-found", "true");
    fireEvent.click(cell(2, 2));
    fireEvent.click(cell(2, 4));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "search.miss" });
    // Hai ô không thẳng hàng: chỉ đổi ô bắt đầu, không tính sai.
    fireEvent.click(cell(4, 1));
    fireEvent.click(cell(2, 3));
    fireEvent.click(cell(4, 3));
    act(() => vi.advanceTimersByTime(WS_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
    expect(onAnswer).toHaveBeenCalledTimes(2);
  });

  it("colours the letters the child picked when a word turns up twice", () => {
    // EM ở hàng 1 (chỗ ghi trong payload) và ở hàng 3.
    const grid = [["E", "M", "X", "B"], ["Q", "Z", "Y", "Ố"], ["E", "M", "K", "L"], ["P", "R", "S", "T"]];
    renderPlugin(makeItem("word-search", { grid, words: [{ text: "em", at: [0, 0], dir: "r" }, { text: "bố", at: [0, 3], dir: "d" }] }));
    const at = (r: number, c: number) => within(screen.getByRole("group", { name: "Bảng chữ" })).getByRole("button", { name: new RegExp(`hàng ${r}, cột ${c}$`) });
    fireEvent.click(at(3, 1));
    fireEvent.click(at(3, 2));
    expect(at(3, 1)).toHaveAttribute("data-band", "true");
    expect(at(1, 1)).not.toHaveAttribute("data-band");
  });

  it("lights the first letter of a word still hidden at hint 3", () => {
    renderPlugin(makeItem("word-search", payload), 3);
    expect(cell(1, 1)).toHaveAttribute("data-hint", "true");
  });

  it("refuses a word that is not where it says", () => {
    const schema = getPlugin("word-search").payloadSchema;
    expect(schema.safeParse(payload).success).toBe(true);
    expect(schema.safeParse({ ...payload, words: [...payload.words.slice(0, 2), { text: "dog", at: [0, 2], dir: "d" }] }).success).toBe(false);
  });
});

describe("ten-frame", () => {
  const cells = () => within(screen.getByRole("group", { name: "Khung mười" })).getAllByRole("button");

  it("starts with the given counters locked; tap empty cells to add, tap again to take back; Xong checks the total", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("ten-frame", { frames: 1, given: 6, target: 10 }));
    expect(cells()).toHaveLength(10);
    expect(cells().filter((c) => c.hasAttribute("disabled"))).toHaveLength(6);
    fireEvent.click(cells()[6]!);
    fireEvent.click(cells()[7]!);
    fireEvent.click(cells()[8]!);
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "frame.count" });
    fireEvent.click(cells()[8]!);
    expect(cells()[8]).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(cells()[8]!);
    fireEvent.click(cells()[9]!);
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    act(() => vi.advanceTimersByTime(FRAME_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("has two frames for numbers past ten, and lights the cells still needed at hint 3", () => {
    renderPlugin(makeItem("ten-frame", { frames: 2, given: 8, target: 13 }), 3);
    const second = within(screen.getByRole("group", { name: "Khung mười thứ hai" })).getAllByRole("button");
    expect(second).toHaveLength(10);
    expect(document.querySelectorAll('[data-hint="true"]')).toHaveLength(5);
  });

  it("take-away mode: tap given counters to cross them out; empty cells stay shut", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("ten-frame", { frames: 2, given: 13, target: 8, take: true }), 3);
    const all = [...within(screen.getByRole("group", { name: "Khung mười" })).getAllByRole("button"), ...within(screen.getByRole("group", { name: "Khung mười thứ hai" })).getAllByRole("button")];
    expect(all.filter((c) => c.hasAttribute("disabled"))).toHaveLength(7);
    // Gợi ý: sáng 5 chấm cuối cần bớt.
    expect(document.querySelectorAll('[data-hint="true"]')).toHaveLength(5);
    for (const i of [12, 11, 10, 9, 8]) fireEvent.click(all[i]!);
    expect(all[12]).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    act(() => vi.advanceTimersByTime(FRAME_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
    expect(getPlugin("ten-frame").payloadSchema.safeParse({ frames: 1, given: 4, target: 6, take: true }).success).toBe(false);
  });

  it("speaks English and refuses a target past the frames", () => {
    renderPlugin(makeItem("ten-frame", { frames: 1, given: 0, target: 4, lang: "en-US" }));
    expect(screen.getByRole("group", { name: "Ten frame" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
    const schema = getPlugin("ten-frame").payloadSchema;
    expect(schema.safeParse({ frames: 1, given: 3, target: 12 }).success).toBe(false);
    expect(schema.safeParse({ frames: 1, given: 5, target: 5 }).success).toBe(false);
  });
});

describe("grid-copy", () => {
  const yours = () => screen.getByRole("group", { name: "Hình của em" });
  const cell = (r: number, c: number) => within(yours()).getByRole("button", { name: `Hàng ${r}, cột ${c}` });

  it("copy the model cell by cell; a wrong picture is named; the right one is correct", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("grid-copy", { cols: 3, rows: 3, cells: [[0, 0], [1, 1], [2, 2]] }));
    expect(within(screen.getByRole("img", { name: /Mẫu/ })).getAllByTestId("gc-on")).toHaveLength(3);
    fireEvent.click(cell(1, 1));
    fireEvent.click(cell(2, 2));
    fireEvent.click(cell(3, 1));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "grid.copy" });
    fireEvent.click(cell(3, 1));
    expect(cell(3, 1)).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(cell(3, 3));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    act(() => vi.advanceTimersByTime(GC_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("mirror mode: one grid, the left half given, the child draws the reflection on the right", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("grid-copy", { cols: 4, rows: 2, cells: [[0, 0], [1, 1]], mirror: true }), 3);
    expect(cell(1, 1)).toBeDisabled();
    expect(cell(1, 1)).toHaveAttribute("data-model", "true");
    // Gợi ý bậc 3 sáng một ô còn thiếu bên phải.
    expect(document.querySelectorAll('[data-hint="true"]')).toHaveLength(1);
    fireEvent.click(cell(1, 4));
    fireEvent.click(cell(2, 3));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    act(() => vi.advanceTimersByTime(GC_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("refuses model cells outside the grid, or on the right half in mirror mode", () => {
    const schema = getPlugin("grid-copy").payloadSchema;
    expect(schema.safeParse({ cols: 3, rows: 3, cells: [[3, 0]] }).success).toBe(false);
    expect(schema.safeParse({ cols: 4, rows: 2, cells: [[0, 2]], mirror: true }).success).toBe(false);
    expect(schema.safeParse({ cols: 3, rows: 2, cells: [[0, 0]], mirror: true }).success).toBe(false);
  });
});

describe("punctuate", () => {
  const payload = { words: ["Mẹ", "ơi", "con", "đi", "học", "nhé", "Mẹ", "có", "nhớ", "con", "không"], marks: [null, ",", null, null, null, ".", null, null, null, null, "?"], palette: [".", ",", "?"] };
  const gap = (i: number) => screen.getByRole("button", { name: new RegExp(`^Chỗ sau “${payload.words[i]}”`) });
  const mark = (name: string) => screen.getByRole("button", { name });

  it("pick a mark, tap a gap to place it, tap again to clear; Xong checks every gap", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("punctuate", payload));
    expect(screen.getAllByRole("button", { name: /^Chỗ sau/ })).toHaveLength(11);
    fireEvent.click(mark("Dấu chấm"));
    fireEvent.click(gap(5));
    expect(gap(5)).toHaveTextContent(".");
    fireEvent.click(gap(10));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "punct.miss" });
    fireEvent.click(gap(10));
    expect(gap(10)).not.toHaveTextContent(".");
    fireEvent.click(mark("Dấu chấm hỏi"));
    fireEvent.click(gap(10));
    fireEvent.click(mark("Dấu phẩy"));
    fireEvent.click(gap(1));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    act(() => vi.advanceTimersByTime(PUNCT_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("lights a gap to fix at hint 3, speaks English, and refuses a mark missing from the palette", () => {
    renderPlugin(makeItem("punctuate", payload), 3);
    expect(gap(1)).toHaveAttribute("data-hint", "true");
    cleanup();
    renderPlugin(makeItem("punctuate", { words: ["I", "like", "cats"], marks: [null, null, "."], palette: [".", "?"], lang: "en-US" }));
    expect(screen.getByRole("button", { name: "Full stop" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^After “cats”/ })).toBeInTheDocument();
    const schema = getPlugin("punctuate").payloadSchema;
    expect(schema.safeParse({ ...payload, palette: [".", ","] }).success).toBe(false);
    expect(schema.safeParse({ ...payload, marks: payload.marks.slice(1) }).success).toBe(false);
  });
});

describe("absorb-lab", () => {
  const sponge = { object: { asset: "sponge", name: "Miếng bọt biển" }, absorbs: true };
  const spoon = { object: { asset: "spoon", name: "Chiếc thìa sắt" }, absorbs: false };

  it("drips water on the thing, then reports a right guess and shows the water soaking in", () => {
    vi.useFakeTimers();
    const { onAnswer, container } = renderPlugin(makeItem("absorb-lab", sponge));
    fireEvent.click(screen.getByRole("button", { name: /^Thấm nước/ }));
    expect(onAnswer).not.toHaveBeenCalled();
    expect(container.querySelector(".absorb")).toHaveAttribute("data-phase", "drip");
    act(() => vi.advanceTimersByTime(ABSORB_MS));
    expect(onAnswer).toHaveBeenCalledWith({ correct: true });
    expect(screen.getByRole("status")).toHaveTextContent("Miếng bọt biển thấm nước");
    expect(container.querySelector(".absorb")).toHaveAttribute("data-soaked", "true");
  });

  it("names the mistake when a thing that keeps water off is expected to soak it up, and lets the child try the other button", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("absorb-lab", spoon));
    fireEvent.click(screen.getByRole("button", { name: /^Thấm nước/ }));
    act(() => vi.advanceTimersByTime(ABSORB_MS));
    expect(onAnswer).toHaveBeenCalledWith({ correct: false, errorTag: "absorb.guess" });
    expect(screen.getByRole("status")).toHaveTextContent("Chiếc thìa sắt không thấm nước");
    expect(screen.getByRole("button", { name: /^Thấm nước/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /^Không thấm/ })).toBeEnabled();
  });

  it("lights the right button at hint 3", () => {
    renderPlugin(makeItem("absorb-lab", spoon), 3);
    expect(screen.getByRole("button", { name: /^Không thấm/ })).toHaveAttribute("data-hint", "true");
  });
});

describe("clap-syllables", () => {
  const ball = { parts: ["quả", "bóng", "bay"], asset: "balloon" };

  it("clap once for each tiếng, take one back, then Xong checks the count", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("clap-syllables", ball));
    expect(screen.getByText("quả bóng bay")).toBeInTheDocument();
    const clap = screen.getByRole("button", { name: "Vỗ tay" });
    fireEvent.click(clap);
    fireEvent.click(clap);
    expect(screen.getByRole("status")).toHaveTextContent("Đã vỗ 2 lần");
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "clap.count" });
    fireEvent.click(clap);
    fireEvent.click(clap);
    fireEvent.click(screen.getByRole("button", { name: "Bớt một tiếng vỗ" }));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    act(() => vi.advanceTimersByTime(CLAP_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("splits the word into tiếng at hint 3; English words are written whole and split into syllables", () => {
    renderPlugin(makeItem("clap-syllables", ball), 3);
    expect(document.querySelectorAll(".cs-part")).toHaveLength(3);
    cleanup();
    renderPlugin(makeItem("clap-syllables", { parts: ["el", "e", "phant"], lang: "en-US" }));
    expect(screen.getByText("elephant")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clap" })).toBeInTheDocument();
    expect(getPlugin("clap-syllables").payloadSchema.safeParse({ parts: [] }).success).toBe(false);
  });
});

describe("paint-it", () => {
  const payload = { objects: [{ asset: "ball", name: "quả bóng" }, { asset: "cat", name: "con mèo" }, { asset: "star", name: "ngôi sao" }], palette: ["red", "yellow", "blue"], targets: ["red", "yellow", null] };
  const obj = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}`) });

  it("pick a colour, tap a thing to paint it; Xong checks every thing — unpainted ones stay unpainted", () => {
    vi.useFakeTimers();
    const { onAnswer } = renderPlugin(makeItem("paint-it", payload));
    fireEvent.click(screen.getByRole("button", { name: "Màu đỏ" }));
    fireEvent.click(obj("quả bóng"));
    expect(obj("quả bóng")).toHaveAccessibleName("quả bóng: màu đỏ");
    fireEvent.click(obj("ngôi sao"));
    fireEvent.click(screen.getByRole("button", { name: "Màu vàng" }));
    fireEvent.click(obj("con mèo"));
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: false, errorTag: "paint.color" });
    // Chạm lại bằng đúng màu đó thì bỏ màu.
    fireEvent.click(screen.getByRole("button", { name: "Màu đỏ" }));
    fireEvent.click(obj("ngôi sao"));
    expect(obj("ngôi sao")).toHaveAccessibleName("ngôi sao");
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    act(() => vi.advanceTimersByTime(PAINT_MS));
    expect(onAnswer).toHaveBeenLastCalledWith({ correct: true });
  });

  it("paints a drawn shape itself — its name stays hidden, since knowing the shape is the task", () => {
    renderPlugin(makeItem("paint-it", { objects: [{ shape: "circle", name: "hình tròn" }, { shape: "triangle", name: "hình tam giác" }], palette: ["red", "blue"], targets: ["red", null] }));
    expect(screen.queryByText("hình tròn")).not.toBeInTheDocument();
    fireEvent.click(obj("hình tròn"));
    expect(document.querySelector('.pt-shape[data-shape="circle"] .pt-fill')).toHaveAttribute("fill", "#ef4444");
    const schema = getPlugin("paint-it").payloadSchema;
    expect(schema.safeParse({ objects: [{ name: "x" }, { shape: "circle", name: "y" }], palette: ["red", "blue"], targets: ["red", null] }).success).toBe(false);
    expect(schema.safeParse({ objects: [{ shape: "blob", name: "x" }, { shape: "circle", name: "y" }], palette: ["red", "blue"], targets: ["red", null] }).success).toBe(false);
  });

  it("speaks English colours, lights a thing to fix at hint 3, and refuses a target colour missing from the palette", () => {
    renderPlugin(makeItem("paint-it", { ...payload, objects: [{ asset: "ball", name: "ball" }, { asset: "cat", name: "cat" }, { asset: "star", name: "star" }], lang: "en-US" }), 3);
    expect(screen.getByRole("button", { name: "Red" })).toBeInTheDocument();
    expect(obj("ball")).toHaveAttribute("data-hint", "true");
    const schema = getPlugin("paint-it").payloadSchema;
    expect(schema.safeParse({ ...payload, targets: ["green", null, null] }).success).toBe(false);
    expect(schema.safeParse({ ...payload, targets: [null, null, null] }).success).toBe(false);
  });
});
