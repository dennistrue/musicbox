import { describe, expect, test } from "vitest";
import { createInitialState, restoreState } from "./model";
import { reducer, type SequencerAction } from "./state";

describe("sequencer reducer", () => {
  test("toggles a step on and off", () => {
    const initial = createInitialState();

    const one = reducer(initial, {
      type: "toggle-step",
      drumId: "kick",
      stepIndex: 1,
    });
    const two = reducer(one, {
      type: "toggle-step",
      drumId: "kick",
      stepIndex: 1,
    });

    expect(one.laneSteps.kick[1]).toBe(true);
    expect(two.laneSteps.kick[1]).toBe(false);
  });

  test("sets a step idempotently for drag painting", () => {
    const initial = createInitialState();

    const one = reducer(initial, {
      type: "set-step",
      drumId: "snare",
      stepIndex: 2,
      active: true,
    });
    const two = reducer(one, {
      type: "set-step",
      drumId: "snare",
      stepIndex: 2,
      active: true,
    });
    const three = reducer(two, {
      type: "set-step",
      drumId: "snare",
      stepIndex: 2,
      active: false,
    });

    expect(one.laneSteps.snare[2]).toBe(true);
    expect(two).toBe(one);
    expect(three.laneSteps.snare[2]).toBe(false);
  });

  test("updates and resets per-lane fx values", () => {
    const initial = createInitialState();
    const typed = ([
      { type: "set-lane-volume", drumId: "kick", volume: 160 },
      { type: "set-lane-pitch", drumId: "kick", pitch: 9 },
      { type: "set-lane-low", drumId: "kick", low: 4 },
      { type: "set-lane-mid", drumId: "kick", mid: -3 },
      { type: "set-lane-high", drumId: "kick", high: 6 },
      { type: "set-lane-delay", drumId: "kick", delay: 42 },
      { type: "set-lane-reverb", drumId: "kick", reverb: 28 },
      { type: "set-lane-distortion", drumId: "kick", distortion: 73 },
      { type: "set-lane-drive-type", drumId: "kick", driveType: "fuzz" },
    ] as SequencerAction[]).reduce(reducer, initial);
    const updated = reducer(
      reducer(
        reducer(typed, {
          type: "set-lane-delay-time",
          drumId: "kick",
          delayTime: "3/16",
        }),
        {
          type: "set-lane-delay-type",
          drumId: "kick",
          delayType: "dub",
        },
      ),
      {
        type: "set-lane-reverb-type",
        drumId: "kick",
        reverbType: "hall",
      },
    );
    const overwritten = reducer(updated, {
      type: "set-lane-distortion-type",
      drumId: "kick",
      distortionType: "crunch",
    });
    const reset = reducer(overwritten, {
      type: "reset-lane-fx",
      drumId: "kick",
    });

    expect(initial.laneFx.kick).toEqual({
      volume: 100,
      pitch: 0,
      low: 0,
      mid: 0,
      high: 0,
      sampleCut: 100,
      delay: 0,
      delayFeedback: 35,
      delayTime: "1/8",
      delayType: "tight",
      reverb: 0,
      reverbRoomSize: 45,
      reverbType: "room",
      distortion: 0,
      driveType: "warm",
      distortionType: "warm",
    });
    expect(typed.laneFx.kick).toEqual({
      volume: 150,
      pitch: 9,
      low: 4,
      mid: -3,
      high: 6,
      sampleCut: 100,
      delay: 42,
      delayFeedback: 35,
      delayTime: "1/8",
      delayType: "tight",
      reverb: 28,
      reverbRoomSize: 45,
      distortion: 73,
      reverbType: "room",
      driveType: "fuzz",
      distortionType: "fuzz",
    });
    expect(updated.laneFx.kick).toEqual({
      volume: 150,
      pitch: 9,
      low: 4,
      mid: -3,
      high: 6,
      sampleCut: 100,
      delay: 42,
      delayFeedback: 35,
      delayTime: "3/16",
      delayType: "dub",
      reverb: 28,
      reverbRoomSize: 45,
      distortion: 73,
      reverbType: "hall",
      driveType: "fuzz",
      distortionType: "fuzz",
    });
    expect(overwritten.laneFx.kick).toEqual({
      volume: 150,
      pitch: 9,
      low: 4,
      mid: -3,
      high: 6,
      sampleCut: 100,
      delay: 42,
      delayFeedback: 35,
      delayTime: "3/16",
      delayType: "dub",
      reverb: 28,
      reverbRoomSize: 45,
      distortion: 73,
      reverbType: "hall",
      driveType: "crunch",
      distortionType: "crunch",
    });
    expect(reset.laneFx.kick).toEqual({
      volume: 100,
      pitch: 0,
      low: 0,
      mid: 0,
      high: 0,
      sampleCut: 100,
      delay: 0,
      delayFeedback: 35,
      delayTime: "1/8",
      delayType: "tight",
      reverb: 0,
      reverbRoomSize: 45,
      distortion: 0,
      reverbType: "room",
      driveType: "warm",
      distortionType: "warm",
    });
  });

  test("toggles lane mute and solo and persists them through save/load", () => {
    const initial = reducer(
      reducer(createInitialState(), {
        type: "toggle-lane-mute",
        drumId: "snare",
      }),
      {
        type: "toggle-lane-solo",
        drumId: "kick",
      },
    );
    const saved = reducer(initial, {
      type: "save-session",
    });
    const edited = reducer(
      reducer(saved, {
        type: "toggle-lane-mute",
        drumId: "snare",
      }),
      {
        type: "toggle-lane-solo",
        drumId: "kick",
      },
    );
    const selected = reducer(edited, {
      type: "select-saved-session",
      sessionId: saved.savedSessions[0]?.id ?? null,
    });
    const loaded = reducer(selected, {
      type: "load-selected-session",
    });

    expect(initial.laneMix.snare).toEqual({
      muted: true,
      soloed: false,
    });
    expect(initial.laneMix.kick).toEqual({
      muted: false,
      soloed: true,
    });
    expect(saved.savedSessions[0]?.laneMix.snare).toEqual({
      muted: true,
      soloed: false,
    });
    expect(saved.savedSessions[0]?.laneMix.kick).toEqual({
      muted: false,
      soloed: true,
    });
    expect(loaded.laneMix.snare).toEqual({
      muted: true,
      soloed: false,
    });
    expect(loaded.laneMix.kick).toEqual({
      muted: false,
      soloed: true,
    });
  });

  test("ignores steps outside the active 3/4 range", () => {
    const initial = reducer(createInitialState(), {
      type: "set-meter",
      meter: "3/4",
    });
    const next = reducer(initial, {
      type: "toggle-step",
      drumId: "snare",
      stepIndex: 14,
    });

    expect(next.laneSteps.snare[14]).toBe(false);
  });

  test("saves a named session and can load it back into the draft", () => {
    const initial = reducer(createInitialState(), {
      type: "set-session-name",
      name: "Night Drive",
    });
    const saved = reducer(initial, {
      type: "save-session",
    });
    const edited = reducer(
      reducer(saved, {
        type: "toggle-step",
        drumId: "kick",
        stepIndex: 1,
      }),
      {
        type: "set-tempo",
        tempo: 140,
      },
    );
    const selected = reducer(edited, {
      type: "select-saved-session",
      sessionId: saved.savedSessions[0]?.id ?? null,
    });
    const loaded = reducer(selected, {
      type: "load-selected-session",
    });

    expect(saved.savedSessions).toHaveLength(1);
    expect(loaded.sessionName).toBe("Night Drive");
    expect(loaded.tempo).toBe(initial.tempo);
    expect(loaded.laneSteps.kick[1]).toBe(false);
  });

  test("overwrites a saved session when the same name is saved again", () => {
    const initial = reducer(createInitialState(), {
      type: "set-session-name",
      name: "Warehouse",
    });
    const saved = reducer(initial, {
      type: "save-session",
    });
    const changed = reducer(saved, {
      type: "set-tempo",
      tempo: 132,
    });
    const overwritten = reducer(changed, {
      type: "save-session",
    });

    expect(overwritten.savedSessions).toHaveLength(1);
    expect(overwritten.savedSessions[0]?.tempo).toBe(132);
  });

  test("saves and loads lane fx alongside the draft", () => {
    const initial = reducer(
      reducer(createInitialState(), {
        type: "set-lane-volume",
        drumId: "snare",
        volume: 132,
      }),
      {
        type: "set-lane-reverb",
        drumId: "snare",
        reverb: 44,
      },
    );
    const saved = reducer(initial, {
      type: "save-session",
    });
    const edited = reducer(
      reducer(saved, {
        type: "set-lane-volume",
        drumId: "snare",
        volume: 0,
      }),
      {
        type: "set-lane-reverb",
        drumId: "snare",
        reverb: 0,
      },
    );
    const selected = reducer(edited, {
      type: "select-saved-session",
      sessionId: saved.savedSessions[0]?.id ?? null,
    });
    const loaded = reducer(selected, {
      type: "load-selected-session",
    });

    expect(saved.savedSessions[0]?.laneFx.snare).toEqual({
      volume: 132,
      pitch: 0,
      low: 0,
      mid: 0,
      high: 0,
      sampleCut: 100,
      delay: 0,
      delayFeedback: 35,
      delayTime: "1/8",
      delayType: "tight",
      reverb: 44,
      reverbRoomSize: 45,
      distortion: 0,
      reverbType: "room",
      driveType: "warm",
      distortionType: "warm",
    });
    expect(loaded.laneFx.snare).toEqual({
      volume: 132,
      pitch: 0,
      low: 0,
      mid: 0,
      high: 0,
      sampleCut: 100,
      delay: 0,
      delayFeedback: 35,
      delayTime: "1/8",
      delayType: "tight",
      reverb: 44,
      reverbRoomSize: 45,
      distortion: 0,
      reverbType: "room",
      driveType: "warm",
      distortionType: "warm",
    });
  });

  test("restores legacy saved state without lane fx using dry defaults", () => {
    const legacyState = createInitialState();
    const restored = restoreState({
      tempo: 132,
      meter: "3/4",
      activeKitId: legacyState.activeKitId,
      laneSteps: legacyState.laneSteps,
      sessionName: "Legacy Pattern",
      selectedSessionId: null,
      savedSessions: [
        {
          id: "legacy",
          name: "Legacy Pattern",
          tempo: 96,
          meter: "4/4",
          kitId: legacyState.activeKitId,
          laneSteps: legacyState.laneSteps,
          savedAt: "2026-03-19T00:00:00.000Z",
        },
      ],
    });

    expect(restored.laneFx.kick).toEqual({
      volume: 100,
      pitch: 0,
      low: 0,
      mid: 0,
      high: 0,
      sampleCut: 100,
      delay: 0,
      delayFeedback: 35,
      delayTime: "1/8",
      delayType: "tight",
      reverb: 0,
      reverbRoomSize: 45,
      distortion: 0,
      reverbType: "room",
      driveType: "warm",
      distortionType: "warm",
    });
    expect(restored.savedSessions[0]?.laneFx.kick).toEqual({
      volume: 100,
      pitch: 0,
      low: 0,
      mid: 0,
      high: 0,
      sampleCut: 100,
      delay: 0,
      delayFeedback: 35,
      delayTime: "1/8",
      delayType: "tight",
      reverb: 0,
      reverbRoomSize: 45,
      distortion: 0,
      reverbType: "room",
      driveType: "warm",
      distortionType: "warm",
    });
    expect(restored.laneMix.kick).toEqual({
      muted: false,
      soloed: false,
    });
    expect(restored.savedSessions[0]?.laneMix.kick).toEqual({
      muted: false,
      soloed: false,
    });
  });
});
