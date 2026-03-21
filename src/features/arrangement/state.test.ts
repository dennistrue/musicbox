import { describe, expect, test } from "vitest";
import { createInitialWorkstationState } from "./model";
import { workstationReducer } from "./state";

describe("workstation reducer", () => {
  test("opens an empty drum step by creating a new loop and entering the drum editor", () => {
    const initial = createInitialWorkstationState();

    const next = workstationReducer(initial, {
      type: "open-drum-loop-step",
      stepIndex: 3,
    });

    expect(next.arrangement.view).toBe("drum-editor");
    expect(next.arrangement.selectedCell).toEqual({
      laneId: "drums",
      stepIndex: 3,
    });
    expect(next.arrangement.drumSteps[3]).toBe("loop-2");
    expect(next.arrangement.openLoopId).toBe("loop-2");
    expect(next.arrangement.loops["loop-2"]).toBeDefined();
  });

  test("selects a loop cell without opening the editor", () => {
    const initial = createInitialWorkstationState();

    const next = workstationReducer(initial, {
      type: "select-arrangement-cell",
      laneId: "drums",
      stepIndex: 0,
    });

    expect(next.arrangement.view).toBe("arrangement");
    expect(next.arrangement.selectedCell).toEqual({
      laneId: "drums",
      stepIndex: 0,
    });
  });

  test("copies a selected loop into an empty bar as a linked copy without moving the source", () => {
    const initial = workstationReducer(createInitialWorkstationState(), {
      type: "select-arrangement-cell",
      laneId: "drums",
      stepIndex: 0,
    });
    const copied = workstationReducer(initial, {
      type: "copy-selected-loop-step",
      stepIndex: 3,
    });

    expect(copied.arrangement.drumSteps[0]).toBe("loop-1");
    expect(copied.arrangement.drumSteps[3]).toBe("loop-2");
    expect(copied.arrangement.loops["loop-1"]).toBeDefined();
    expect(copied.arrangement.loops["loop-2"]).toBeDefined();
    expect(copied.arrangement.loops["loop-2"]?.familyRootLoopId).toBe("loop-1");
    expect(copied.arrangement.loops["loop-2"]?.linkedFromLoopId).toBe("loop-1");
  });

  test("editing the source loop updates all linked copies in the same family", () => {
    const initial = workstationReducer(createInitialWorkstationState(), {
      type: "copy-selected-loop-step",
      stepIndex: 3,
    });
    const edited = workstationReducer(initial, {
      type: "sequencer",
      action: {
        type: "set-active-kit",
        kitId: "kit-electronic-neon",
      },
    });

    expect(edited.arrangement.loops["loop-1"]?.activeKitId).toBe("kit-electronic-neon");
    expect(edited.arrangement.loops["loop-2"]?.activeKitId).toBe("kit-electronic-neon");
    expect(edited.arrangement.loops["loop-2"]?.familyRootLoopId).toBe("loop-1");
  });

  test("changing the kit updates every drum loop and new loops inherit the global kit", () => {
    let state = workstationReducer(createInitialWorkstationState(), {
      type: "open-drum-loop-step",
      stepIndex: 3,
    });
    state = workstationReducer(state, {
      type: "sequencer",
      action: {
        type: "set-active-kit",
        kitId: "kit-electronic-neon",
      },
    });
    state = workstationReducer(state, {
      type: "open-drum-loop-step",
      stepIndex: 6,
    });

    expect(state.arrangement.loops["loop-1"]?.activeKitId).toBe("kit-electronic-neon");
    expect(state.arrangement.loops["loop-2"]?.activeKitId).toBe("kit-electronic-neon");
    expect(state.arrangement.loops["loop-3"]?.activeKitId).toBe("kit-electronic-neon");
  });

  test("editing a linked copy detaches only that copy into a unique family", () => {
    const initial = workstationReducer(createInitialWorkstationState(), {
      type: "copy-selected-loop-step",
      stepIndex: 3,
    });
    const openedCopy = workstationReducer(initial, {
      type: "open-drum-loop-step",
      stepIndex: 3,
    });
    const editedCopy = workstationReducer(openedCopy, {
      type: "sequencer",
      action: {
        type: "toggle-step",
        drumId: "kick",
        stepIndex: 1,
      },
    });

    expect(editedCopy.arrangement.loops["loop-1"]?.laneSteps.kick[1]).not.toBe(
      editedCopy.arrangement.loops["loop-2"]?.laneSteps.kick[1],
    );
    expect(editedCopy.arrangement.loops["loop-2"]?.familyRootLoopId).toBe("loop-2");
    expect(editedCopy.arrangement.loops["loop-2"]?.linkedFromLoopId).toBeNull();
    expect(editedCopy.arrangement.loops["loop-2"]?.familyIndex).not.toBe(
      editedCopy.arrangement.loops["loop-1"]?.familyIndex,
    );
    expect(editedCopy.arrangement.drumSteps[0]).toBe("loop-1");
    expect(editedCopy.arrangement.drumSteps[3]).toBe("loop-2");
  });

  test("moves a selected loop onto an occupied bar by shifting the lane contents right", () => {
    const initial = workstationReducer(
      workstationReducer(createInitialWorkstationState(), {
        type: "open-drum-loop-step",
        stepIndex: 2,
      }),
      {
        type: "select-arrangement-cell",
        laneId: "drums",
        stepIndex: 2,
      },
    );
    const moved = workstationReducer(initial, {
      type: "move-selected-loop-step",
      stepIndex: 0,
    });

    expect(moved.arrangement.drumSteps[0]).toBe("loop-2");
    expect(moved.arrangement.drumSteps[1]).toBe("loop-1");
    expect(moved.arrangement.drumSteps[2]).toBeNull();
    expect(moved.arrangement.loops["loop-2"]).toBeDefined();
  });

  test("trash deletes the selected linked copy without affecting the source family", () => {
    const initial = workstationReducer(createInitialWorkstationState(), {
      type: "select-arrangement-cell",
      laneId: "drums",
      stepIndex: 0,
    });
    const copied = workstationReducer(initial, {
      type: "copy-selected-loop-step",
      stepIndex: 3,
    });
    const deleted = workstationReducer(copied, {
      type: "delete-selected-loop",
    });

    expect(deleted.arrangement.drumSteps[0]).toBe("loop-1");
    expect(deleted.arrangement.drumSteps[3]).toBeNull();
    expect(deleted.arrangement.loops["loop-1"]).toBeDefined();
    expect(deleted.arrangement.loops["loop-2"]).toBeUndefined();
  });

  test("trash deletes the source family everywhere when the family root is selected", () => {
    const initial = workstationReducer(createInitialWorkstationState(), {
      type: "copy-selected-loop-step",
      stepIndex: 3,
    });
    const selectedSource = workstationReducer(initial, {
      type: "select-arrangement-cell",
      laneId: "drums",
      stepIndex: 0,
    });
    const deleted = workstationReducer(selectedSource, {
      type: "delete-selected-loop",
    });

    expect(deleted.arrangement.drumSteps[0]).toBeNull();
    expect(deleted.arrangement.drumSteps[3]).toBeNull();
    expect(deleted.arrangement.loops["loop-1"]).toBeUndefined();
    expect(deleted.arrangement.loops["loop-2"]).toBeUndefined();
  });

  test("queues copy and pastes the same loop reference into another bar", () => {
    const initial = createInitialWorkstationState();
    const queued = workstationReducer(initial, {
      type: "queue-loop-copy",
      stepIndex: 0,
    });
    const pasted = workstationReducer(queued, {
      type: "paste-loop-step",
      stepIndex: 4,
    });

    expect(pasted.arrangement.drumSteps[0]).toBe("loop-1");
    expect(pasted.arrangement.drumSteps[4]).toBe("loop-2");
    expect(pasted.arrangement.loops["loop-1"]).toBeDefined();
    expect(pasted.arrangement.loops["loop-2"]).toBeDefined();
    expect(pasted.arrangement.loops["loop-2"]?.familyRootLoopId).toBe("loop-1");
    expect(pasted.arrangement.clipboard).toBeNull();
  });

  test("moves a loop reference to another bar and garbage-collects empty loops", () => {
    const initial = workstationReducer(createInitialWorkstationState(), {
      type: "open-drum-loop-step",
      stepIndex: 2,
    });
    const moved = workstationReducer(
      workstationReducer(initial, {
        type: "queue-loop-move",
        stepIndex: 2,
      }),
      {
        type: "paste-loop-step",
        stepIndex: 5,
      },
    );

    expect(moved.arrangement.drumSteps[2]).toBeNull();
    expect(moved.arrangement.drumSteps[5]).toBe("loop-2");
    expect(moved.arrangement.loops["loop-2"]).toBeDefined();
  });

  test("deletes an arrangement cell and removes an unreferenced loop entity", () => {
    const initial = workstationReducer(createInitialWorkstationState(), {
      type: "open-drum-loop-step",
      stepIndex: 6,
    });
    const deleted = workstationReducer(initial, {
      type: "delete-drum-loop-step",
      stepIndex: 6,
    });

    expect(deleted.arrangement.drumSteps[6]).toBeNull();
    expect(deleted.arrangement.loops["loop-2"]).toBeUndefined();
  });

  test("updates selected loop state after move, open, and delete actions", () => {
    const created = workstationReducer(createInitialWorkstationState(), {
      type: "open-drum-loop-step",
      stepIndex: 4,
    });
    const selected = workstationReducer(created, {
      type: "select-arrangement-cell",
      laneId: "drums",
      stepIndex: 4,
    });
    const moved = workstationReducer(selected, {
      type: "move-selected-loop-step",
      stepIndex: 1,
    });
    const reopened = workstationReducer(moved, {
      type: "open-drum-loop-step",
      stepIndex: 1,
    });
    const deleted = workstationReducer(reopened, {
      type: "delete-selected-loop",
    });

    expect(moved.arrangement.selectedCell).toEqual({
      laneId: "drums",
      stepIndex: 1,
    });
    expect(moved.arrangement.openLoopId).toBe("loop-2");
    expect(reopened.arrangement.view).toBe("drum-editor");
    expect(reopened.arrangement.openLoopId).toBe("loop-2");
    expect(deleted.arrangement.selectedCell).toBeNull();
    expect(deleted.arrangement.loops["loop-2"]).toBeUndefined();
  });

  test("remains stable across repeated copy, move, and delete cycles", () => {
    let current = createInitialWorkstationState();

    for (let iteration = 0; iteration < 3; iteration += 1) {
      current = workstationReducer(current, {
        type: "select-arrangement-cell",
        laneId: "drums",
        stepIndex: 0,
      });
      current = workstationReducer(current, {
        type: "copy-selected-loop-step",
        stepIndex: iteration + 2,
      });
      current = workstationReducer(current, {
        type: "select-arrangement-cell",
        laneId: "drums",
        stepIndex: iteration + 2,
      });
      current = workstationReducer(current, {
        type: "move-selected-loop-step",
        stepIndex: iteration + 3,
      });
      current = workstationReducer(current, {
        type: "delete-selected-loop",
      });
    }

    const usedLoopIds = current.arrangement.drumSteps.filter(
      (loopId): loopId is string => typeof loopId === "string",
    );

    expect(usedLoopIds.every((loopId) => current.arrangement.loops[loopId])).toBe(true);
    expect(Object.keys(current.arrangement.loops).sort()).toEqual([...new Set(usedLoopIds)].sort());
    expect(current.arrangement.loopOrder.every((loopId) => current.arrangement.loops[loopId])).toBe(
      true,
    );
    if (current.arrangement.selectedCell) {
      expect(current.arrangement.selectedCell.laneId).toBe("drums");
      expect(current.arrangement.selectedCell.stepIndex).toBeGreaterThanOrEqual(0);
      expect(current.arrangement.selectedCell.stepIndex).toBeLessThan(
        current.arrangement.drumSteps.length,
      );
    }
    expect(current.arrangement.clipboard).toBeNull();
  });

  test("updates global tempo through the wrapped sequencer reducer and writes loop edits back", () => {
    const initial = createInitialWorkstationState();
    const tempoUpdated = workstationReducer(initial, {
      type: "sequencer",
      action: {
        type: "set-tempo",
        tempo: 132,
      },
    });
    const loopUpdated = workstationReducer(tempoUpdated, {
      type: "sequencer",
      action: {
        type: "set-active-kit",
        kitId: "kit-electronic-neon",
      },
    });

    expect(loopUpdated.tempo).toBe(132);
    expect(loopUpdated.arrangement.loops["loop-1"]?.activeKitId).toBe("kit-electronic-neon");
  });

  test("updates song notes inline", () => {
    const initial = createInitialWorkstationState();
    const next = workstationReducer(initial, {
      type: "set-song-note",
      stepIndex: 1,
      value: "Chorus A",
    });

    expect(next.arrangement.songNotes[1]).toBe("Chorus A");
    expect(next.arrangement.selectedCell).toEqual({
      laneId: "notes",
      stepIndex: 1,
    });
  });

  test("stores metronome volume in workstation state with clamping", () => {
    const initial = createInitialWorkstationState();
    const next = workstationReducer(initial, {
      type: "set-metronome-volume",
      volume: 160,
    });

    expect(next.metronomeVolume).toBe(100);
  });
});
