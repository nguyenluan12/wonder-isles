import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SUBJECTS } from "../../../content/registry";
import { SkillMastery } from "./SkillMastery";

const skill = (mastery: number) => ({ mastery, difficulty: 2 as const, streak: 0, wrongStreak: 0, attempts: 3 });

describe("SkillMastery", () => {
  it("opens the islands the child has practised and folds the rest into a one-line summary", () => {
    render(<SkillMastery subjects={SUBJECTS} tier="choi" skills={{ "math.add": skill(60) } as never} />);
    const math = screen.getByRole("group", { name: /Đảo Số Học/ });
    expect(math).toHaveAttribute("open");
    expect(within(math).getByText(/1\/\d+ kỹ năng đã luyện · trung bình 60%/)).toBeInTheDocument();
    expect(within(math).getByRole("meter", { name: "Phép cộng" })).toHaveAttribute("aria-valuenow", "60");
    // Kỹ năng chưa luyện: chỉ là tên, không có thanh trống.
    expect(within(math).queryByRole("meter", { name: "Phép trừ" })).toBeNull();
    expect(within(math).getByText("Phép trừ")).toBeInTheDocument();

    const life = screen.getByRole("group", { name: /Đảo Cuộc Sống/ });
    expect(life).not.toHaveAttribute("open");
    expect(within(life).getByText(/Chưa luyện \d+ kỹ năng/)).toBeInTheDocument();
  });

  it("opens every island before printing", () => {
    render(<SkillMastery subjects={SUBJECTS} tier="choi" skills={{}} />);
    expect(screen.getByRole("group", { name: /Đảo Cuộc Sống/ })).not.toHaveAttribute("open");
    window.dispatchEvent(new Event("beforeprint"));
    expect(screen.getByRole("group", { name: /Đảo Cuộc Sống/ })).toHaveAttribute("open");
  });

  it("leaves out islands with nothing for the child's age band", () => {
    const only = SUBJECTS.filter((s) => s.id === "math");
    render(<SkillMastery subjects={only} tier="mam" skills={{}} />);
    expect(screen.queryByText("Phép nhân")).toBeNull();
    expect(screen.getByText("So sánh số")).toBeInTheDocument();
  });
});
