import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WeekChart } from "./WeekChart";

const week = ["2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17"].map((date, i) => ({
  date,
  seconds: i * 600,
}));

describe("WeekChart", () => {
  it("shows the weekly total and today's value by default", () => {
    render(<WeekChart week={week} limitMinutes={null} />);
    expect(screen.getByText("Tuần này: 210 phút")).toBeInTheDocument();
    expect(screen.getByText("T5: 60 phút", { selector: ".week-selected" })).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(7);
  });

  it("shows a day's minutes when its bar is tapped", () => {
    render(<WeekChart week={week} limitMinutes={30} />);
    fireEvent.click(screen.getByRole("button", { name: "T7: 10 phút" }));
    expect(screen.getByText("T7: 10 phút", { selector: ".week-selected" })).toBeInTheDocument();
    expect(screen.getByText("Giới hạn 30 phút")).toBeInTheDocument();
  });
});
