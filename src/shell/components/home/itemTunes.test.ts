import { describe, expect, it, vi } from "vitest";
import { homeItem } from "../../../core/home";
import { ITEM_TUNES, playItemTune } from "./itemTunes";

describe("item tunes", () => {
  it("belong to real home items", () => {
    for (const id of Object.keys(ITEM_TUNES)) expect(homeItem(id), id).toBeDefined();
  });

  it("plays the notes one after another and can be cut short", () => {
    vi.useFakeTimers();
    try {
      const play = vi.fn();
      const stop = playItemTune("dan-piano", play);
      expect(play).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(10_000);
      expect(play).toHaveBeenCalledTimes(ITEM_TUNES["dan-piano"]!.notes.length);
      play.mockClear();
      const stop2 = playItemTune("dan-piano", play);
      stop2();
      vi.advanceTimersByTime(10_000);
      expect(play).toHaveBeenCalledTimes(1);
      stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it("stays quiet for items without a tune", () => {
    const play = vi.fn();
    playItemTune("sofa", play)();
    expect(play).not.toHaveBeenCalled();
  });
});
