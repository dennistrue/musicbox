import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createInitialWorkstationState } from "./model";

vi.mock("../audio/engine", () => ({
  MASTER_OUTPUT_GAIN: 0.8,
  getLoopDuration: vi.fn((tempo: number) => (60 / tempo) * 4),
  mapLaneEqGainDb: vi.fn((value: number) => value),
  mapLaneVolumeGain: vi.fn((value: number) => value / 100),
  mapMasterVolumeGain: vi.fn((value: number) => value / 100),
  renderPatternBufferOffline: vi.fn().mockResolvedValue({
    duration: 2,
  }),
}));

import { renderPatternBufferOffline } from "../audio/engine";
import { useArrangementTransport } from "./useArrangementTransport";

class FakeAudioContext {
  destination = {};

  get currentTime() {
    return Date.now() / 1000;
  }

  createGain() {
    return {
      gain: { value: 1 },
      connect: vi.fn(),
    };
  }

  createAnalyser() {
    return {
      fftSize: 1024,
      smoothingTimeConstant: 0.8,
      connect: vi.fn(),
      getFloatTimeDomainData: vi.fn((buffer: Float32Array) => {
        buffer.fill(0);
      }),
      getByteFrequencyData: vi.fn((buffer: Uint8Array) => {
        buffer.fill(0);
      }),
    };
  }

  createStereoPanner() {
    return {
      pan: { value: 0 },
      connect: vi.fn(),
    };
  }

  createBiquadFilter() {
    return {
      type: "peaking",
      frequency: { value: 0 },
      gain: { value: 0 },
      Q: { value: 0 },
      connect: vi.fn(),
    };
  }

  createDynamicsCompressor() {
    return {
      threshold: { value: 0 },
      knee: { value: 0 },
      ratio: { value: 0 },
      attack: { value: 0 },
      release: { value: 0 },
      connect: vi.fn(),
    };
  }

  createBufferSource() {
    return {
      buffer: null,
      connect: vi.fn(),
      start: vi.fn(),
    };
  }

  resume() {
    return Promise.resolve();
  }
}

describe("arrangement transport", () => {
  const originalAudioContext = globalThis.AudioContext;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    globalThis.AudioContext = FakeAudioContext as unknown as typeof AudioContext;
  });

  afterEach(() => {
    vi.useRealTimers();
    globalThis.AudioContext = originalAudioContext;
    vi.restoreAllMocks();
  });

  test("pre-renders referenced loops and reports ready counts", async () => {
    const state = createInitialWorkstationState();

    const { result } = renderHook(() =>
      useArrangementTransport({
        tempo: state.tempo,
        masterVolume: state.masterVolume,
        masterBalance: state.masterBalance,
        meter: state.meter,
        drumSteps: state.arrangement.drumSteps,
        loops: state.arrangement.loops,
        laneMixers: state.arrangement.laneMixers,
        isPlaying: false,
      }),
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(vi.mocked(renderPatternBufferOffline)).toHaveBeenCalledTimes(1);
    expect(result.current.totalLoops).toBe(1);
    expect(result.current.readyLoops).toBe(1);
  });

  test("advances, wraps, and resets arrangement steps while playing", async () => {
    const state = createInitialWorkstationState();
    const tempo = 240;

    const { result, rerender } = renderHook(
      ({ isPlaying }: { isPlaying: boolean }) =>
      useArrangementTransport({
        tempo,
        masterVolume: state.masterVolume,
        masterBalance: state.masterBalance,
        meter: state.meter,
        drumSteps: state.arrangement.drumSteps,
        loops: state.arrangement.loops,
        laneMixers: state.arrangement.laneMixers,
        isPlaying,
      }),
      {
        initialProps: {
          isPlaying: true,
        },
      },
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.currentStep).toBe(0);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_100);
    });

    expect(result.current.currentStep).toBe(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_100);
    });

    expect(result.current.currentStep).toBe(0);

    rerender({
      isPlaying: false,
    });

    expect(result.current.currentStep).toBeNull();
  });
});
