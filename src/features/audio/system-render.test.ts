import { describe, expect, test } from "vitest";
import { createInitialWorkstationState } from "../arrangement/model";
import { workstationReducer } from "../arrangement/state";
import { createSavedArrangementEntry, restoreSavedArrangement } from "../arrangement/storage";
import { getLoopDuration } from "./engine";
import {
  compareStereoWindows,
  renderWorkstationScene,
  sliceStereoWindow,
} from "./system-render";

function buildSystemState() {
  let state = createInitialWorkstationState();

  state = workstationReducer(state, {
    type: "copy-loop-to-step",
    sourceStepIndex: 0,
    targetStepIndex: 4,
  });
  state = workstationReducer(state, {
    type: "copy-loop-to-step",
    sourceStepIndex: 0,
    targetStepIndex: 8,
  });
  state = workstationReducer(state, {
    type: "open-drum-loop-step",
    stepIndex: 6,
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "set-active-kit",
      kitId: "kit-electronic-neon",
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "toggle-step",
      drumId: "kick",
      stepIndex: 1,
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "toggle-step",
      drumId: "snare",
      stepIndex: 2,
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "set-lane-volume",
      drumId: "kick",
      volume: 114,
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "set-lane-delay",
      drumId: "kick",
      delay: 72,
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "set-lane-delay-feedback",
      drumId: "kick",
      delayFeedback: 68,
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "set-lane-delay-type",
      drumId: "kick",
      delayType: "dub",
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "set-lane-reverb",
      drumId: "snare",
      reverb: 70,
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "set-lane-reverb-room-size",
      drumId: "snare",
      reverbRoomSize: 82,
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "set-lane-reverb-type",
      drumId: "snare",
      reverbType: "hall",
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "set-lane-distortion",
      drumId: "hiHat",
      distortion: 48,
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "set-lane-drive-type",
      drumId: "hiHat",
      driveType: "crunch",
    },
  });
  state = workstationReducer(state, {
    type: "return-to-arrangement",
  });

  state = workstationReducer(state, {
    type: "open-drum-loop-step",
    stepIndex: 10,
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "set-active-kit",
      kitId: "kit-electronic-neon",
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "toggle-step",
      drumId: "kick",
      stepIndex: 3,
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "toggle-step",
      drumId: "snare",
      stepIndex: 7,
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "toggle-step",
      drumId: "hiHat",
      stepIndex: 5,
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "set-lane-pitch",
      drumId: "kick",
      pitch: -3,
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "set-lane-sample-cut",
      drumId: "hiHat",
      sampleCut: 64,
    },
  });
  state = workstationReducer(state, {
    type: "return-to-arrangement",
  });
  state = workstationReducer(state, {
    type: "copy-loop-to-step",
    sourceStepIndex: 6,
    targetStepIndex: 15,
  });

  state = workstationReducer(state, {
    type: "set-song-note",
    stepIndex: 2,
    value: "Chorus",
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "set-tempo",
      tempo: 132,
    },
  });
  state = workstationReducer(state, {
    type: "sequencer",
    action: {
      type: "set-master-volume",
      volume: 118,
    },
  });
  state = workstationReducer(state, {
    type: "set-master-balance",
    balance: 72,
  });
  state = workstationReducer(state, {
    type: "set-arrangement-lane-level",
    laneId: "drums",
    level: 122,
  });
  state = workstationReducer(state, {
    type: "set-arrangement-lane-balance",
    laneId: "drums",
    balance: 58,
  });
  state = workstationReducer(state, {
    type: "set-arrangement-lane-low",
    laneId: "drums",
    low: 4,
  });
  state = workstationReducer(state, {
    type: "set-arrangement-lane-mid",
    laneId: "drums",
    mid: -2,
  });
  state = workstationReducer(state, {
    type: "set-arrangement-lane-high",
    laneId: "drums",
    high: 5,
  });
  state = workstationReducer(state, {
    type: "set-arrangement-lane-compression",
    laneId: "drums",
    compression: 34,
  });

  return state;
}

function buildDryReferenceState() {
  const state = createInitialWorkstationState();
  return workstationReducer(state, {
    type: "copy-loop-to-step",
    sourceStepIndex: 0,
    targetStepIndex: 4,
  });
}

function peak(signal: Float32Array): number {
  let max = 0;
  for (const sample of signal) {
    max = Math.max(max, Math.abs(sample));
  }
  return max;
}

function energy(signal: Float32Array): number {
  let total = 0;
  for (const sample of signal) {
    total += Math.abs(sample);
  }
  return total;
}

function isFiniteSignal(signal: Float32Array): boolean {
  for (const sample of signal) {
    if (!Number.isFinite(sample)) {
      return false;
    }
  }
  return true;
}

