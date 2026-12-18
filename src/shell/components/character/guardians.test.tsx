import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { THEME } from "../../../assets/theme";
import { GuardianArt, GUARDIANS, type GuardianMood } from "./guardians";

describe("hand-drawn guardians", () => {
  it("draws every guardian in the theme", () => {
    const keys = Object.keys(THEME).filter((k) => k.startsWith("guardian-")).map((k) => k.slice("guardian-".length));
    for (const id of keys) expect(GUARDIANS[id], id).toBeDefined();
  });

  it.each(["idle", "proud", "hurt", "dizzy", "happy"] as GuardianMood[])("shows the %s face for every guardian", (mood) => {
    for (const id of Object.keys(GUARDIANS)) {
      const { container, unmount } = render(<GuardianArt regionId={id} mood={mood} />);
      expect(container.querySelector("svg.guardian-art")).toHaveAttribute("data-mood", mood);
      unmount();
    }
  });

  it("winces when hit and has spiral eyes when dizzy", () => {
    const { container, rerender } = render(<GuardianArt regionId="rung-cong-tru" mood="hurt" />);
    expect(container.querySelector(".g-eyes-hurt")).not.toBeNull();
    rerender(<GuardianArt regionId="rung-cong-tru" mood="dizzy" />);
    expect(container.querySelector(".g-eyes-dizzy")).not.toBeNull();
  });
});
