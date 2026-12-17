import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isMusicOn, isMusicPlaying, setMusicOn, startMusicOnGesture } from "./music";
import { setMuted } from "./sfx";

function fakeAudio() {
  const started = vi.fn();
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  });
  class FakeCtx {
    currentTime = 0;
    state = "running";
    destination = {};
    createOscillator = () => ({ type: "", frequency: param(), connect: vi.fn(), start: started, stop: vi.fn() });
    createGain = () => ({ gain: param(), connect: vi.fn(), disconnect: vi.fn() });
    resume = vi.fn();
  }
  vi.stubGlobal("AudioContext", FakeCtx);
  return started;
}

describe("background music", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => {
    setMusicOn(false);
    setMuted(false);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("is off by default", () => {
    expect(isMusicOn()).toBe(false);
    expect(isMusicPlaying()).toBe(false);
  });

  it("does nothing without Web Audio", () => {
    expect(() => setMusicOn(true)).not.toThrow();
    expect(isMusicOn()).toBe(true);
    expect(isMusicPlaying()).toBe(false);
  });

  it("plays a generated loop when switched on and remembers the choice", () => {
    const started = fakeAudio();
    setMusicOn(true);
    expect(localStorage.getItem("qdtt-music")).toBe("1");
    expect(isMusicPlaying()).toBe(true);
    expect(started).toHaveBeenCalled();
    setMusicOn(false);
    expect(isMusicPlaying()).toBe(false);
    expect(localStorage.getItem("qdtt-music")).toBe("0");
  });

  it("goes quiet while sounds are muted and comes back after", () => {
    fakeAudio();
    setMusicOn(true);
    setMuted(true);
    expect(isMusicPlaying()).toBe(false);
    setMuted(false);
    expect(isMusicPlaying()).toBe(true);
  });

  it("waits for the first touch when it was left on", () => {
    fakeAudio();
    localStorage.setItem("qdtt-music", "1");
    const stop = startMusicOnGesture();
    expect(isMusicPlaying()).toBe(false);
    window.dispatchEvent(new Event("pointerdown"));
    expect(isMusicPlaying()).toBe(true);
    stop();
  });
});
