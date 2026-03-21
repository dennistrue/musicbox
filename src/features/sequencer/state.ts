import type { DrumId, LaneFxSettings, SequencerState } from "./model";
import {
  applySavedSession,
  clampMasterVolume,
  clampTempo,
  createEmptyLane,
  createLaneFxState,
  createLaneSteps,
  createSavedSession,
  clampLaneFxSettings,
  getActiveStepCount,
} from "./model";

export type SequencerAction =
  | {
      type: "toggle-step";
      drumId: DrumId;
      stepIndex: number;
    }
  | {
      type: "set-step";
      drumId: DrumId;
      stepIndex: number;
      active: boolean;
    }
  | {
      type: "clear-pattern";
    }
  | {
      type: "set-tempo";
      tempo: number;
    }
  | {
      type: "set-master-volume";
      volume: number;
    }
  | {
      type: "set-meter";
      meter: SequencerState["meter"];
    }
  | {
      type: "set-active-kit";
      kitId: string;
    }
  | {
      type: "set-lane-volume";
      drumId: DrumId;
      volume: number;
    }
  | {
      type: "set-lane-pitch";
      drumId: DrumId;
      pitch: number;
    }
  | {
      type: "set-lane-low";
      drumId: DrumId;
      low: number;
    }
  | {
      type: "set-lane-mid";
      drumId: DrumId;
      mid: number;
    }
  | {
      type: "set-lane-high";
      drumId: DrumId;
      high: number;
    }
  | {
      type: "set-lane-sample-cut";
      drumId: DrumId;
      sampleCut: number;
    }
  | {
      type: "set-lane-delay";
      drumId: DrumId;
      delay: number;
    }
  | {
      type: "set-lane-delay-feedback";
      drumId: DrumId;
      delayFeedback: number;
    }
  | {
      type: "set-lane-reverb";
      drumId: DrumId;
      reverb: number;
    }
  | {
      type: "set-lane-reverb-room-size";
      drumId: DrumId;
      reverbRoomSize: number;
    }
  | {
      type: "set-lane-distortion";
      drumId: DrumId;
      distortion: number;
    }
  | {
      type: "set-lane-distortion-type";
      drumId: DrumId;
      distortionType: LaneFxSettings["distortionType"];
    }
  | {
      type: "set-lane-drive-type";
      drumId: DrumId;
      driveType: LaneFxSettings["driveType"];
    }
  | {
      type: "set-lane-delay-time";
      drumId: DrumId;
      delayTime: LaneFxSettings["delayTime"];
    }
  | {
      type: "set-lane-delay-type";
      drumId: DrumId;
      delayType: LaneFxSettings["delayType"];
    }
  | {
      type: "set-lane-reverb-type";
      drumId: DrumId;
      reverbType: LaneFxSettings["reverbType"];
    }
  | {
      type: "reset-lane-fx";
      drumId: DrumId;
    }
  | {
      type: "toggle-lane-mute";
      drumId: DrumId;
    }
  | {
      type: "toggle-lane-solo";
      drumId: DrumId;
    }
  | {
      type: "set-session-name";
      name: string;
    }
  | {
      type: "select-saved-session";
      sessionId: string | null;
    }
  | {
      type: "save-session";
    }
  | {
      type: "load-selected-session";
    }
  | {
      type: "delete-selected-session";
    };

export function reducer(
  state: SequencerState,
  action: SequencerAction,
): SequencerState {
  switch (action.type) {
    case "toggle-step": {
      if (action.stepIndex < 0 || action.stepIndex >= getActiveStepCount(state.meter)) {
        return state;
      }

      const laneSteps = createLaneSteps(state.laneSteps);
      laneSteps[action.drumId][action.stepIndex] = !laneSteps[action.drumId][action.stepIndex];

      return {
        ...state,
        laneSteps,
      };
    }
    case "set-step": {
      if (action.stepIndex < 0 || action.stepIndex >= getActiveStepCount(state.meter)) {
        return state;
      }

      if (state.laneSteps[action.drumId][action.stepIndex] === action.active) {
        return state;
      }

      const laneSteps = createLaneSteps(state.laneSteps);
      laneSteps[action.drumId][action.stepIndex] = action.active;

      return {
        ...state,
        laneSteps,
      };
    }
    case "clear-pattern":
      return {
        ...state,
        laneSteps: createLaneSteps({
          kick: createEmptyLane(),
          snare: createEmptyLane(),
          hiHat: createEmptyLane(),
        }),
      };
    case "set-tempo":
      return {
        ...state,
        tempo: clampTempo(action.tempo),
      };
    case "set-master-volume":
      return {
        ...state,
        masterVolume: clampMasterVolume(action.volume),
      };
    case "set-meter":
      return {
        ...state,
        meter: action.meter,
      };
    case "set-active-kit":
      return {
        ...state,
        activeKitId: action.kitId,
      };
    case "set-lane-volume":
    case "set-lane-pitch":
    case "set-lane-low":
    case "set-lane-mid":
    case "set-lane-high":
    case "set-lane-sample-cut":
    case "set-lane-delay":
    case "set-lane-delay-feedback":
    case "set-lane-reverb":
    case "set-lane-reverb-room-size":
    case "set-lane-distortion":
    case "set-lane-distortion-type":
    case "set-lane-drive-type":
    case "set-lane-delay-time":
    case "set-lane-delay-type":
    case "set-lane-reverb-type":
    case "reset-lane-fx": {
      const laneFx = createLaneFxState(state.laneFx);
      const nextLaneFx = laneFx[action.drumId];

      if (action.type === "reset-lane-fx") {
        laneFx[action.drumId] = clampLaneFxSettings();
      } else {
        laneFx[action.drumId] = updateLaneFx(nextLaneFx, action);
      }

      return {
        ...state,
        laneFx,
      };
    }
    case "toggle-lane-mute":
      return {
        ...state,
        laneMix: {
          ...state.laneMix,
          [action.drumId]: {
            ...state.laneMix[action.drumId],
            muted: !state.laneMix[action.drumId].muted,
          },
        },
      };
    case "toggle-lane-solo":
      return {
        ...state,
        laneMix: {
          ...state.laneMix,
          [action.drumId]: {
            ...state.laneMix[action.drumId],
            soloed: !state.laneMix[action.drumId].soloed,
          },
        },
      };
    case "set-session-name":
      return {
        ...state,
        sessionName: action.name.slice(0, 48),
      };
    case "select-saved-session":
      return {
        ...state,
        selectedSessionId: action.sessionId,
      };
    case "save-session": {
      const savedSession = createSavedSession(state);
      const nextSavedSessions = [
        savedSession,
        ...state.savedSessions.filter((session) => session.id !== savedSession.id),
      ];

      return {
        ...state,
        sessionName: savedSession.name,
        selectedSessionId: savedSession.id,
        savedSessions: nextSavedSessions,
      };
    }
    case "load-selected-session": {
      const selectedSession = state.savedSessions.find(
        (session) => session.id === state.selectedSessionId,
      );

      return selectedSession ? applySavedSession(state, selectedSession) : state;
    }
    case "delete-selected-session": {
      if (!state.selectedSessionId) {
        return state;
      }

      return {
        ...state,
        selectedSessionId: null,
        savedSessions: state.savedSessions.filter(
          (session) => session.id !== state.selectedSessionId,
        ),
      };
    }
    default:
      return state;
  }
}

