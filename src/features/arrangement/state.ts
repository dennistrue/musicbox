import type { ArrangementLaneId, DrumLoop, WorkstationState } from "./model";
import {
  ARRANGEMENT_LANE_DEFINITIONS,
  ARRANGEMENT_STEP_COUNT,
  applyDrumLoopToSequencerState,
  clampMetronomeVolume,
  createArrangementMixerState,
  createDrumLoop,
  createLinkedDrumLoop,
  detachLinkedDrumLoop,
  createSequencerStateFromDrumLoop,
  getDrumLoopFamilyRootId,
  getLoopIdsInUse,
  getSelectedDrumStepIndex,
  getWorkstationDrumKitId,
  isLinkedDrumLoop,
  isAudioArrangementLane,
} from "./model";
import { reducer as sequencerReducer, type SequencerAction } from "../sequencer/state";

export type WorkstationAction =
  | {
      type: "load-workstation-state";
      state: WorkstationState;
    }
  | {
      type: "sequencer";
      action: SequencerAction;
    }
  | {
      type: "select-arrangement-cell";
      laneId: ArrangementLaneId;
      stepIndex: number;
    }
  | {
      type: "open-drum-loop-step";
      stepIndex: number;
    }
  | {
      type: "open-note-step";
      stepIndex: number;
    }
  | {
      type: "return-to-arrangement";
    }
  | {
      type: "set-song-note";
      stepIndex: number;
      value: string;
    }
  | {
      type: "copy-loop-to-step";
      sourceStepIndex: number;
      targetStepIndex: number;
    }
  | {
      type: "move-loop-to-step";
      sourceStepIndex: number;
      targetStepIndex: number;
    }
  | {
      type: "queue-loop-copy";
      stepIndex: number;
    }
  | {
      type: "queue-loop-move";
      stepIndex: number;
    }
  | {
      type: "paste-loop-step";
      stepIndex: number;
    }
  | {
      type: "clear-loop-clipboard";
    }
  | {
      type: "delete-drum-loop-step";
      stepIndex: number;
    }
  | {
      type: "copy-selected-loop-step";
      stepIndex: number;
    }
  | {
      type: "move-selected-loop-step";
      stepIndex: number;
    }
  | {
      type: "delete-selected-loop";
    }
  | {
      type: "delete-drum-loop-everywhere";
      loopId: string;
    }
  | {
      type: "set-master-balance";
      balance: number;
    }
  | {
      type: "set-metronome-volume";
      volume: number;
    }
  | {
      type: "set-arrangement-lane-level";
      laneId: ArrangementLaneId;
      level: number;
    }
  | {
      type: "set-arrangement-lane-balance";
      laneId: ArrangementLaneId;
      balance: number;
    }
  | {
      type: "set-arrangement-lane-low";
      laneId: ArrangementLaneId;
      low: number;
    }
  | {
      type: "set-arrangement-lane-mid";
      laneId: ArrangementLaneId;
      mid: number;
    }
  | {
      type: "set-arrangement-lane-high";
      laneId: ArrangementLaneId;
      high: number;
    }
  | {
      type: "set-arrangement-lane-compression";
      laneId: ArrangementLaneId;
      compression: number;
    }
  | {
      type: "toggle-arrangement-lane-mute";
      laneId: ArrangementLaneId;
    }
  | {
      type: "toggle-arrangement-lane-solo";
      laneId: ArrangementLaneId;
    };

function isValidStepIndex(stepIndex: number): boolean {
  return Number.isInteger(stepIndex) && stepIndex >= 0 && stepIndex < ARRANGEMENT_STEP_COUNT;
}

function isValidLaneId(laneId: ArrangementLaneId): boolean {
  return ARRANGEMENT_LANE_DEFINITIONS.some((lane) => lane.id === laneId);
}

function isSequencerLoopMutationAction(action: SequencerAction): boolean {
  return ![
    "set-tempo",
    "set-master-volume",
    "set-meter",
    "set-session-name",
    "select-saved-session",
    "save-session",
    "load-selected-session",
    "delete-selected-session",
  ].includes(action.type);
}