describe("system audio render", () => {
  test("renders a full drum scene with audible output and a measurable tail", () => {
    const state = buildSystemState();
    const result = renderWorkstationScene(state);
    const tailWindow = sliceStereoWindow(
      result.left,
      result.right,
      getLoopDuration(state.tempo, state.meter) * 16,
      0.5,
    );

    expect(result.metrics.nonSilentSamples).toBeGreaterThan(10_000);
    expect(result.metrics.peak).toBeGreaterThan(0.01);
    expect(energy(tailWindow.left) + energy(tailWindow.right)).toBeGreaterThan(0.1);
    expect(result.metrics.totalSamples).toBe(result.left.length);
    expect(peak(result.mono)).toBeGreaterThan(0.01);
  });

  test("keeps repeated loop references materially consistent across arrangement bars", () => {
    const state = buildDryReferenceState();
    const result = renderWorkstationScene(state);
    const barDuration = getLoopDuration(state.tempo, state.meter);
    const firstBar = sliceStereoWindow(result.left, result.right, 0, barDuration);
    const fifthBar = sliceStereoWindow(result.left, result.right, barDuration * 4, barDuration);

    const firstBarEnergy = energy(firstBar.left) + energy(firstBar.right);
    const fifthBarEnergy = energy(fifthBar.left) + energy(fifthBar.right);

    expect(compareStereoWindows(firstBar, fifthBar)).toBeLessThan(0.05);
    expect(Math.abs(firstBarEnergy - fifthBarEnergy) / Math.max(firstBarEnergy, 0.0001)).toBeLessThan(0.08);
    expect(peak(firstBar.left)).toBeCloseTo(peak(fifthBar.left), 1);
  });

  test("respects master balance and lane mixer shaping while staying audible", () => {
    const centered = buildSystemState();
    centered.masterBalance = 0;
    centered.arrangement.laneMixers.drums.balance = 0;

    const panned = buildSystemState();
    panned.masterBalance = 100;
    panned.arrangement.laneMixers.drums.balance = 100;
    const centeredRender = renderWorkstationScene(centered);
    const pannedRender = renderWorkstationScene(panned);
    const centeredDrift = energy(centeredRender.right) - energy(centeredRender.left);
    const pannedDrift = energy(pannedRender.right) - energy(pannedRender.left);

    expect(Math.abs(centeredDrift)).toBeLessThan(10);
    expect(pannedDrift).toBeGreaterThan(250);
    expect(pannedRender.metrics.nonSilentSamples).toBeGreaterThan(0);
  }, 15_000);

  test("stress render stays finite, bounded, and sonically different from the dry baseline", () => {
    const stressState = buildSystemState();
    const dryState = buildDryReferenceState();
    const dry = renderWorkstationScene(dryState);
    const stress = renderWorkstationScene(stressState);
    const dryTail = sliceStereoWindow(
      dry.left,
      dry.right,
      getLoopDuration(dryState.tempo, dryState.meter) * 16,
      0.5,
    );
    const stressTail = sliceStereoWindow(
      stress.left,
      stress.right,
      getLoopDuration(stressState.tempo, stressState.meter) * 16,
      0.5,
    );

    expect(isFiniteSignal(stress.left)).toBe(true);
    expect(isFiniteSignal(stress.right)).toBe(true);
    expect(stress.metrics.peak).toBeLessThan(2);
    expect(stress.metrics.clippedSamples).toBeLessThan(stress.metrics.totalSamples * 0.2);
    expect(energy(stressTail.left) + energy(stressTail.right)).toBeGreaterThan(
      energy(dryTail.left) + energy(dryTail.right) + 0.01,
    );
    expect(stress.metrics.spectrumBands).not.toEqual(dry.metrics.spectrumBands);
  }, 15_000);

  test("persistence round-trip preserves full-scene render metrics", () => {
    const original = buildSystemState();
    const saved = createSavedArrangementEntry(original, "System Render", 1, {
      id: "save-system",
      savedAt: "2026-03-20T14:00:00.000Z",
    });
    const restored = restoreSavedArrangement(saved);

    expect(restored).not.toBeNull();
    const originalRender = renderWorkstationScene(original);
    const restoredRender = renderWorkstationScene(restored!.snapshot);

    expect(compareStereoWindows(originalRender, restoredRender)).toBeLessThan(0.000001);
    expect(restoredRender.metrics.peak).toBeCloseTo(originalRender.metrics.peak, 6);
    expect(restoredRender.metrics.tailEnergy).toBeCloseTo(originalRender.metrics.tailEnergy, 6);
  }, 15_000);
});