function updateLaneFx(
  laneFx: LaneFxSettings,
  action:
    | Extract<SequencerAction, { type: "set-lane-volume" }>
    | Extract<SequencerAction, { type: "set-lane-pitch" }>
    | Extract<SequencerAction, { type: "set-lane-low" }>
    | Extract<SequencerAction, { type: "set-lane-mid" }>
    | Extract<SequencerAction, { type: "set-lane-high" }>
    | Extract<SequencerAction, { type: "set-lane-sample-cut" }>
    | Extract<SequencerAction, { type: "set-lane-delay" }>
    | Extract<SequencerAction, { type: "set-lane-delay-feedback" }>
    | Extract<SequencerAction, { type: "set-lane-delay-time" }>
    | Extract<SequencerAction, { type: "set-lane-delay-type" }>
    | Extract<SequencerAction, { type: "set-lane-reverb" }>
    | Extract<SequencerAction, { type: "set-lane-reverb-room-size" }>
    | Extract<SequencerAction, { type: "set-lane-reverb-type" }>
    | Extract<SequencerAction, { type: "set-lane-distortion" }>
    | Extract<SequencerAction, { type: "set-lane-distortion-type" }>
    | Extract<SequencerAction, { type: "set-lane-drive-type" }>
): LaneFxSettings {
  switch (action.type) {
    case "set-lane-volume":
      return clampLaneFxSettings({
        ...laneFx,
        volume: action.volume,
      });
    case "set-lane-pitch":
      return clampLaneFxSettings({
        ...laneFx,
        pitch: action.pitch,
      });
    case "set-lane-low":
      return clampLaneFxSettings({
        ...laneFx,
        low: action.low,
      });
    case "set-lane-mid":
      return clampLaneFxSettings({
        ...laneFx,
        mid: action.mid,
      });
    case "set-lane-high":
      return clampLaneFxSettings({
        ...laneFx,
        high: action.high,
      });
    case "set-lane-sample-cut":
      return clampLaneFxSettings({
        ...laneFx,
        sampleCut: action.sampleCut,
      });
    case "set-lane-delay":
      return clampLaneFxSettings({
        ...laneFx,
        delay: action.delay,
      });
    case "set-lane-delay-feedback":
      return clampLaneFxSettings({
        ...laneFx,
        delayFeedback: action.delayFeedback,
      });
    case "set-lane-reverb":
      return clampLaneFxSettings({
        ...laneFx,
        reverb: action.reverb,
      });
    case "set-lane-reverb-room-size":
      return clampLaneFxSettings({
        ...laneFx,
        reverbRoomSize: action.reverbRoomSize,
      });
    case "set-lane-distortion":
      return clampLaneFxSettings({
        ...laneFx,
        distortion: action.distortion,
      });
    case "set-lane-distortion-type":
      return clampLaneFxSettings({
        ...laneFx,
        driveType: action.distortionType,
        distortionType: action.distortionType,
      });
    case "set-lane-drive-type":
      return clampLaneFxSettings({
        ...laneFx,
        driveType: action.driveType,
        distortionType: action.driveType,
      });
    case "set-lane-delay-time":
      return clampLaneFxSettings({
        ...laneFx,
        delayTime: action.delayTime,
      });
    case "set-lane-delay-type":
      return clampLaneFxSettings({
        ...laneFx,
        delayType: action.delayType,
      });
    case "set-lane-reverb-type":
      return clampLaneFxSettings({
        ...laneFx,
        reverbType: action.reverbType,
      });
  }

  throw new Error("Unhandled lane FX action");
}
