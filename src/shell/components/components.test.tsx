import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { assetEmoji } from "../../assets/theme";
import { canSpeak } from "../../platform/audio";
import { Companion } from "./Companion";
import { SpeakButton } from "./SpeakButton";
import { VisualRow } from "./VisualRow";

describe("theme", () => {
  it("falls back to a placeholder for unknown assets", () => {
    expect(assetEmoji("apple")).toBe("🍎");
    expect(assetEmoji("does-not-exist")).toBe("❓");
  });
});

describe("audio", () => {
  it("reports no speech when the Web Speech API is missing", () => {
    expect(canSpeak("vi-VN")).toBe(false);
  });

  it("hides the speak button when speech is unavailable", () => {
    const { container } = render(<SpeakButton text="Xin chào" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("VisualRow", () => {
  it("repeats each asset count times in its own group", () => {
    render(<VisualRow visuals={[{ asset: "apple", count: 3 }, { asset: "apple", count: 2 }]} />);
    const groups = screen.getAllByTestId("visual-group");
    expect(groups).toHaveLength(2);
    expect(groups[0].querySelectorAll('[role="img"]')).toHaveLength(3);
    expect(groups[1].querySelectorAll('[role="img"]')).toHaveLength(2);
  });
});

describe("Companion", () => {
  it("shows the stage form, accessory and message", () => {
    render(<Companion species="rong-lua" stage={3} accessoryAsset="acc-crown" message="Giỏi lắm!" />);
    expect(screen.getByRole("img", { name: "Rồng Lửa" })).toHaveTextContent("🐉");
    expect(screen.getByText("👑")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Giỏi lắm!");
  });
});
