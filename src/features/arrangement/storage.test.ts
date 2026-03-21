import { describe, expect, test } from "vitest";
import { createInitialWorkstationState, getLoopColorFamily } from "./model";
import { workstationReducer } from "./state";
import {
  createSavedArrangementEntry,
  deleteSavedArrangement,
  loadAutosavedWorkstationState,
  loadSavedArrangementsFromStorage,
  normalizeSavedArrangementName,
  saveAutosavedWorkstationState,
  saveSavedArrangementsToStorage,
  upsertSavedArrangement,
} from "./storage";

function createMemoryStorage(initialValue?: string) {
  let value = initialValue ?? null;

  return {
    getItem: (_key: string) => value,
    setItem: (_key: string, nextValue: string) => {
      value = nextValue;
    },
  };
}

describe("arrangement storage", () => {
  test("normalizes saved arrangement names and falls back for whitespace", () => {
    expect(normalizeSavedArrangementName("  Verse  ", 2)).toBe("Verse");
    expect(normalizeSavedArrangementName("   ", 3)).toBe("Arrangement 3");
  });

  test("loads and saves autosaved workstation state through a pure storage codec", () => {
    const storage = createMemoryStorage();
    let saved = workstationReducer(createInitialWorkstationState(), {
      type: "set-song-note",
      stepIndex: 1,
      value: "Bridge",
    });
    saved = workstationReducer(saved, {
      type: "set-metronome-volume",
      volume: 33,
    });

    saveAutosavedWorkstationState(storage, "autosave", saved);
    const restored = loadAutosavedWorkstationState(
      storage,
      "autosave",
      createInitialWorkstationState(),
    );

    expect(restored).toEqual(saved);
    expect(restored.metronomeVolume).toBe(33);
  });

  test("round-trips saved arrangements and preserves loop reuse and color identity", () => {
    let state = createInitialWorkstationState();
    state = workstationReducer(state, {
      type: "copy-loop-to-step",
      sourceStepIndex: 0,
      targetStepIndex: 4,
    });
    state = workstationReducer(state, {
      type: "open-drum-loop-step",
      stepIndex: 6,
    });
    state = workstationReducer(state, {
      type: "set-song-note",
      stepIndex: 2,
      value: "Hook",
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
      type: "sequencer",
      action: {
        type: "set-meter",
        meter: "3/4",
      },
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
        type: "set-lane-delay-type",
        drumId: "kick",
        delayType: "dub",
      },
    });
    state = workstationReducer(state, {
      type: "set-master-balance",
      balance: -18,
    });
    state = workstationReducer(state, {
      type: "set-metronome-volume",
      volume: 41,
    });
    state = workstationReducer(state, {
      type: "set-arrangement-lane-level",
      laneId: "drums",
      level: 114,
    });
    state = workstationReducer(state, {
      type: "set-arrangement-lane-balance",
      laneId: "drums",
      balance: -22,
    });
    state = workstationReducer(state, {
      type: "set-arrangement-lane-compression",
      laneId: "drums",
      compression: 48,
    });
    state = workstationReducer(state, {
      type: "set-arrangement-lane-low",
      laneId: "drums",
      low: 4,
    });
    state = workstationReducer(state, {
      type: "set-arrangement-lane-mid",
      laneId: "drums",
      mid: -3,
    });
    state = workstationReducer(state, {
      type: "set-arrangement-lane-high",
      laneId: "drums",
      high: 5,
    });

    const storage = createMemoryStorage();
    const savedEntry = createSavedArrangementEntry(state, "Regression Delta", 1, {
      id: "save-1",
      savedAt: "2026-03-20T12:00:00.000Z",
    });

    saveSavedArrangementsToStorage(storage, "arrangements", [savedEntry]);
    const [restoredEntry] = loadSavedArrangementsFromStorage(storage, "arrangements");

    expect(restoredEntry.name).toBe("Regression Delta");
    expect(restoredEntry.snapshot.arrangement.songNotes[2]).toBe("Hook");
    expect(restoredEntry.snapshot.arrangement.drumSteps[0]).toBe("loop-1");
    expect(restoredEntry.snapshot.arrangement.drumSteps[4]).toBe("loop-1");
    expect(restoredEntry.snapshot.arrangement.loops["loop-1"]?.familyIndex).toBe(
      state.arrangement.loops["loop-1"]?.familyIndex,
    );
    expect(
      getLoopColorFamily(restoredEntry.snapshot.arrangement.loops["loop-1"]?.familyIndex ?? 0),
    ).toEqual(getLoopColorFamily(state.arrangement.loops["loop-1"]?.familyIndex ?? 0));
    expect(restoredEntry.snapshot.arrangement.loops["loop-2"]?.activeKitId).toBe(
      "kit-electronic-neon",
    );
    expect(
      Object.values(restoredEntry.snapshot.arrangement.loops).every(
        (loop) => loop.activeKitId === "kit-electronic-neon",
      ),
    ).toBe(true);
    expect(restoredEntry.snapshot.masterBalance).toBe(-18);
    expect(restoredEntry.snapshot.masterVolume).toBe(118);
    expect(restoredEntry.snapshot.metronomeVolume).toBe(41);
    expect(restoredEntry.snapshot.tempo).toBe(132);
    expect(restoredEntry.snapshot.meter).toBe("3/4");
    expect(restoredEntry.snapshot.arrangement.laneMixers.drums.level).toBe(114);
    expect(restoredEntry.snapshot.arrangement.laneMixers.drums.balance).toBe(-22);
    expect(restoredEntry.snapshot.arrangement.laneMixers.drums.compression).toBe(48);
    expect(restoredEntry.snapshot.arrangement.laneMixers.drums.low).toBe(4);
    expect(restoredEntry.snapshot.arrangement.laneMixers.drums.mid).toBe(-3);
    expect(restoredEntry.snapshot.arrangement.laneMixers.drums.high).toBe(5);
    expect(restoredEntry.snapshot.arrangement.loops["loop-2"]?.laneFx.kick.delayType).toBe("dub");
  });

  test("overwrites an existing saved arrangement with the same normalized name", () => {
    const originalState = createInitialWorkstationState();
    const existing = createSavedArrangementEntry(originalState, "Sketch A", 1, {
      id: "save-1",
      savedAt: "2026-03-20T09:00:00.000Z",
    });

    const updatedState = workstationReducer(createInitialWorkstationState(), {
      type: "set-song-note",
      stepIndex: 5,
      value: "Outro",
    });

    const result = upsertSavedArrangement([existing], updatedState, "  Sketch A  ", {
      savedAt: "2026-03-20T10:00:00.000Z",
    });

    expect(result.didOverwrite).toBe(true);
    expect(result.entries).toHaveLength(1);
    expect(result.entries[0].id).toBe("save-1");
    expect(result.entries[0].savedAt).toBe("2026-03-20T10:00:00.000Z");
    expect(result.entries[0].snapshot.arrangement.songNotes[5]).toBe("Outro");
  });

  test("loads an exact saved snapshot over dirty in-memory state and deletes entries by id", () => {
    const savedState = workstationReducer(createInitialWorkstationState(), {
      type: "set-song-note",
      stepIndex: 3,
      value: "Saved Verse",
    });
    const dirtyState = workstationReducer(savedState, {
      type: "set-song-note",
      stepIndex: 3,
      value: "Dirty Verse",
    });

    const saved = createSavedArrangementEntry(savedState, "Sketch B", 1, {
      id: "save-2",
      savedAt: "2026-03-20T11:00:00.000Z",
    });

    expect(dirtyState.arrangement.songNotes[3]).toBe("Dirty Verse");
    expect(saved.snapshot).toEqual(savedState);
    expect(saved.snapshot.arrangement.songNotes[3]).toBe("Saved Verse");
    expect(deleteSavedArrangement([saved], "save-2")).toEqual([]);
  });
});
