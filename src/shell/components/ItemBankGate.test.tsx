import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Item, SubjectModule } from "../../content/types";
import { ItemBankGate } from "./ItemBankGate";

const subjectWith = (loadItems: () => Promise<Item[]>) =>
  [{ id: "fake", island: {}, regions: [], skills: [], lessons: [], loadItems }] as unknown as SubjectModule[];

describe("ItemBankGate", () => {
  afterEach(() => vi.useRealTimers());

  it("waits on the island screen until the question bank has downloaded", async () => {
    let finish!: (items: Item[]) => void;
    const subjects = subjectWith(() => new Promise((res) => (finish = res)));
    render(<ItemBankGate subjects={subjects}><p>Câu hỏi</p></ItemBankGate>);
    expect(screen.queryByText("Câu hỏi")).toBeNull();
    expect(document.querySelector(".loading")).not.toBeNull();
    await act(async () => finish([]));
    expect(screen.getByText("Câu hỏi")).toBeInTheDocument();
  });

  it("quietly tries again when the download fails, with no error shown to the child", async () => {
    vi.useFakeTimers();
    const load = vi.fn<() => Promise<Item[]>>().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce([]);
    render(<ItemBankGate subjects={subjectWith(load)} fallback={<p>chờ</p>}><p>Câu hỏi</p></ItemBankGate>);
    await act(async () => {});
    expect(screen.getByText("chờ")).toBeInTheDocument();
    await act(async () => vi.advanceTimersByTime(2000));
    expect(load).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Câu hỏi")).toBeInTheDocument();
  });
});
