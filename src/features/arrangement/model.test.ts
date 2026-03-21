import { describe, expect, test } from "vitest";
import { createInitialState as createInitialSequencerState } from "../sequencer/model";
import {
  ARRANGEMENT_BAR_COUNT,
  ARRANGEMENT_LANE_DEFINITIONS,
  ARRANGEMENT_STEP_COUNT,
  ARRANGEMENT_VIEWPORT_BAR_COUNT,
  createArrangementMixerSettings,
  createDrumLoop,
  createLinkedDrumLoop,
  createInitialWorkstationState,
  detachLinkedDrumLoop,
  createSequencerStateFromDrumLoop,
  getArrangementSoloState,
  getDrumLoopFamilyRootId,
  isLinkedDrumLoop,
  isArrangementLaneAudible,
  getLoopColorFamily,
  restoreWorkstationState,
} from "./model";

describe("arrangement model", () => {
  test("creates a workstation with seeded lanes, 16 bars, and an 8-bar viewport assumption", () => {
    const state = createInitialWorkstationState();

    expect(ARRANGEMENT_BAR_COUNT).toBe(16);
    expect(ARRANGEMENT_VIEWPORT_BAR_COUNT).toBe(8);
    expect(ARRANGEMENT_LANE_DEFINITIONS).toHaveLength(8);
    expect(state.arrangement.drumSteps).toHaveLength(ARRANGEMENT_STEP_COUNT);
    expect(state.arrangement.songNotes).toHaveLength(ARRANGEMENT_STEP_COUNT);
    expect(state.arrangement.loopOrder).toEqual(["loop-1"]);
    expect(state.arrangement.openLoopId).toBe("loop-1");
    expect(state.arrangement.loops["loop-1"]).toBeDefined();
    expect(state.metronomeVolume).toBe(56);
    expect(Object.keys(state.arrangement.laneMixers)).toEqual(
      ARRANGEMENT_LANE_DEFINITIONS.map((lane) => lane.id),
    );
    expect(ARRANGEMENT_LANE_DEFINITIONS.filter((lane) => lane.kind === "audio")).toHaveLength(1);
  });

  test("clamps arrangement mixer settings into a safe range", () => {
    expect(
      createArrangementMixerSettings({
        level: 300,
        balance: -900,
        low: -30,
        mid: 14,
        high: 999,
        compression: 101,
      }),
    ).toEqual({
      level: 150,
      balance: -100,
      low: -12,
      mid: 12,
      high: 12,
      compression: 100,
      muted: false,
      soloed: false,
    });
  });

  test("restores a legacy sequencer snapshot by importing it as the first drum loop", () => {
    const legacyState = createInitialSequencerState();
    legacyState.tempo = 126;
    legacyState.masterVolume = 118;
    legacyState.meter = "3/4";
    legacyState.activeKitId = "kit-electronic-neon";
    legacyState.laneSteps.kick[4] = false;
    legacyState.laneSteps.kick[1] = true;

    const restored = restoreWorkstationState(legacyState);
    const openLoop = restored.arrangement.loops[restored.arrangement.openLoopId ?? "loop-1"];

    expect(restored.tempo).toBe(126);
    expect(restored.masterVolume).toBe(118);
    expect(restored.meter).toBe("3/4");
    expect(restored.arrangement.drumSteps[0]).toBe(openLoop.id);
    expect(openLoop.activeKitId).toBe("kit-electronic-neon");
    expect(openLoop.laneSteps.kick[1]).toBe(true);
    expect(openLoop.laneSteps.kick[4]).toBe(false);
    expect(restored.metronomeVolume).toBe(56);
  });

  test("normalizes restored workstation loops to a single global drum kit", () => {
    const restored = restoreWorkstationState({
      tempo: 118,
      masterVolume: 100,
      masterBalance: 0,
      metronomeVolume: 47,
      meter: "4/4",
      arrangement: {
        view: "arrangement",
        drumSteps: ["loop-1", "loop-2"],
        songNotes: Array.from({ length: ARRANGEMENT_STEP_COUNT }, () => ""),
        laneMixers: {},
        loops: {
          a: {
            id: "loop-1",
            name: "Loop 1",
            familyIndex: 0,
            familyRootLoopId: "loop-1",
            linkedFromLoopId: null,
            activeKitId: "kit-electronic-neon",
            laneSteps: createInitialSequencerState().laneSteps,
            laneFx: createInitialSequencerState().laneFx,
            laneMix: createInitialSequencerState().laneMix,
          },
          b: {
            id: "loop-2",
            name: "Loop 2",
            familyIndex: 1,
            familyRootLoopId: "loop-2",
            linkedFromLoopId: null,
            activeKitId: "kit-acoustic-room",
            laneSteps: createInitialSequencerState().laneSteps,
            laneFx: createInitialSequencerState().laneFx,
            laneMix: createInitialSequencerState().laneMix,
          },
        },
        loopOrder: ["loop-1", "loop-2"],
        nextLoopOrdinal: 3,
        openLoopId: "loop-1",
        selectedCell: { laneId: "drums", stepIndex: 0 },
        clipboard: null,
      },
    });

    expect(restored.arrangement.loops["loop-1"]?.activeKitId).toBe("kit-electronic-neon");
    expect(restored.arrangement.loops["loop-2"]?.activeKitId).toBe("kit-electronic-neon");
    expect(restored.metronomeVolume).toBe(47);
  });

  test("creates editor-facing sequencer state from the open drum loop", () => {
    const workstation = createInitialWorkstationState();
    const loop = workstation.arrangement.loops["loop-1"];

    const sequencerState = createSequencerStateFromDrumLoop(workstation, loop);

    expect(sequencerState.tempo).toBe(workstation.tempo);
    expect(sequencerState.masterVolume).toBe(workstation.masterVolume);
    expect(sequencerState.meter).toBe(workstation.meter);
    expect(sequencerState.activeKitId).toBe(loop.activeKitId);
    expect(sequencerState.laneSteps).toEqual(loop.laneSteps);
  });

  test("creates linked drum loop copies that share the family root and color identity", () => {
    const sourceLoop = createDrumLoop(1);
    const linkedLoop = createLinkedDrumLoop(2, sourceLoop);

    expect(linkedLoop.id).toBe("loop-2");
    expect(linkedLoop.familyRootLoopId).toBe(sourceLoop.id);
    expect(linkedLoop.linkedFromLoopId).toBe(sourceLoop.id);
    expect(isLinkedDrumLoop(linkedLoop)).toBe(true);
    expect(getDrumLoopFamilyRootId(linkedLoop)).toBe(sourceLoop.id);
    expect(getLoopColorFamily(linkedLoop.familyIndex).id).toBe(
      getLoopColorFamily(sourceLoop.familyIndex).id,
    );
    expect(linkedLoop.laneSteps).not.toBe(sourceLoop.laneSteps);
    expect(linkedLoop.laneFx).not.toBe(sourceLoop.laneFx);
    expect(linkedLoop.laneMix).not.toBe(sourceLoop.laneMix);
  });

  test("detaches a linked copy into a unique family with a new color identity", () => {
    const sourceLoop = createDrumLoop(1);
    const linkedLoop = createLinkedDrumLoop(2, sourceLoop);
    const detachedLoop = detachLinkedDrumLoop(linkedLoop);

    expect(detachedLoop.id).toBe(linkedLoop.id);
    expect(detachedLoop.familyRootLoopId).toBe(linkedLoop.id);
    expect(detachedLoop.linkedFromLoopId).toBeNull();
    expect(isLinkedDrumLoop(detachedLoop)).toBe(false);
    expect(getDrumLoopFamilyRootId(detachedLoop)).toBe(detachedLoop.id);
    expect(getLoopColorFamily(detachedLoop.familyIndex).id).not.toBe(
      getLoopColorFamily(sourceLoop.familyIndex).id,
    );
  });

  test("resolves stable loop color families", () => {
    expect(getLoopColorFamily(0).id).toBe("sunset");
    expect(getLoopColorFamily(7).id).toBe("citrine");
  });

  test("treats mute and solo correctly when a second arrangement audio lane exists", () => {
    const state = createInitialWorkstationState();
    const junoLane = ARRANGEMENT_LANE_DEFINITIONS.find((lane) => lane.id === "juno");

    if (!junoLane) {
      throw new Error("Juno lane definition was not available for the arrangement audibility test.");
    }

    const originalKind = junoLane.kind;
    junoLane.kind = "audio";

    try {
      const laneMixers = structuredClone(state.arrangement.laneMixers);

      expect(getArrangementSoloState(laneMixers)).toBe(false);
      expect(isArrangementLaneAudible("drums", laneMixers)).toBe(true);
      expect(isArrangementLaneAudible("juno", laneMixers)).toBe(true);

      laneMixers.drums.muted = true;
      expect(isArrangementLaneAudible("drums", laneMixers)).toBe(false);
      expect(isArrangementLaneAudible("juno", laneMixers)).toBe(true);

      laneMixers.drums.muted = false;
      laneMixers.drums.soloed = true;
      expect(getArrangementSoloState(laneMixers)).toBe(true);
      expect(isArrangementLaneAudible("drums", laneMixers)).toBe(true);
      expect(isArrangementLaneAudible("juno", laneMixers)).toBe(false);

      laneMixers.juno.soloed = true;
      expect(isArrangementLaneAudible("drums", laneMixers)).toBe(true);
      expect(isArrangementLaneAudible("juno", laneMixers)).toBe(true);
    } finally {
      junoLane.kind = originalKind;
    }
  });
});