function insertLoopReference(
  drumSteps: Array<string | null>,
  loopId: string,
  targetStepIndex: number,
  sourceStepIndex?: number,
): Array<string | null> {
  const workingSteps =
    typeof sourceStepIndex === "number"
      ? drumSteps.filter((_, index) => index !== sourceStepIndex)
      : [...drumSteps];
  const insertionIndex =
    typeof sourceStepIndex === "number" && sourceStepIndex < targetStepIndex
      ? targetStepIndex - 1
      : targetStepIndex;

  workingSteps.splice(insertionIndex, 0, loopId);
  return workingSteps.slice(0, ARRANGEMENT_STEP_COUNT);
}

function placeLoopReference(
  drumSteps: Array<string | null>,
  loopId: string,
  targetStepIndex: number,
  sourceStepIndex?: number,
): Array<string | null> {
  const nextSteps = [...drumSteps];
  if (typeof sourceStepIndex === "number" && sourceStepIndex !== targetStepIndex) {
    nextSteps[sourceStepIndex] = null;
  }

  nextSteps[targetStepIndex] = loopId;
  return nextSteps;
}

function getFallbackLoopId(state: WorkstationState): string | null {
  return state.arrangement.openLoopId ?? state.arrangement.loopOrder[0] ?? null;
}

function garbageCollectLoops(state: WorkstationState): WorkstationState {
  const inUse = new Set(getLoopIdsInUse(state.arrangement));
  const retained = new Set<string>(inUse);

  for (const loopId of inUse) {
    const loop = state.arrangement.loops[loopId];
    if (!loop) {
      continue;
    }

    const familyRootLoopId = getDrumLoopFamilyRootId(loop);
    if (familyRootLoopId !== loopId) {
      retained.add(familyRootLoopId);
    }
  }

  const loops = Object.fromEntries(
    Object.entries(state.arrangement.loops).filter(([loopId]) => retained.has(loopId)),
  ) as Record<string, DrumLoop>;
  const loopOrder = state.arrangement.loopOrder.filter((loopId) => retained.has(loopId));
  const openLoopId =
    state.arrangement.openLoopId && loops[state.arrangement.openLoopId]
      ? state.arrangement.openLoopId
      : loopOrder[0] ?? null;

  return {
    ...state,
    arrangement: {
      ...state.arrangement,
      loops,
      loopOrder,
      openLoopId,
    },
  };
}

function clampArrangementBalance(balance: number): number {
  return Math.max(-100, Math.min(100, Math.round(balance)));
}

function updateArrangementLaneMixer(
  state: WorkstationState,
  laneId: ArrangementLaneId,
  partial: Partial<WorkstationState["arrangement"]["laneMixers"][ArrangementLaneId]>,
): WorkstationState {
  const nextLaneMixer = createArrangementMixerState({
    [laneId]: {
      ...state.arrangement.laneMixers[laneId],
      ...partial,
    },
  })[laneId];

  return {
    ...state,
    arrangement: {
      ...state.arrangement,
      laneMixers: {
        ...state.arrangement.laneMixers,
        [laneId]: nextLaneMixer,
      },
    },
  };
}

