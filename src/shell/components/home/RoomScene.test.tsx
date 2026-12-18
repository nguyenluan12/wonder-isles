import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ROOMS } from "../../../core/home";
import { RoomScene } from "./RoomScene";

const garden = ROOMS.find((r) => r.id === "garden")!;
const bedroom = ROOMS.find((r) => r.id === "bedroom")!;

afterEach(() => vi.useRealTimers());

describe("RoomScene by night", () => {
  it("brings out stars and fireflies in the garden, and lamps glow", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 18, 21, 0));
    const spot = garden.spots[0]!.id;
    const { container } = render(<RoomScene room={garden} layout={{ [spot]: "den-long" }} />);
    expect(container.querySelector(".room-scene")).toHaveAttribute("data-night");
    expect(container.querySelectorAll(".amb-firefly").length).toBeGreaterThan(3);
    expect(container.querySelectorAll(".amb-star").length).toBeGreaterThan(3);
    expect(container.querySelector(".amb-fly")).toBeNull();
    expect(container.querySelector('[data-light="true"]')).not.toBeNull();
  });

  it("is daytime with butterflies and sunbeams during the day, and thumbnails never change", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 18, 11, 0));
    const day = render(<RoomScene room={garden} layout={{}} />);
    expect(day.container.querySelector(".room-scene")).not.toHaveAttribute("data-night");
    expect(day.container.querySelector(".amb-fly")).not.toBeNull();
    vi.setSystemTime(new Date(2026, 11, 18, 22, 0));
    const mini = render(<RoomScene room={bedroom} layout={{}} mini />);
    expect(mini.container.querySelector(".room-scene")).not.toHaveAttribute("data-night");
  });
});
