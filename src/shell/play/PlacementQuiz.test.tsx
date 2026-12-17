import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Item } from "../../content/types";
import { PlacementQuiz } from "./PlacementQuiz";

const items: Item[] = [1, 2, 3, 4, 5].map((n) => ({
  id: `q${n}`,
  skillId: "math.add",
  tier: "choi",
  difficulty: 3,
  minigame: "multiple-choice",
  prompt: `Câu ${n}`,
  hints: ["a", "b", "c"],
  payload: { choices: [{ id: "yes", text: "Đúng" }, { id: "no", text: "Sai" }], answerId: "yes" },
}));

describe("PlacementQuiz", () => {
  it("moves a child up a tier after answering well", () => {
    const onDone = vi.fn();
    render(<PlacementQuiz items={items} ageTier="choi" onDone={onDone} />);
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByRole("button", { name: "Đúng" }));
    expect(onDone).toHaveBeenCalledWith("tan");
  });

  it("moves to the next question after a wrong answer, without retries", () => {
    const onDone = vi.fn();
    render(<PlacementQuiz items={items} ageTier="choi" onDone={onDone} />);
    fireEvent.click(screen.getByRole("button", { name: "Sai" }));
    expect(screen.getByText("Câu 2")).toBeInTheDocument();
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole("button", { name: "Sai" }));
    expect(onDone).toHaveBeenCalledWith("mam");
  });

  it("can be skipped, keeping the age tier", () => {
    const onDone = vi.fn();
    render(<PlacementQuiz items={items} ageTier="choi" onDone={onDone} />);
    fireEvent.click(screen.getByRole("button", { name: /Bỏ qua/ }));
    expect(onDone).toHaveBeenCalledWith("choi");
  });
});