function applySequencerAction(state: WorkstationState, action: SequencerAction): WorkstationState {
  const targetLoopId = getFallbackLoopId(state);
  const allowsGlobalOnly =
    action.type === "set-tempo" ||
    action.type === "set-master-volume" ||
    action.type === "set-meter";

  if (!targetLoopId && !allowsGlobalOnly) {
    return state;
  }

  const currentLoop = targetLoopId ? state.arrangement.loops[targetLoopId] ?? null : null;
  const shouldMutateLoop = Boolean(targetLoopId) && isSequencerLoopMutationAction(action);
  const shouldDetachLinkedLoop = Boolean(currentLoop && shouldMutateLoop && isLinkedDrumLoop(currentLoop));
  const shouldBroadcastFamilyEdit = Boolean(
    currentLoop && shouldMutateLoop && !isLinkedDrumLoop(currentLoop),
  );
  const editableLoop =
    currentLoop && shouldDetachLinkedLoop
      ? detachLinkedDrumLoop(currentLoop)
      : currentLoop ?? createDrumLoop(state.arrangement.nextLoopOrdinal);
  const nextSequencerState = sequencerReducer(
    createSequencerStateFromDrumLoop(state, editableLoop),
    action,
  );

  if (!targetLoopId) {
    return {
      ...state,
      tempo: nextSequencerState.tempo,
      masterVolume: nextSequencerState.masterVolume,
      meter: nextSequencerState.meter,
    };
  }

  const nextLoop = applyDrumLoopToSequencerState(editableLoop, nextSequencerState);
  const nextLoops =
    shouldBroadcastFamilyEdit && currentLoop
      ? Object.fromEntries(
          Object.entries(state.arrangement.loops).map(([loopId, loop]) => {
            if (getDrumLoopFamilyRootId(loop) !== getDrumLoopFamilyRootId(currentLoop)) {
              return [loopId, loop];
            }

            return [loopId, applyDrumLoopToSequencerState(loop, nextSequencerState)];
          }),
        )
      : {
          ...state.arrangement.loops,
          [targetLoopId]: nextLoop,
        };
  const normalizedLoops =
    action.type === "set-active-kit"
      ? Object.fromEntries(
          Object.entries(nextLoops).map(([loopId, loop]) => [
            loopId,
            createDrumLoop(1, {
              ...loop,
              activeKitId: nextSequencerState.activeKitId,
            }),
          ]),
        )
      : nextLoops;

  return {
    ...state,
    tempo: nextSequencerState.tempo,
    masterVolume: nextSequencerState.masterVolume,
    meter: nextSequencerState.meter,
    arrangement: {
      ...state.arrangement,
      loops: normalizedLoops,
    },
  };
}

function setArrangementSelection(
  state: WorkstationState,
  laneId: ArrangementLaneId,
  stepIndex: number,
): WorkstationState {
  if (!isValidLaneId(laneId) || !isValidStepIndex(stepIndex)) {
    return state;
  }

  return {
    ...state,
    arrangement: {
      ...state.arrangement,
      selectedCell: {
        laneId,
        stepIndex,
      },
    },
  };
}

function applyLoopReferenceOperation(
  state: WorkstationState,
  mode: "copy" | "move",
  targetStepIndex: number,
  sourceStepIndex: number | null,
): WorkstationState {
  if (!isValidStepIndex(targetStepIndex) || sourceStepIndex === null) {
    return state;
  }

  const loopId = state.arrangement.drumSteps[sourceStepIndex];
  const sourceLoop = loopId ? state.arrangement.loops[loopId] ?? null : null;
  if (!loopId || !sourceLoop) {
    return state;
  }

  if (sourceStepIndex === targetStepIndex) {
    return state;
  }

  const targetOccupied = state.arrangement.drumSteps[targetStepIndex] !== null;
  const sourceForMove = mode === "move" ? sourceStepIndex : undefined;
  const loopReference = mode === "copy"
    ? createLinkedDrumLoop(state.arrangement.nextLoopOrdinal, sourceLoop)
    : sourceLoop;
  const drumSteps = targetOccupied
    ? insertLoopReference(
        state.arrangement.drumSteps,
        loopReference.id,
        targetStepIndex,
        sourceForMove,
      )
    : placeLoopReference(
        state.arrangement.drumSteps,
        loopReference.id,
        targetStepIndex,
        sourceForMove,
      );

  return garbageCollectLoops({
    ...state,
    arrangement: {
      ...state.arrangement,
      drumSteps,
      loops:
        mode === "copy"
          ? {
              ...state.arrangement.loops,
              [loopReference.id]: loopReference,
            }
          : state.arrangement.loops,
      loopOrder:
        mode === "copy"
          ? [...state.arrangement.loopOrder, loopReference.id]
          : state.arrangement.loopOrder,
      nextLoopOrdinal:
        mode === "copy" ? state.arrangement.nextLoopOrdinal + 1 : state.arrangement.nextLoopOrdinal,
      openLoopId: mode === "copy" ? loopId : loopReference.id,
      selectedCell: {
        laneId: "drums",
        stepIndex: targetStepIndex,
      },
      clipboard: mode === "copy" ? state.arrangement.clipboard : null,
    },
  });
}

