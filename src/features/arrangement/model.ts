import type {
  DrumId,
  LaneFxSettings,
  LaneFxState,
  LaneMixSettings,
  LaneMixState,
  LaneSteps,
  Meter,
  SequencerState,
} from "../sequencer/model";
import {
  FACTORY_KITS,
  STEP_COUNT,
  clampMasterVolume,
  clampTempo,
  createInitialState as createInitialSequencerState,
  createLaneFxState,
  createLaneMixState,
  createLaneSteps,
  getKitById,
  restoreState as restoreLegacySequencerState,
} from "../sequencer/model";

export const ARRANGEMENT_BAR_COUNT = STEP_COUNT;
export const ARRANGEMENT_STEP_COUNT = ARRANGEMENT_BAR_COUNT;
export const ARRANGEMENT_VIEWPORT_BAR_COUNT = 8;

export type ArrangementLaneId =
  | "drums"
  | "notes"
  | "juno"
  | "bass"
  | "sampler"
  | "looper"
  | "voice"
  | "toolkit";
export type ArrangementLaneKind = "audio" | "layout";
export type WorkstationView = "arrangement" | "drum-editor";

export interface ArrangementLaneDefinition {
  id: ArrangementLaneId;
  name: string;
  shortName: string;
  icon: string;
  color: string;
  description: string;
  kind: ArrangementLaneKind;
}

export interface LoopColorFamily {
  id: string;
  label: string;
  fill: string;
  border: string;
  text: string;
}

export interface ArrangementMixerSettings {
  level: number;
  balance: number;
  low: number;
  mid: number;
  high: number;
  compression: number;
  muted: boolean;
  soloed: boolean;
}

export type ArrangementMixerState = Record<ArrangementLaneId, ArrangementMixerSettings>;

export interface DrumLoop {
  id: string;
  name: string;
  familyIndex: number;
  familyRootLoopId: string;
  linkedFromLoopId: string | null;
  activeKitId: string;
  laneSteps: LaneSteps;
  laneFx: LaneFxState;
  laneMix: LaneMixState;
}

export interface ArrangementSelection {
  laneId: ArrangementLaneId;
  stepIndex: number;
}

export interface ArrangementClipboard {
  loopId: string;
  mode: "copy" | "move";
  sourceStepIndex: number;
}

export interface ArrangementState {
  view: WorkstationView;
  drumSteps: Array<string | null>;
  songNotes: string[];
  laneMixers: ArrangementMixerState;
  loops: Record<string, DrumLoop>;
  loopOrder: string[];
  nextLoopOrdinal: number;
  openLoopId: string | null;
  selectedCell: ArrangementSelection | null;
  clipboard: ArrangementClipboard | null;
}

export interface WorkstationState {
  tempo: number;
  masterVolume: number;
  masterBalance: number;
  metronomeVolume: number;
  meter: Meter;
  arrangement: ArrangementState;
}

export const ARRANGEMENT_LANE_DEFINITIONS: ArrangementLaneDefinition[] = [
  {
    id: "drums",
    name: "Drums",
    shortName: "DRM",
    icon: "◎",
    color: "#d95d39",
    description: "Classic groovebox lane for looped drum patterns.",
    kind: "audio",
  },
  {
    id: "notes",
    name: "Song Notes",
    shortName: "NOTE",
    icon: "✎",
    color: "#4d7ea8",
    description: "Part labels and arrangement notes for each bar.",
    kind: "layout",
  },
  {
    id: "juno",
    name: "Juno",
    shortName: "JNO",
    icon: "◈",
    color: "#7f6ab7",
    description: "Placeholder lane for a future synth voice.",
    kind: "layout",
  },
  {
    id: "bass",
    name: "Bass",
    shortName: "BAS",
    icon: "♩",
    color: "#3b8a73",
    description: "Placeholder lane for a future bass part.",
    kind: "layout",
  },
  {
    id: "sampler",
    name: "Sampler",
    shortName: "SMP",
    icon: "◫",
    color: "#cf9d2b",
    description: "Placeholder lane for future sample playback.",
    kind: "layout",
  },
  {
    id: "looper",
    name: "Looper",
    shortName: "LOP",
    icon: "↻",
    color: "#2f84a0",
    description: "Placeholder lane for looping sketches and captures.",
    kind: "layout",
  },
  {
    id: "voice",
    name: "Voice",
    shortName: "VOX",
    icon: "◌",
    color: "#bf6c90",
    description: "Placeholder lane for future voice capture and processing.",
    kind: "layout",
  },
  {
    id: "toolkit",
    name: "Toolkit",
    shortName: "TLK",
    icon: "☷",
    color: "#8a7f6a",
    description: "Placeholder lane for utility instruments and sketches.",
    kind: "layout",
  },
];

