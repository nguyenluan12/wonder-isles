import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Item } from "../../content/types";
import { MemoryRepo } from "../../platform/storage/memoryRepo";
import { GameProvider } from "../../state/GameProvider";
import { createGameStore } from "../../state/gameStore";
import { ReviewRound } from "./ReviewRound";

const item = (id: string, prompt: string): Item => ({
  id,
  skillId: "s",
  tier: "choi",
  difficulty: 1,
  minigame: "multiple-choice",
  payload: { visuals: [], choices: [{ id: "a", text: "1" }, { id: "b", text: "2" }, { id: "c", text: "3" }], answerId: "b" },
  prompt,
  hints: ["Gợi ý một", "Gợi ý hai", "Gợi ý ba"],
});

async function setup(onDone: () => void) {
  const store = createGameStore(new MemoryRepo(), { persistent: false });
  await store.getState().loadProfiles();
  await store.getState().createProfile({ name: "Na", age: 6, species: "rong-lua" });
  const before = store.getState().profile!.shells;
  render(
    <GameProvider store={store}>
      <ReviewRound items={[item("q1", "Câu một?"), item("q2", "Câu hai?")]} tier="choi" subjectId="toan" color="#38bdf8" onDone={onDone} />
    </GameProvider>,
  );
  return { store, before };
}

describe("ReviewRound", () => {
  it("replays missed questions with growing hints until right, then finishes without touching shells", async () => {
    const onDone = vi.fn();
    const { store, before } = await setup(onDone);
    expect(screen.getByText("Ôn lại câu vừa sai")).toBeInTheDocument();
    expect(screen.getByText("Câu một?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /1$/ }));
    expect(await screen.findByText("Gợi ý một")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /2$/ }));
    expect(await screen.findByText("Nhớ rồi! Giỏi quá!")).toBeInTheDocument();
    expect(await screen.findByText("Câu hai?", {}, { timeout: 3000 })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /2$/ }));
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(store.getState().profile!.shells).toBe(before);
  });

  it("can be skipped", async () => {
    const onDone = vi.fn();
    await setup(onDone);
    fireEvent.click(screen.getByRole("button", { name: "Bỏ qua" }));
    expect(onDone).toHaveBeenCalled();
  });
});
