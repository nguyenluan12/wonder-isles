import { COMPANION_SPECIES } from "../../core/companion";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { assetEmoji } from "../../assets/theme";
import { canSpeak } from "../../platform/audio";
import { Companion } from "./Companion";
import { irisTo, IrisLayer } from "./Iris";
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

  it("draws red and white cells as one paper strip of equal parts (fractions)", () => {
    const { container } = render(<VisualRow visuals={[{ asset: "red", count: 2 }, { asset: "white", count: 3 }]} />);
    const strip = screen.getByRole("img", { name: "Băng giấy 5 phần bằng nhau, tô đỏ 2 phần" });
    expect(strip.querySelectorAll('[data-cell="red"]')).toHaveLength(2);
    expect(strip.querySelectorAll('[data-cell="white"]')).toHaveLength(3);
    expect(container.querySelectorAll('[data-testid="visual-group"]')).toHaveLength(0);
  });
});

describe("Companion", () => {
  it("draws the species at its stage with the accessory and message", () => {
    const { container } = render(<Companion species="rong-lua" stage={3} accessoryAsset="acc-crown" message="Giỏi lắm!" />);
    expect(screen.getByRole("img", { name: "Rồng Lửa" })).toHaveAttribute("data-stage", "3");
    expect(container.querySelector('svg[data-species="rong-lua"][data-stage="3"]')).not.toBeNull();
    expect(container.querySelector('[data-accessory="acc-crown"]')).toHaveClass("acc-head");
    expect(screen.getByRole("status")).toHaveTextContent("Giỏi lắm!");
  });

  it("puts sunglasses on the eyes and sleeps when asked", () => {
    const { container } = render(<Companion species="cu-meo" stage={1} accessoryAsset="acc-sunglasses" sleeping />);
    expect(container.querySelector('[data-accessory="acc-sunglasses"]')).toHaveClass("acc-eyes");
    expect(container.querySelector("svg")).toHaveAttribute("data-mood", "sleep");
  });

  it("draws the accessory inside the character so it moves with the head", () => {
    const { container } = render(<Companion species="cu-meo" stage={2} accessoryAsset="acc-crown" />);
    const acc = container.querySelector('[data-accessory="acc-crown"]');
    expect(acc?.closest(".char-head")).not.toBeNull();
    expect(acc?.querySelector("svg")).not.toBeNull();
  });

  it("startles then giggles when poked", async () => {
    const { container } = render(<Companion species="rua-bien" stage={1} />);
    fireEvent.pointerDown(screen.getByRole("img", { name: "Rùa Biển" }));
    expect(container.querySelector("svg.char")).toHaveAttribute("data-mood", "wow");
    await waitFor(() => expect(container.querySelector("svg.char")).toHaveAttribute("data-mood", "cheer"));
  });

  it.each(["idle", "cheer", "dance", "sad", "think", "talk", "wow", "wave"] as const)("renders the %s mood for every species", (mood) => {
    for (const species of COMPANION_SPECIES) {
      for (const stage of [1, 2, 3] as const) {
        const { container, unmount } = render(<Companion species={species} stage={stage} mood={mood} />);
        expect(container.querySelector("svg")).toHaveAttribute("data-mood", mood);
        unmount();
      }
    }
  });
});

describe("iris transition", () => {
  it("changes screen at once when no iris layer is mounted", () => {
    let went = 0;
    irisTo(() => went++);
    expect(went).toBe(1);
  });

  it("closes the circle first, then changes screen, then opens", async () => {
    render(<IrisLayer />);
    let went = 0;
    act(() => irisTo(() => went++, { x: 10, y: 10 }));
    expect(document.querySelector(".iris-close")).not.toBeNull();
    expect(went).toBe(0);
    await waitFor(() => expect(went).toBe(1));
    expect(document.querySelector(".iris-open")).not.toBeNull();
    await waitFor(() => expect(document.querySelector(".iris")).toBeNull());
  });
});
