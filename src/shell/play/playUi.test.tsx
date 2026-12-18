import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FeedbackSheet } from "./FeedbackSheet";
import { ProgressBar } from "./ProgressBar";
import { Guardian } from "./Guardian";

describe("ProgressBar", () => {
  it("fills to the share of questions done and glows on a combo", () => {
    const { rerender } = render(<ProgressBar value={2} total={6} combo={0} label="Câu 2/6" />);
    const bar = screen.getByRole("progressbar", { name: "Câu 2/6" });
    expect(bar).toHaveAttribute("aria-valuenow", "2");
    expect(bar).toHaveAttribute("aria-valuemax", "6");
    expect(bar).not.toHaveAttribute("data-combo");
    rerender(<ProgressBar value={4} total={6} combo={3} label="Câu 4/6" />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-combo", "true");
  });
});

describe("FeedbackSheet", () => {
  it("slides up a green sheet for a correct answer", () => {
    render(<FeedbackSheet kind="correct" title="Giỏi lắm!" />);
    expect(screen.getByRole("status")).toHaveTextContent("Giỏi lắm!");
    expect(screen.getByRole("status")).toHaveClass("sheet-correct");
  });

  it("shows a hint in an amber sheet", () => {
    render(<FeedbackSheet kind="hint" title="Thử lại nhé!" text="Đếm tất cả các quả táo nhé!" />);
    expect(screen.getByRole("status")).toHaveClass("sheet-hint");
    expect(screen.getByText("Đếm tất cả các quả táo nhé!")).toBeInTheDocument();
  });

  it("renders nothing when there is no feedback", () => {
    render(<FeedbackSheet kind={null} title="" />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});

describe("Guardian", () => {
  it("speaks a friendly line for each moment of the battle", async () => {
    const { rerender } = render(<Guardian regionId="rung-cong-tru" hp={6} maxHp={6} lastEvent={null} tick={0} />);
    expect(screen.getByText("Trả lời đúng để vượt qua ta nhé!")).toBeInTheDocument();
    rerender(<Guardian regionId="rung-cong-tru" hp={6} maxHp={6} lastEvent="boss-shield" tick={1} />);
    expect(await screen.findByText("Hì hì, ta đỡ được! Thử lại nào!")).toBeInTheDocument();
    rerender(<Guardian regionId="rung-cong-tru" hp={0} maxHp={6} lastEvent="boss-hit" tick={9} />);
    expect(await screen.findByText("Ta chịu thua! Mời bạn đi qua!")).toBeInTheDocument();
  });

  it("the companion casts its own attack; the guardian loses a heart only when it lands", async () => {
    const { rerender } = render(<Guardian regionId="rung-cong-tru" hp={6} maxHp={6} lastEvent={null} tick={0} attacker="rong-lua" />);
    rerender(<Guardian regionId="rung-cong-tru" hp={5} maxHp={6} lastEvent="boss-hit" tick={1} attacker="rong-lua" />);
    expect(document.querySelector('[data-attack="rong-lua"]')).not.toBeNull();
    expect(screen.getByText("Cầu lửa!")).toBeInTheDocument();
    // Chưa trúng: vẫn còn 6 tim
    expect(screen.getByLabelText("Máu Hộ Vệ: 6")).toBeInTheDocument();
    expect(await screen.findByLabelText("Máu Hộ Vệ: 5")).toBeInTheDocument();
  });

  it.each(["rong-lua", "cu-meo", "rua-bien", "tho-ngoc", "gau-truc", "cao-nho", "chim-canh-cut"] as const)("%s has an attack", (species) => {
    const { rerender } = render(<Guardian regionId="rung-cong-tru" hp={6} maxHp={6} lastEvent={null} tick={0} attacker={species} />);
    rerender(<Guardian regionId="rung-cong-tru" hp={6} maxHp={6} lastEvent="boss-shield" tick={1} attacker={species} />);
    expect(document.querySelector(`[data-attack="${species}"] svg`)).not.toBeNull();
  });
});