export const LOOP_COLOR_FAMILIES: LoopColorFamily[] = [
  {
    id: "sunset",
    label: "Sunset",
    fill: "#f6d2c5",
    border: "#d95d39",
    text: "#7d3928",
  },
  {
    id: "citrine",
    label: "Citrine",
    fill: "#f1e0b7",
    border: "#cf9d2b",
    text: "#715718",
  },
  {
    id: "mint",
    label: "Mint",
    fill: "#cfe8dc",
    border: "#3b8a73",
    text: "#24574a",
  },
  {
    id: "lagoon",
    label: "Lagoon",
    fill: "#c9e5ec",
    border: "#2f84a0",
    text: "#21586a",
  },
  {
    id: "violet",
    label: "Violet",
    fill: "#ddd5ef",
    border: "#7f6ab7",
    text: "#4e4175",
  },
  {
    id: "rose",
    label: "Rose",
    fill: "#efd3df",
    border: "#bf6c90",
    text: "#7a4059",
  },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function clampRange(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function clampMetronomeVolume(value: number): number {
  return clampRange(value, 0, 100);
}

function isMeter(value: unknown): value is Meter {
  return value === "4/4" || value === "3/4";
}

function createEmptySongNotes(candidate?: Array<string | null | undefined>): string[] {
  return Array.from({ length: ARRANGEMENT_BAR_COUNT }, (_, stepIndex) => {
    const nextValue = candidate?.[stepIndex];
    return typeof nextValue === "string" ? nextValue.slice(0, 32).trim() : "";
  });
}

export function createArrangementMixerSettings(
  candidate?: Partial<ArrangementMixerSettings> | null,
): ArrangementMixerSettings {
  return {
    level: clampRange(
      Number.isFinite(candidate?.level) ? Number(candidate?.level) : 100,
      0,
      150,
    ),
    balance: clampRange(
      Number.isFinite(candidate?.balance) ? Number(candidate?.balance) : 0,
      -100,
      100,
    ),
    low: clampRange(Number.isFinite(candidate?.low) ? Number(candidate?.low) : 0, -12, 12),
    mid: clampRange(Number.isFinite(candidate?.mid) ? Number(candidate?.mid) : 0, -12, 12),
    high: clampRange(Number.isFinite(candidate?.high) ? Number(candidate?.high) : 0, -12, 12),
    compression: clampRange(
      Number.isFinite(candidate?.compression) ? Number(candidate?.compression) : 0,
      0,
      100,
    ),
    muted: typeof candidate?.muted === "boolean" ? candidate.muted : false,
    soloed: typeof candidate?.soloed === "boolean" ? candidate.soloed : false,
  };
}

export function createArrangementMixerState(
  candidate?: Partial<Record<ArrangementLaneId, Partial<ArrangementMixerSettings>>> | null,
): ArrangementMixerState {
  return Object.fromEntries(
    ARRANGEMENT_LANE_DEFINITIONS.map((lane) => [lane.id, createArrangementMixerSettings(candidate?.[lane.id])]),
  ) as ArrangementMixerState;
}

function createLoopId(loopOrdinal: number): string {
  return `loop-${loopOrdinal}`;
}

function createLoopName(loopOrdinal: number): string {
  return `Loop ${loopOrdinal}`;
}

function normalizeLoopFamilyIndex(familyIndex: number): number {
  return ((Math.round(familyIndex) % LOOP_COLOR_FAMILIES.length) + LOOP_COLOR_FAMILIES.length) % LOOP_COLOR_FAMILIES.length;
}

function getNextLoopFamilyIndex(familyIndex: number): number {
  return normalizeLoopFamilyIndex(familyIndex + 1);
}

export function getDrumLoopFamilyRootId(loop: Pick<DrumLoop, "id" | "familyRootLoopId">): string {
  return typeof loop.familyRootLoopId === "string" && loop.familyRootLoopId
    ? loop.familyRootLoopId
    : loop.id;
}

export function isLinkedDrumLoop(loop: Pick<DrumLoop, "id" | "familyRootLoopId">): boolean {
  return getDrumLoopFamilyRootId(loop) !== loop.id;
}

export function createDrumLoop(
  loopOrdinal: number,
  candidate?: Partial<DrumLoop> | null,
): DrumLoop {
  const familyIndex =
    Number.isFinite(candidate?.familyIndex) && candidate?.familyIndex !== undefined
      ? Number(candidate.familyIndex)
      : (loopOrdinal - 1) % LOOP_COLOR_FAMILIES.length;

  const kitId =
    typeof candidate?.activeKitId === "string" && getKitById(candidate.activeKitId)
      ? candidate.activeKitId
      : FACTORY_KITS[0].id;

  return {
    id:
      typeof candidate?.id === "string" && candidate.id
        ? candidate.id
        : createLoopId(loopOrdinal),
    name:
      typeof candidate?.name === "string" && candidate.name.trim()
        ? candidate.name.trim().slice(0, 32)
        : createLoopName(loopOrdinal),
    familyIndex: normalizeLoopFamilyIndex(familyIndex),
    familyRootLoopId:
      typeof candidate?.familyRootLoopId === "string" && candidate.familyRootLoopId.trim()
        ? candidate.familyRootLoopId.trim()
        : typeof candidate?.linkedFromLoopId === "string" && candidate.linkedFromLoopId.trim()
          ? candidate.linkedFromLoopId.trim()
          : typeof candidate?.id === "string" && candidate.id
            ? candidate.id
            : createLoopId(loopOrdinal),
    linkedFromLoopId:
      typeof candidate?.linkedFromLoopId === "string" && candidate.linkedFromLoopId.trim()
        ? candidate.linkedFromLoopId.trim()
        : null,
    activeKitId: kitId,
    laneSteps: createLaneSteps(candidate?.laneSteps),
    laneFx: createLaneFxState(candidate?.laneFx),
    laneMix: createLaneMixState(candidate?.laneMix),
  };
}

export function createLinkedDrumLoop(
  loopOrdinal: number,
  sourceLoop: DrumLoop,
  candidate?: Partial<DrumLoop> | null,
): DrumLoop {
  return createDrumLoop(loopOrdinal, {
    ...sourceLoop,
    ...candidate,
    id:
      typeof candidate?.id === "string" && candidate.id
        ? candidate.id
        : createLoopId(loopOrdinal),
    name:
      typeof candidate?.name === "string" && candidate.name.trim()
        ? candidate.name.trim().slice(0, 32)
        : sourceLoop.name,
    familyIndex: sourceLoop.familyIndex,
    familyRootLoopId: getDrumLoopFamilyRootId(sourceLoop),
    linkedFromLoopId: sourceLoop.id,
    activeKitId: sourceLoop.activeKitId,
    laneSteps: sourceLoop.laneSteps,
    laneFx: sourceLoop.laneFx,
    laneMix: sourceLoop.laneMix,
  });
}

export function detachLinkedDrumLoop(
  sourceLoop: DrumLoop,
  candidate?: Partial<DrumLoop> | null,
): DrumLoop {
  return createDrumLoop(1, {
    ...sourceLoop,
    ...candidate,
    id:
      typeof candidate?.id === "string" && candidate.id
        ? candidate.id
        : sourceLoop.id,
    name:
      typeof candidate?.name === "string" && candidate.name.trim()
        ? candidate.name.trim().slice(0, 32)
        : sourceLoop.name,
    familyIndex:
      typeof candidate?.familyIndex === "number"
        ? candidate.familyIndex
        : getNextLoopFamilyIndex(sourceLoop.familyIndex),
    familyRootLoopId:
      typeof candidate?.familyRootLoopId === "string" && candidate.familyRootLoopId.trim()
        ? candidate.familyRootLoopId.trim()
        : sourceLoop.id,
    linkedFromLoopId: null,
    activeKitId: sourceLoop.activeKitId,
    laneSteps: sourceLoop.laneSteps,
    laneFx: sourceLoop.laneFx,
    laneMix: sourceLoop.laneMix,
  });
}

export function cloneDrumLoop(loop: DrumLoop): DrumLoop {
  return createDrumLoop(1, loop);
}

export function createEmptyDrumSteps(
  candidate?: Array<string | null | undefined>,
): Array<string | null> {
  return Array.from({ length: ARRANGEMENT_BAR_COUNT }, (_, stepIndex) => {
    const nextValue = candidate?.[stepIndex];
    return typeof nextValue === "string" && nextValue ? nextValue : null;
  });
}

export function getLoopColorFamily(familyIndex: number): LoopColorFamily {
  const normalizedIndex =
    ((Math.round(familyIndex) % LOOP_COLOR_FAMILIES.length) + LOOP_COLOR_FAMILIES.length) %
    LOOP_COLOR_FAMILIES.length;
  return LOOP_COLOR_FAMILIES[normalizedIndex];
}

export function createInitialArrangementState(): ArrangementState {
  const importedLoop = createDrumLoop(1, {
    id: createLoopId(1),
    name: "Loop 1",
    activeKitId: FACTORY_KITS[0].id,
    laneSteps: createInitialSequencerState().laneSteps,
  });

  return {
    view: "arrangement",
    drumSteps: createEmptyDrumSteps([importedLoop.id]),
    songNotes: createEmptySongNotes(),
    laneMixers: createArrangementMixerState(),
    loops: {
      [importedLoop.id]: importedLoop,
    },
    loopOrder: [importedLoop.id],
    nextLoopOrdinal: 2,
    openLoopId: importedLoop.id,
    selectedCell: {
      laneId: "drums",
      stepIndex: 0,
    },
    clipboard: null,
  };
}

export function createInitialWorkstationState(): WorkstationState {
  const defaults = createInitialSequencerState();

  return {
    tempo: defaults.tempo,
    masterVolume: defaults.masterVolume,
    masterBalance: 0,
    metronomeVolume: 56,
    meter: defaults.meter,
    arrangement: createInitialArrangementState(),
  };
}

export function createDrumLoopFromSequencerState(
  loopOrdinal: number,
  sequencerState: Pick<
    SequencerState,
    "activeKitId" | "laneSteps" | "laneFx" | "laneMix"
  >,
  name?: string,
): DrumLoop {
  return createDrumLoop(loopOrdinal, {
    activeKitId: sequencerState.activeKitId,
    familyIndex: loopOrdinal - 1,
    laneSteps: sequencerState.laneSteps,
    laneFx: sequencerState.laneFx,
    laneMix: sequencerState.laneMix,
    name,
  });
}

export function createSequencerStateFromDrumLoop(
  workstation: WorkstationState,
  loop: DrumLoop,
): SequencerState {
  return {
    tempo: workstation.tempo,
    masterVolume: workstation.masterVolume,
    meter: workstation.meter,
    activeKitId: loop.activeKitId,
    laneSteps: createLaneSteps(loop.laneSteps),
    laneFx: createLaneFxState(loop.laneFx),
    laneMix: createLaneMixState(loop.laneMix),
    sessionName: loop.name,
    selectedSessionId: null,
    savedSessions: [],
  };
}

function restoreLoopOrder(candidate: unknown): string[] {
  if (!Array.isArray(candidate)) {
    return [];
  }

  return candidate.filter((value): value is string => typeof value === "string" && value.length > 0);
}

function restoreDrumLoop(candidate: unknown, fallbackOrdinal: number): DrumLoop | null {
  if (!isRecord(candidate)) {
    return null;
  }

  return createDrumLoop(fallbackOrdinal, {
    id: typeof candidate.id === "string" ? candidate.id : undefined,
    name: typeof candidate.name === "string" ? candidate.name : undefined,
    familyIndex: typeof candidate.familyIndex === "number" ? candidate.familyIndex : undefined,
    familyRootLoopId:
      typeof candidate.familyRootLoopId === "string" ? candidate.familyRootLoopId : undefined,
    linkedFromLoopId:
      typeof candidate.linkedFromLoopId === "string" ? candidate.linkedFromLoopId : undefined,
    activeKitId: typeof candidate.activeKitId === "string" ? candidate.activeKitId : undefined,
    laneSteps: isRecord(candidate.laneSteps) ? (candidate.laneSteps as LaneSteps) : undefined,
    laneFx: isRecord(candidate.laneFx) ? (candidate.laneFx as LaneFxState) : undefined,
    laneMix: isRecord(candidate.laneMix) ? (candidate.laneMix as LaneMixState) : undefined,
  });
}

function restoreArrangementState(candidate: unknown): ArrangementState {
  const defaults = createInitialArrangementState();
  if (!isRecord(candidate)) {
    return defaults;
  }

  const loopEntries = isRecord(candidate.loops)
    ? Object.values(candidate.loops)
        .map((loopCandidate, loopIndex) => restoreDrumLoop(loopCandidate, loopIndex + 1))
        .filter((loop): loop is DrumLoop => loop !== null)
    : [];

  const loops = Object.fromEntries(loopEntries.map((loop) => [loop.id, loop])) as Record<string, DrumLoop>;
  const loopOrder = restoreLoopOrder(candidate.loopOrder).filter((loopId) => loops[loopId]);
  const normalizedLoopOrder = loopOrder.length > 0 ? loopOrder : Object.keys(loops);
  const preferredKitId =
    (typeof candidate.openLoopId === "string" && loops[candidate.openLoopId]?.activeKitId) ||
    loops[normalizedLoopOrder[0]]?.activeKitId ||
    FACTORY_KITS[0].id;
  const normalizedLoops = Object.keys(loops).length
    ? Object.fromEntries(
        Object.entries(loops).map(([loopId, loop]) => [
          loopId,
          createDrumLoop(1, {
            ...loop,
            activeKitId: preferredKitId,
          }),
        ]),
      ) as Record<string, DrumLoop>
    : loops;
  const drumSteps = createEmptyDrumSteps(
    Array.isArray(candidate.drumSteps) ? (candidate.drumSteps as Array<string | null>) : undefined,
  ).map((loopId) => (loopId && normalizedLoops[loopId] ? loopId : null));
  const selectedCellCandidate = isRecord(candidate.selectedCell) ? candidate.selectedCell : null;
  const selectedCell: ArrangementSelection | null =
    selectedCellCandidate &&
    ARRANGEMENT_LANE_DEFINITIONS.some((lane) => lane.id === selectedCellCandidate.laneId) &&
    typeof selectedCellCandidate.stepIndex === "number"
      ? {
          laneId: selectedCellCandidate.laneId as ArrangementLaneId,
          stepIndex: clampRange(selectedCellCandidate.stepIndex, 0, ARRANGEMENT_STEP_COUNT - 1),
        }
      : defaults.selectedCell;
  const clipboard: ArrangementClipboard | null =
    isRecord(candidate.clipboard) &&
    typeof candidate.clipboard.loopId === "string" &&
    loops[candidate.clipboard.loopId] &&
    (candidate.clipboard.mode === "copy" || candidate.clipboard.mode === "move") &&
    typeof candidate.clipboard.sourceStepIndex === "number"
      ? {
          loopId: candidate.clipboard.loopId,
          mode: candidate.clipboard.mode,
          sourceStepIndex: clampRange(
            candidate.clipboard.sourceStepIndex,
            0,
            ARRANGEMENT_STEP_COUNT - 1,
          ),
        }
      : null;

  return {
    view: candidate.view === "drum-editor" ? "drum-editor" : "arrangement",
    drumSteps:
      drumSteps.some((loopId) => loopId !== null) || normalizedLoopOrder.length > 0
        ? drumSteps
        : defaults.drumSteps,
    songNotes: createEmptySongNotes(
      Array.isArray(candidate.songNotes) ? (candidate.songNotes as Array<string | null>) : undefined,
    ),
    laneMixers: createArrangementMixerState(
      isRecord(candidate.laneMixers)
        ? (candidate.laneMixers as Partial<Record<ArrangementLaneId, Partial<ArrangementMixerSettings>>>)
        : undefined,
    ),
    loops: Object.keys(normalizedLoops).length > 0 ? normalizedLoops : defaults.loops,
    loopOrder: normalizedLoopOrder.length > 0 ? normalizedLoopOrder : defaults.loopOrder,
    nextLoopOrdinal: Math.max(
      typeof candidate.nextLoopOrdinal === "number" ? Math.round(candidate.nextLoopOrdinal) : 1,
      (normalizedLoopOrder.length > 0 ? normalizedLoopOrder.length : defaults.loopOrder.length) + 1,
    ),
    openLoopId:
      typeof candidate.openLoopId === "string" && loops[candidate.openLoopId]
        ? candidate.openLoopId
        : defaults.openLoopId,
    selectedCell,
    clipboard,
  };
}

function isWorkstationStateCandidate(candidate: unknown): candidate is Record<string, unknown> {
  return isRecord(candidate) && isRecord(candidate.arrangement);
}

export function restoreWorkstationState(candidate: unknown): WorkstationState {
  const defaults = createInitialWorkstationState();

  if (isWorkstationStateCandidate(candidate)) {
    return {
      tempo: clampTempo(typeof candidate.tempo === "number" ? candidate.tempo : defaults.tempo),
      masterVolume: clampMasterVolume(
        typeof candidate.masterVolume === "number" ? candidate.masterVolume : defaults.masterVolume,
      ),
      masterBalance: clampRange(
        typeof candidate.masterBalance === "number" ? candidate.masterBalance : defaults.masterBalance,
        -100,
        100,
      ),
      metronomeVolume: clampMetronomeVolume(
        typeof candidate.metronomeVolume === "number"
          ? candidate.metronomeVolume
          : defaults.metronomeVolume,
      ),
      meter: isMeter(candidate.meter) ? candidate.meter : defaults.meter,
      arrangement: restoreArrangementState(candidate.arrangement),
    };
  }

  const legacyState = restoreLegacySequencerState(candidate);
  const initial = createInitialWorkstationState();
  const importedLoop = createDrumLoopFromSequencerState(1, legacyState, "Imported Loop");

  return {
    tempo: legacyState.tempo,
    masterVolume: legacyState.masterVolume,
    masterBalance: 0,
    metronomeVolume: initial.metronomeVolume,
    meter: legacyState.meter,
    arrangement: {
      ...initial.arrangement,
      drumSteps: createEmptyDrumSteps([importedLoop.id]),
      loops: {
        [importedLoop.id]: importedLoop,
      },
      loopOrder: [importedLoop.id],
      nextLoopOrdinal: 2,
      openLoopId: importedLoop.id,
      selectedCell: {
        laneId: "drums",
        stepIndex: 0,
      },
    },
  };
}

export function getOpenDrumLoop(state: WorkstationState): DrumLoop | null {
  const openLoopId = state.arrangement.openLoopId;
  return openLoopId ? state.arrangement.loops[openLoopId] ?? null : null;
}

export function getWorkstationDrumKitId(state: Pick<WorkstationState, "arrangement">): string {
  const openLoopId = state.arrangement.openLoopId;
  if (openLoopId && state.arrangement.loops[openLoopId]) {
    return state.arrangement.loops[openLoopId].activeKitId;
  }

  const firstLoopId = state.arrangement.loopOrder[0];
  if (firstLoopId && state.arrangement.loops[firstLoopId]) {
    return state.arrangement.loops[firstLoopId].activeKitId;
  }

  const firstLoop = Object.values(state.arrangement.loops)[0];
  return firstLoop?.activeKitId ?? FACTORY_KITS[0].id;
}

export function getLoopIdAtStep(
  state: Pick<WorkstationState, "arrangement">,
  stepIndex: number,
): string | null {
  return state.arrangement.drumSteps[stepIndex] ?? null;
}

export function getDrumLaneReferenceCount(
  arrangement: ArrangementState,
  loopId: string,
): number {
  return arrangement.drumSteps.filter((candidate) => candidate === loopId).length;
}

export function getSelectedDrumStepIndex(state: Pick<WorkstationState, "arrangement">): number | null {
  return state.arrangement.selectedCell?.laneId === "drums"
    ? state.arrangement.selectedCell.stepIndex
    : null;
}

export function getArrangementLaneDefinition(
  laneId: ArrangementLaneId,
): ArrangementLaneDefinition {
  return ARRANGEMENT_LANE_DEFINITIONS.find((lane) => lane.id === laneId) ?? ARRANGEMENT_LANE_DEFINITIONS[0];
}

export function applyDrumLoopToSequencerState(
  loop: DrumLoop,
  sequencerState: SequencerState,
): DrumLoop {
  return createDrumLoop(1, {
    ...loop,
    activeKitId: sequencerState.activeKitId,
    laneSteps: sequencerState.laneSteps,
    laneFx: sequencerState.laneFx,
    laneMix: sequencerState.laneMix,
    name: loop.name,
    familyIndex: loop.familyIndex,
    familyRootLoopId: loop.familyRootLoopId,
    linkedFromLoopId: loop.linkedFromLoopId,
    id: loop.id,
  });
}

export function formatArrangementStepLabel(stepIndex: number): string {
  return `Bar ${stepIndex + 1}`;
}

export function getLoopReferenceName(state: WorkstationState, stepIndex: number): string | null {
  const loopId = state.arrangement.drumSteps[stepIndex];
  if (!loopId) {
    return null;
  }

  return state.arrangement.loops[loopId]?.name ?? null;
}

export function getLoopFamilyAtStep(
  state: WorkstationState,
  stepIndex: number,
): LoopColorFamily | null {
  const loopId = state.arrangement.drumSteps[stepIndex];
  if (!loopId) {
    return null;
  }

  const loop = state.arrangement.loops[loopId];
  return loop ? getLoopColorFamily(loop.familyIndex) : null;
}

export function isAudioArrangementLane(laneId: ArrangementLaneId): boolean {
  return getArrangementLaneDefinition(laneId).kind === "audio";
}

export function getArrangementAudioLaneIds(): ArrangementLaneId[] {
  return ARRANGEMENT_LANE_DEFINITIONS.filter((lane) => lane.kind === "audio").map(
    (lane) => lane.id,
  );
}

export function getArrangementSoloState(laneMixers: ArrangementMixerState): boolean {
  return getArrangementAudioLaneIds().some((laneId) => laneMixers[laneId].soloed);
}

export function isArrangementLaneAudible(
  laneId: ArrangementLaneId,
  laneMixers: ArrangementMixerState,
): boolean {
  if (!isAudioArrangementLane(laneId)) {
    return false;
  }

  const hasSoloLane = getArrangementSoloState(laneMixers);
  return hasSoloLane ? laneMixers[laneId].soloed : !laneMixers[laneId].muted;
}

export function getLoopIdsInUse(arrangement: ArrangementState): string[] {
  return arrangement.drumSteps.filter((loopId): loopId is string => typeof loopId === "string");
}

export function isDrumLoopActionable(
  state: WorkstationState,
  stepIndex: number | null,
): boolean {
  return typeof stepIndex === "number" && Boolean(state.arrangement.drumSteps[stepIndex]);
}
