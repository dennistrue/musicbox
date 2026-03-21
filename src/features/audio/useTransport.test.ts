import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  FACTORY_KITS,
  createLaneFxState,
  createLaneMixState,
  createLaneSteps,
} from "../sequencer/model";

vi.mock("./engine", () => ({
  MASTER_OUTPUT_GAIN: 0.8,
  applyLaneFxRouting: vi.fn(),
  ensureKitBuffers: vi.fn().mockResolvedValue({
    readySamples: 3,
    totalSamples: 3,
  }),
  getLiveHitGainForDrum: vi.fn().mockReturnValue(1),
  mapMasterVolumeGain: vi.fn((value: number) => value / 100),
  mapLanePlaybackSliceDurationSeconds: vi.fn((duration: number, cut: number, rate: number) =>
    (duration * cut) / 100 / rate,
  ),
  getSecondsPerStep: vi.fn((tempo: number) => 60 / tempo / 4),
  normalizeLaneFxState: vi.fn((laneFx) => laneFx ?? createLaneFxState()),
  schedulePlaybackEventThroughLane: vi.fn(),
  createLaneFxRouting: vi.fn(() => ({
    lanes: {
      kick: { hitGain: {} },
      snare: { hitGain: {} },
      hiHat: { hitGain: {} },
    },
  })),
}));

import { isLaneAudible, useTransport } from "./useTransport";
import { applyLaneFxRouting } from "./engine";

class FakeAudioContext {
  currentTime = 0;
  destination = {};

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
      getByteFrequencyData: vi.fn((buffer: Uint8Array) => {
        buffer.fill(0);
      }),
      getFloatTimeDomainData: vi.fn((buffer: Float32Array) => {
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

  resume() {
    return Promise.resolve();
  }
}

describe("transport audibility", () => {
  const originalAudioContext = globalThis.AudioContext;

  beforeEach(() => {
    vi.useFakeTimers();
    globalThis.AudioContext = FakeAudioContext as unknown as typeof AudioContext;
  });

  afterEach(() => {
    vi.useRealTimers();
    globalThis.AudioContext = originalAudioContext;
    vi.restoreAllMocks();
  });

  test("mutes a lane when no solo is active", () => {
    const laneMix = createLaneMixState({
      snare: {
        muted: true,
      },
    });

    expect(isLaneAudible("kick", laneMix)).toBe(true);
    expect(isLaneAudible("snare", laneMix)).toBe(false);
  });

  test("solo lanes override mute-only playback for non-solo lanes", () => {
    const laneMix = createLaneMixState({
      kick: {
        soloed: true,
      },
      snare: {
        muted: true,
      },
    });

    expect(isLaneAudible("kick", laneMix)).toBe(true);
    expect(isLaneAudible("snare", laneMix)).toBe(false);
    expect(isLaneAudible("hiHat", laneMix)).toBe(false);
  });

  test("keeps the running scheduler alive when lane state changes", async () => {
    const setIntervalSpy = vi.spyOn(window, "setInterval");
    const clearIntervalSpy = vi.spyOn(window, "clearInterval");

    const { rerender } = renderHook(
      ({
        laneSteps,
        laneFx,
        laneMix,
      }: {
        laneSteps: ReturnType<typeof createLaneSteps>;
        laneFx: ReturnType<typeof createLaneFxState>;
        laneMix: ReturnType<typeof createLaneMixState>;
      }) =>
        useTransport({
          tempo: 120,
          masterVolume: 100,
          masterBalance: 0,
          meter: "4/4",
          kit: FACTORY_KITS[0],
          laneSteps,
          laneFx,
          laneMix,
          isPlaying: true,
        }),
      {
        initialProps: {
          laneSteps: createLaneSteps(),
          laneFx: createLaneFxState(),
          laneMix: createLaneMixState(),
        },
      },
    );

    await act(async () => {
      await Promise.resolve();
    });

    const initialIntervalCount = setIntervalSpy.mock.calls.length;
    expect(initialIntervalCount).toBe(2);
    expect(clearIntervalSpy).not.toHaveBeenCalled();

    rerender({
      laneSteps: createLaneSteps({
        kick: [true, false, false, false],
      }),
      laneFx: createLaneFxState({
        kick: {
          delay: 22,
        },
      }),
      laneMix: createLaneMixState({
        kick: {
          soloed: true,
        },
      }),
    });

    await act(async () => {
      await Promise.resolve();
    });

    expect(setIntervalSpy).toHaveBeenCalledTimes(initialIntervalCount);
    expect(clearIntervalSpy).not.toHaveBeenCalled();
    expect(vi.mocked(applyLaneFxRouting).mock.calls.at(-1)?.[4]).toEqual(["kick"]);
  });
});