function removeLoopById(
  arrangement: WorkstationState["arrangement"],
  loopId: string,
): WorkstationState["arrangement"] {
  const loop = arrangement.loops[loopId];
  if (!loop) {
    return arrangement;
  }

  const removeFamily = getDrumLoopFamilyRootId(loop) === loop.id;
  const familyRootLoopId = getDrumLoopFamilyRootId(loop);
  const nextDrumSteps = arrangement.drumSteps.map((candidate) => {
    if (!candidate) {
      return candidate;
    }

    if (removeFamily) {
      const candidateLoop = arrangement.loops[candidate];
      if (candidateLoop && getDrumLoopFamilyRootId(candidateLoop) === familyRootLoopId) {
        return null;
      }
    }

    return candidate === loopId ? null : candidate;
  });

  return {
    ...arrangement,
    drumSteps: nextDrumSteps,
    selectedCell: null,
    clipboard:
      arrangement.clipboard?.loopId === loopId || (removeFamily && arrangement.clipboard && arrangement.loops[arrangement.clipboard.loopId] && getDrumLoopFamilyRootId(arrangement.loops[arrangement.clipboard.loopId]) === familyRootLoopId)
        ? null
        : arrangement.clipboard,
  };
}

export function workstationReducer(
  state: WorkstationState,
  action: WorkstationAction,
): WorkstationState {
  switch (action.type) {
    case "load-workstation-state":
      return action.state;
    case "sequencer":
      return applySequencerAction(state, action.action);
    case "select-arrangement-cell":
      return setArrangementSelection(state, action.laneId, action.stepIndex);
    case "open-drum-loop-step": {
      if (!isValidStepIndex(action.stepIndex)) {
        return state;
      }

      const existingLoopId = state.arrangement.drumSteps[action.stepIndex];
      if (existingLoopId) {
        return {
          ...state,
          arrangement: {
            ...state.arrangement,
            view: "drum-editor",
            openLoopId: existingLoopId,
            selectedCell: {
              laneId: "drums",
              stepIndex: action.stepIndex,
            },
          },
        };
      }

      const nextLoopOrdinal = state.arrangement.nextLoopOrdinal;
      const newLoop = createDrumLoop(nextLoopOrdinal, {
        activeKitId: getWorkstationDrumKitId(state),
      });
      const drumSteps = [...state.arrangement.drumSteps];
      drumSteps[action.stepIndex] = newLoop.id;

      return {
        ...state,
        arrangement: {
          ...state.arrangement,
          view: "drum-editor",
          drumSteps,
          loops: {
            ...state.arrangement.loops,
            [newLoop.id]: newLoop,
          },
          loopOrder: [...state.arrangement.loopOrder, newLoop.id],
          nextLoopOrdinal: nextLoopOrdinal + 1,
          openLoopId: newLoop.id,
          selectedCell: {
            laneId: "drums",
            stepIndex: action.stepIndex,
          },
          clipboard: null,
        },
      };
    }
    case "open-note-step":
      if (!isValidStepIndex(action.stepIndex)) {
        return state;
      }

      return {
        ...state,
        arrangement: {
          ...state.arrangement,
          selectedCell: {
            laneId: "notes",
            stepIndex: action.stepIndex,
          },
        },
      };
    case "return-to-arrangement":
      return {
        ...state,
        arrangement: {
          ...state.arrangement,
          view: "arrangement",
        },
      };
    case "set-song-note":
      if (!isValidStepIndex(action.stepIndex)) {
        return state;
      }

      return {
        ...state,
        arrangement: {
          ...state.arrangement,
          selectedCell: {
            laneId: "notes",
            stepIndex: action.stepIndex,
          },
          songNotes: state.arrangement.songNotes.map((note, stepIndex) =>
            stepIndex === action.stepIndex ? action.value.trim().slice(0, 32) : note,
          ),
        },
      };
    case "copy-loop-to-step": {
      if (
        !isValidStepIndex(action.sourceStepIndex) ||
        !isValidStepIndex(action.targetStepIndex) ||
        action.sourceStepIndex === action.targetStepIndex
      ) {
        return state;
      }

      const loopId = state.arrangement.drumSteps[action.sourceStepIndex];
      if (!loopId) {
        return state;
      }

      const targetOccupied = state.arrangement.drumSteps[action.targetStepIndex] !== null;
      return garbageCollectLoops({
        ...state,
        arrangement: {
          ...state.arrangement,
          drumSteps: targetOccupied
            ? insertLoopReference(state.arrangement.drumSteps, loopId, action.targetStepIndex)
            : placeLoopReference(state.arrangement.drumSteps, loopId, action.targetStepIndex),
          openLoopId: loopId,
          selectedCell: {
            laneId: "drums",
            stepIndex: action.targetStepIndex,
          },
        },
      });
    }
    case "move-loop-to-step": {
      if (
        !isValidStepIndex(action.sourceStepIndex) ||
        !isValidStepIndex(action.targetStepIndex) ||
        action.sourceStepIndex === action.targetStepIndex
      ) {
        return state;
      }

      const loopId = state.arrangement.drumSteps[action.sourceStepIndex];
      if (!loopId) {
        return state;
      }

      const targetOccupied = state.arrangement.drumSteps[action.targetStepIndex] !== null;
      return garbageCollectLoops({
        ...state,
        arrangement: {
          ...state.arrangement,
          drumSteps: targetOccupied
            ? insertLoopReference(
                state.arrangement.drumSteps,
                loopId,
                action.targetStepIndex,
                action.sourceStepIndex,
              )
            : placeLoopReference(
                state.arrangement.drumSteps,
                loopId,
                action.targetStepIndex,
                action.sourceStepIndex,
              ),
          selectedCell: {
            laneId: "drums",
            stepIndex: action.targetStepIndex,
          },
          openLoopId: loopId,
        },
      });
    }
    case "queue-loop-copy":
    case "queue-loop-move": {
      if (!isValidStepIndex(action.stepIndex)) {
        return state;
      }

      const loopId = state.arrangement.drumSteps[action.stepIndex];
      if (!loopId) {
        return state;
      }

      return {
        ...state,
        arrangement: {
          ...state.arrangement,
          selectedCell: {
            laneId: "drums",
            stepIndex: action.stepIndex,
          },
          clipboard: {
            loopId,
            mode: action.type === "queue-loop-copy" ? "copy" : "move",
            sourceStepIndex: action.stepIndex,
          },
          view: "arrangement",
        },
      };
    }
    case "copy-selected-loop-step":
      return applyLoopReferenceOperation(
        state,
        "copy",
        action.stepIndex,
        getSelectedDrumStepIndex(state),
      );
    case "move-selected-loop-step":
      return applyLoopReferenceOperation(
        state,
        "move",
        action.stepIndex,
        getSelectedDrumStepIndex(state),
      );
    case "delete-selected-loop": {
      const stepIndex = getSelectedDrumStepIndex(state);
      if (stepIndex === null) {
        return state;
      }

      const loopId = state.arrangement.drumSteps[stepIndex];
      if (!loopId) {
        return state;
      }

      return workstationReducer(state, {
        type: "delete-drum-loop-everywhere",
        loopId,
      });
    }
    case "paste-loop-step": {
      if (!isValidStepIndex(action.stepIndex) || !state.arrangement.clipboard) {
        return state;
      }

      const clipboardLoop = state.arrangement.loops[state.arrangement.clipboard.loopId] ?? null;
      const pastedLoop =
        state.arrangement.clipboard.mode === "copy" && clipboardLoop
          ? createLinkedDrumLoop(state.arrangement.nextLoopOrdinal, clipboardLoop)
          : clipboardLoop;

      if (!pastedLoop) {
        return state;
      }

      return garbageCollectLoops({
        ...state,
        arrangement: {
          ...state.arrangement,
          drumSteps:
            state.arrangement.drumSteps[action.stepIndex] !== null
              ? insertLoopReference(
                  state.arrangement.drumSteps,
                  pastedLoop.id,
                  action.stepIndex,
                  state.arrangement.clipboard.mode === "move"
                    ? state.arrangement.clipboard.sourceStepIndex
                    : undefined,
                )
              : placeLoopReference(
                  state.arrangement.drumSteps,
                  pastedLoop.id,
                  action.stepIndex,
                  state.arrangement.clipboard.mode === "move"
                    ? state.arrangement.clipboard.sourceStepIndex
                    : undefined,
                ),
          loops:
            state.arrangement.clipboard.mode === "copy"
              ? {
                  ...state.arrangement.loops,
                  [pastedLoop.id]: pastedLoop,
                }
              : state.arrangement.loops,
          loopOrder:
            state.arrangement.clipboard.mode === "copy"
              ? [...state.arrangement.loopOrder, pastedLoop.id]
              : state.arrangement.loopOrder,
          nextLoopOrdinal:
            state.arrangement.clipboard.mode === "copy"
              ? state.arrangement.nextLoopOrdinal + 1
              : state.arrangement.nextLoopOrdinal,
          openLoopId:
            state.arrangement.clipboard.mode === "copy"
              ? state.arrangement.clipboard.loopId
              : pastedLoop.id,
          selectedCell: {
            laneId: "drums",
            stepIndex: action.stepIndex,
          },
          clipboard: null,
        },
      });
    }
    case "clear-loop-clipboard":
      return {
        ...state,
        arrangement: {
          ...state.arrangement,
          clipboard: null,
        },
      };
    case "delete-drum-loop-step": {
      if (!isValidStepIndex(action.stepIndex)) {
        return state;
      }

      const loopId = state.arrangement.drumSteps[action.stepIndex];
      if (!loopId) {
        return state;
      }

      const drumSteps = [...state.arrangement.drumSteps];
      drumSteps[action.stepIndex] = null;

      return garbageCollectLoops({
        ...state,
        arrangement: {
          ...state.arrangement,
          drumSteps,
          selectedCell: {
            laneId: "drums",
            stepIndex: action.stepIndex,
          },
          clipboard:
            state.arrangement.clipboard?.loopId === loopId ? null : state.arrangement.clipboard,
        },
      });
    }
    case "delete-drum-loop-everywhere": {
      const loop = state.arrangement.loops[action.loopId];
      if (!loop) {
        return state;
      }

      return garbageCollectLoops({
        ...state,
        arrangement: {
          ...removeLoopById(state.arrangement, action.loopId),
          selectedCell: null,
          clipboard:
            state.arrangement.clipboard?.loopId === action.loopId ||
            (getDrumLoopFamilyRootId(loop) === loop.id &&
              state.arrangement.clipboard &&
              state.arrangement.loops[state.arrangement.clipboard.loopId] &&
              getDrumLoopFamilyRootId(state.arrangement.loops[state.arrangement.clipboard.loopId]) ===
                getDrumLoopFamilyRootId(loop))
              ? null
              : state.arrangement.clipboard,
        },
      });
    }
    case "set-master-balance":
      return {
        ...state,
        masterBalance: clampArrangementBalance(action.balance),
      };
    case "set-metronome-volume":
      return {
        ...state,
        metronomeVolume: clampMetronomeVolume(action.volume),
      };
    case "set-arrangement-lane-level":
      return updateArrangementLaneMixer(state, action.laneId, {
        level: action.level,
      });
    case "set-arrangement-lane-balance":
      return updateArrangementLaneMixer(state, action.laneId, {
        balance: action.balance,
      });
    case "set-arrangement-lane-low":
      return updateArrangementLaneMixer(state, action.laneId, {
        low: action.low,
      });
    case "set-arrangement-lane-mid":
      return updateArrangementLaneMixer(state, action.laneId, {
        mid: action.mid,
      });
    case "set-arrangement-lane-high":
      return updateArrangementLaneMixer(state, action.laneId, {
        high: action.high,
      });
    case "set-arrangement-lane-compression":
      return updateArrangementLaneMixer(state, action.laneId, {
        compression: action.compression,
      });
    case "toggle-arrangement-lane-mute":
      if (!isAudioArrangementLane(action.laneId)) {
        return state;
      }

      return updateArrangementLaneMixer(state, action.laneId, {
        muted: !state.arrangement.laneMixers[action.laneId].muted,
      });
    case "toggle-arrangement-lane-solo":
      if (!isAudioArrangementLane(action.laneId)) {
        return state;
      }

      return updateArrangementLaneMixer(state, action.laneId, {
        soloed: !state.arrangement.laneMixers[action.laneId].soloed,
      });
    default:
      return state;
  }
}
