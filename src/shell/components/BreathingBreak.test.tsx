import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BREATH_CYCLES, BREATH_PHASE_MS, BreathingBreak, CalmOffer } from "./BreathingBreak";

/** Tua từng nhịp: timer nhịp sau chỉ được đặt khi React đã vẽ lại nhịp trước. */
const breathe = (phases: number) => {
  for (let i = 0; i < phases; i++) act(() => vi.advanceTimersByTime(BREATH_PHASE_MS));
};

describe("BreathingBreak", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("breathes in and out with the companion a few times, then asks how the child feels", () => {
    const onClose = vi.fn();
    render(<BreathingBreak species="cao-nho" stage={1} accessoryAsset={null} petName="Cáo Nhỏ" onClose={onClose} />);
    const dialog = screen.getByRole("dialog", { name: "Thở cùng Cáo Nhỏ" });
    expect(dialog).toHaveTextContent("Hít vào");
    expect(dialog.querySelector("[data-phase]")!.getAttribute("data-phase")).toBe("in");
    breathe(1);
    expect(dialog).toHaveTextContent("Thở ra");
    expect(dialog.querySelector("[data-phase]")!.getAttribute("data-phase")).toBe("out");
    breathe(BREATH_CYCLES * 2 - 1);
    expect(dialog).toHaveTextContent("Em thấy dễ chịu hơn chưa?");
    fireEvent.click(screen.getByRole("button", { name: "Dễ chịu rồi!" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("can be stopped at any time", () => {
    const onClose = vi.fn();
    render(<BreathingBreak species="cao-nho" stage={1} accessoryAsset={null} petName="Cáo Nhỏ" onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Dừng" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("offers another round when the child still feels upset", () => {
    render(<BreathingBreak species="cao-nho" stage={1} accessoryAsset={null} petName="Cáo Nhỏ" onClose={() => {}} />);
    breathe(BREATH_CYCLES * 2);
    fireEvent.click(screen.getByRole("button", { name: "Thở thêm lần nữa" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Hít vào");
  });
});

describe("CalmOffer", () => {
  it("asks kindly and lets the child choose to breathe or carry on", () => {
    const onBreathe = vi.fn();
    const onSkip = vi.fn();
    render(<CalmOffer species="cao-nho" stage={1} accessoryAsset={null} petName="Cáo Nhỏ" onBreathe={onBreathe} onSkip={onSkip} />);
    const dialog = screen.getByRole("dialog", { name: /hơi khó/ });
    expect(dialog).toHaveTextContent("Cáo Nhỏ");
    fireEvent.click(screen.getByRole("button", { name: "Chơi tiếp" }));
    expect(onSkip).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Thở cùng Cáo Nhỏ" }));
    expect(onBreathe).toHaveBeenCalled();
  });
});
