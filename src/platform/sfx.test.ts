import { afterEach, describe, expect, it, vi } from "vitest";
import { isMuted, playSfx, setMuted } from "./sfx";

describe("sfx", () => {
  afterEach(() => {
    setMuted(false);
    vi.unstubAllGlobals();
  });

  it("does nothing when Web Audio is unavailable", () => {
    expect(() => playSfx("correct")).not.toThrow();
  });

  it("plays notes through Web Audio and stays silent when muted", () => {
    const start = vi.fn();
    const osc = { type: "", frequency: { setValueAtTime: vi.fn() }, connect: vi.fn(), start, stop: vi.fn() };
    const gain = { gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn() };
    class FakeCtx {
      currentTime = 0;
      state = "running";
      destination = {};
      createOscillator = () => osc;
      createGain = () => gain;
      resume = vi.fn();
    }
    vi.stubGlobal("AudioContext", FakeCtx);
    playSfx("correct");
    expect(start).toHaveBeenCalled();
    start.mockClear();
    setMuted(true);
    expect(isMuted()).toBe(true);
    playSfx("correct");
    expect(start).not.toHaveBeenCalled();
  });
});
