export const STEP_COUNT = 16;
export const MIN_TEMPO = 60;
export const MAX_TEMPO = 180;
export const DEFAULT_SESSION_NAME = "Pocket Loop";

export type DrumId = "kick" | "snare" | "hiHat";
export type Meter = "4/4" | "3/4";
export type DriveType = "warm" | "crunch" | "fuzz";
export type DistortionType = DriveType;
export type DelayType = "tight" | "tape" | "dub";
export type ReverbType = "room" | "plate" | "hall";
export type DelayTime = "1/16" | "1/8" | "3/16";
export type LaneSteps = Record<DrumId, boolean[]>;

export interface DrumDefinition {
  id: DrumId;
  name: string;
  shortName: string;
  icon: string;
  color: string;
}

export interface KitSample {
  drumId: DrumId;
  label: string;
  url: string;
  source: string;
  license: string;
  attribution: string;
}

export interface Kit {
  id: string;
  name: string;
  vibe: "acoustic" | "electronic";
  description: string;
  samples: Record<DrumId, KitSample>;
  sourcePack: string;
  license: string;
}

export interface LaneFxSettings {
  volume: number;
  pitch: number;
  low: number;
  mid: number;
  high: number;
  sampleCut: number;
  delay: number;
  delayFeedback: number;
  delayTime: DelayTime;
  delayType: DelayType;
  reverb: number;
  reverbRoomSize: number;
  reverbType: ReverbType;
  distortion: number;
  driveType: DriveType;
  distortionType: DistortionType;
}

export type LaneFxState = Record<DrumId, LaneFxSettings>;

export interface LaneMixSettings {
  muted: boolean;
  soloed: boolean;
}

export type LaneMixState = Record<DrumId, LaneMixSettings>;

export interface SavedSession {
  id: string;
  name: string;
  tempo: number;
  masterVolume: number;
  meter: Meter;
  kitId: string;
  laneSteps: LaneSteps;
  laneFx: LaneFxState;
  laneMix: LaneMixState;
  savedAt: string;
}

export interface SequencerState {
  tempo: number;
  masterVolume: number;
  meter: Meter;
  activeKitId: string;
  laneSteps: LaneSteps;
  laneFx: LaneFxState;
  laneMix: LaneMixState;
  sessionName: string;
  selectedSessionId: string | null;
  savedSessions: SavedSession[];
}

const DEFAULT_DELAY_TIME: DelayTime = "1/8";
const DEFAULT_DELAY_TYPE: DelayType = "tight";
const DEFAULT_REVERB_TYPE: ReverbType = "room";
const DEFAULT_DRIVE_TYPE: DriveType = "warm";

export const DRUM_DEFINITIONS: DrumDefinition[] = [
  {
    id: "kick",
    name: "Kick",
    shortName: "K",
    icon: "◎",
    color: "#d95d39",
  },
  {
    id: "snare",
    name: "Snare",
    shortName: "S",
    icon: "◌",
    color: "#e76f51",
  },
  {
    id: "hiHat",
    name: "Hi-Hat",
    shortName: "H",
    icon: "∷",
    color: "#d1a037",
  },
];

export const DRUM_IDS = DRUM_DEFINITIONS.map((definition) => definition.id) as DrumId[];

const FACTORY_SOURCE = "Sample Pi / Sonic Pi public-domain one-shots";
const FACTORY_LICENSE = "CC0 / Public Domain";

export const FACTORY_KITS: Kit[] = [
  {
    id: "kit-acoustic-room",
    name: "Loft Acoustic",
    vibe: "acoustic",
    description: "Dry acoustic room kit with quick attack and light cymbal air.",
    sourcePack: FACTORY_SOURCE,
    license: FACTORY_LICENSE,
    samples: {
      kick: {
        drumId: "kick",
        label: "Bass Hard",
        url: "/samples/acoustic/kick.wav",
        source: FACTORY_SOURCE,
        license: FACTORY_LICENSE,
        attribution: "Sample Pi README credits Freesound contributors",
      },
      snare: {
        drumId: "snare",
        label: "Snare Hard",
        url: "/samples/acoustic/snare.wav",
        source: FACTORY_SOURCE,
        license: FACTORY_LICENSE,
        attribution: "Sample Pi README credits Freesound contributors",
      },
      hiHat: {
        drumId: "hiHat",
        label: "Closed Cymbal",
        url: "/samples/acoustic/closed-hat.wav",
        source: FACTORY_SOURCE,
        license: FACTORY_LICENSE,
        attribution: "Sample Pi README credits Freesound contributors",
      },
    },
  },
  {
    id: "kit-electronic-neon",
    name: "Neon Circuit",
    vibe: "electronic",
    description: "808-weighted electronic kit with sharper top-end and synthetic body.",
    sourcePack: FACTORY_SOURCE,
    license: FACTORY_LICENSE,
    samples: {
      kick: {
        drumId: "kick",
        label: "808 Kick",
        url: "/samples/electronic/kick.wav",
        source: FACTORY_SOURCE,
        license: FACTORY_LICENSE,
        attribution: "Sample Pi README credits Freesound contributors",
      },
      snare: {
        drumId: "snare",
        label: "Elec Snare",
        url: "/samples/electronic/snare.wav",
        source: FACTORY_SOURCE,
        license: FACTORY_LICENSE,
        attribution: "Sample Pi README credits Freesound contributors",
      },
      hiHat: {
        drumId: "hiHat",
        label: "Tick Hat",
        url: "/samples/electronic/closed-hat.wav",
        source: FACTORY_SOURCE,
        license: FACTORY_LICENSE,
        attribution: "Sample Pi README credits Freesound contributors",
      },
    },
  },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function clampRange(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

function isMeter(value: unknown): value is Meter {
  return value === "4/4" || value === "3/4";
}

export function isDelayTime(value: unknown): value is DelayTime {
  return value === "1/16" || value === "1/8" || value === "3/16";
}

export function isDelayType(value: unknown): value is DelayType {
  return value === "tight" || value === "tape" || value === "dub";
}

export function isReverbType(value: unknown): value is ReverbType {
  return value === "room" || value === "plate" || value === "hall";
}

export function isDriveType(value: unknown): value is DriveType {
  return value === "warm" || value === "crunch" || value === "fuzz";
}

export function isDistortionType(value: unknown): value is DistortionType {
  return isDriveType(value);
}

function normalizeDelayType(value: unknown): DelayType | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.toLowerCase();
  return isDelayType(normalized) ? normalized : null;
}

function normalizeReverbType(value: unknown): ReverbType | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.toLowerCase();
  return isReverbType(normalized) ? normalized : null;
}

function normalizeDriveType(value: unknown): DriveType | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.toLowerCase();
  return isDriveType(normalized) ? normalized : null;
}

export function createEmptyLane(): boolean[] {
  return Array.from({ length: STEP_COUNT }, () => false);
}

export function createLaneSteps(
  candidate?: Partial<Record<DrumId, Array<boolean | null | undefined>>> | LaneSteps | null,
): LaneSteps {
  return {
    kick: createLane(candidate?.kick),
    snare: createLane(candidate?.snare),
    hiHat: createLane(candidate?.hiHat),
  };
}

function createLane(candidate?: Array<boolean | null | undefined>): boolean[] {
  return Array.from({ length: STEP_COUNT }, (_, stepIndex) => Boolean(candidate?.[stepIndex]));
}

export function clampTempo(tempo: number): number {
  return clampRange(Number.isFinite(tempo) ? tempo : 118, MIN_TEMPO, MAX_TEMPO);
}

export function clampMasterVolume(volume: number): number {
  return clampRange(Number.isFinite(volume) ? volume : 100, 0, 150);
}

export function getActiveStepCount(meter: Meter): number {
  return meter === "3/4" ? 12 : STEP_COUNT;
}

export function createDefaultLaneFxSettings(): LaneFxSettings {
  return {
    volume: 100,
    pitch: 0,
    low: 0,
    mid: 0,
    high: 0,
    sampleCut: 100,
    delay: 0,
    delayFeedback: 35,
    delayTime: DEFAULT_DELAY_TIME,
    delayType: DEFAULT_DELAY_TYPE,
    reverb: 0,
    reverbRoomSize: 45,
    reverbType: DEFAULT_REVERB_TYPE,
    distortion: 0,
    driveType: DEFAULT_DRIVE_TYPE,
    distortionType: DEFAULT_DRIVE_TYPE,
  };
}

export function clampLaneFxSettings(candidate?: Partial<LaneFxSettings> | null): LaneFxSettings {
  const defaults = createDefaultLaneFxSettings();
  const driveType =
    normalizeDriveType(candidate?.driveType) ??
    normalizeDriveType(candidate?.distortionType) ??
    defaults.driveType;

  return {
    volume: clampRange(
      Number.isFinite(candidate?.volume) ? Number(candidate?.volume) : defaults.volume,
      0,
      150,
    ),
    pitch: clampRange(
      Number.isFinite(candidate?.pitch) ? Number(candidate?.pitch) : defaults.pitch,
      -12,
      12,
    ),
    low: clampRange(
      Number.isFinite(candidate?.low) ? Number(candidate?.low) : defaults.low,
      -12,
      12,
    ),
    mid: clampRange(
      Number.isFinite(candidate?.mid) ? Number(candidate?.mid) : defaults.mid,
      -12,
      12,
    ),
    high: clampRange(
      Number.isFinite(candidate?.high) ? Number(candidate?.high) : defaults.high,
      -12,
      12,
    ),
    sampleCut: clampRange(
      Number.isFinite(candidate?.sampleCut) ? Number(candidate?.sampleCut) : defaults.sampleCut,
      0,
      100,
    ),
    delay: clampRange(
      Number.isFinite(candidate?.delay) ? Number(candidate?.delay) : defaults.delay,
      0,
      100,
    ),
    delayFeedback: clampRange(
      Number.isFinite(candidate?.delayFeedback)
        ? Number(candidate?.delayFeedback)
        : defaults.delayFeedback,
      0,
      100,
    ),
    delayTime: isDelayTime(candidate?.delayTime) ? candidate.delayTime : defaults.delayTime,
    delayType: normalizeDelayType(candidate?.delayType) ?? defaults.delayType,
    reverb: clampRange(
      Number.isFinite(candidate?.reverb) ? Number(candidate?.reverb) : defaults.reverb,
      0,
      100,
    ),
    reverbRoomSize: clampRange(
      Number.isFinite(candidate?.reverbRoomSize)
        ? Number(candidate?.reverbRoomSize)
        : defaults.reverbRoomSize,
      0,
      100,
    ),
    reverbType: normalizeReverbType(candidate?.reverbType) ?? defaults.reverbType,
    distortion: clampRange(
      Number.isFinite(candidate?.distortion) ? Number(candidate?.distortion) : defaults.distortion,
      0,
      100,
    ),
    driveType,
    distortionType: driveType,
  };
}

export function createLaneFxState(
  candidate?: Partial<Record<DrumId, Partial<LaneFxSettings>>> | LaneFxState | null,
): LaneFxState {
  return {
    kick: clampLaneFxSettings(candidate?.kick),
    snare: clampLaneFxSettings(candidate?.snare),
    hiHat: clampLaneFxSettings(candidate?.hiHat),
  };
}

export function createDefaultLaneMixSettings(): LaneMixSettings {
  return {
    muted: false,
    soloed: false,
  };
}

function clampLaneMixSettings(candidate?: Partial<LaneMixSettings> | null): LaneMixSettings {
  const defaults = createDefaultLaneMixSettings();

  return {
    muted: typeof candidate?.muted === "boolean" ? candidate.muted : defaults.muted,
    soloed: typeof candidate?.soloed === "boolean" ? candidate.soloed : defaults.soloed,
  };
}

export function createLaneMixState(
  candidate?: Partial<Record<DrumId, Partial<LaneMixSettings>>> | LaneMixState | null,
): LaneMixState {
  return {
    kick: clampLaneMixSettings(candidate?.kick),
    snare: clampLaneMixSettings(candidate?.snare),
    hiHat: clampLaneMixSettings(candidate?.hiHat),
  };
}

export function getKitById(kitId: string): Kit | undefined {
  return FACTORY_KITS.find((kit) => kit.id === kitId);
}

function createInitialLaneSteps(): LaneSteps {
  return createLaneSteps({
    kick: [
      true,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
    ],
    snare: [
      false,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      true,
      false,
      false,
      false,
    ],
    hiHat: [
      true,
      false,
      true,
      false,
      true,
      false,
      true,
      false,
      true,
      false,
      true,
      false,
      true,
      false,
      true,
      false,
    ],
  });
}

export function createInitialState(): SequencerState {
  return {
    tempo: 118,
    masterVolume: 100,
    meter: "4/4",
    activeKitId: FACTORY_KITS[0].id,
    laneSteps: createInitialLaneSteps(),
    laneFx: createLaneFxState(),
    laneMix: createLaneMixState(),
    sessionName: DEFAULT_SESSION_NAME,
    selectedSessionId: null,
    savedSessions: [],
  };
}

function sanitizeSessionName(name: unknown): string {
  if (typeof name !== "string") {
    return DEFAULT_SESSION_NAME;
  }

  const trimmed = name.trim().slice(0, 48);
  return trimmed || DEFAULT_SESSION_NAME;
}

function createSessionId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || "session";
}

export function createSavedSession(state: SequencerState): SavedSession {
  const name = sanitizeSessionName(state.sessionName);

  return {
    id: createSessionId(name),
    name,
    tempo: state.tempo,
    masterVolume: state.masterVolume,
    meter: state.meter,
    kitId: getKitById(state.activeKitId)?.id ?? FACTORY_KITS[0].id,
    laneSteps: createLaneSteps(state.laneSteps),
    laneFx: createLaneFxState(state.laneFx),
    laneMix: createLaneMixState(state.laneMix),
    savedAt: new Date().toISOString(),
  };
}

export function applySavedSession(
  state: SequencerState,
  savedSession: SavedSession,
): SequencerState {
  return {
    ...state,
    tempo: clampTempo(savedSession.tempo),
    masterVolume: clampMasterVolume(savedSession.masterVolume),
    meter: savedSession.meter,
    activeKitId: getKitById(savedSession.kitId)?.id ?? FACTORY_KITS[0].id,
    laneSteps: createLaneSteps(savedSession.laneSteps),
    laneFx: createLaneFxState(savedSession.laneFx),
    laneMix: createLaneMixState(savedSession.laneMix),
    sessionName: savedSession.name,
    selectedSessionId: savedSession.id,
  };
}

function restoreSavedSession(candidate: unknown): SavedSession | null {
  if (!isRecord(candidate)) {
    return null;
  }

  const name = sanitizeSessionName(candidate.name);
  const id = typeof candidate.id === "string" && candidate.id ? candidate.id : createSessionId(name);

  return {
    id,
    name,
    tempo: clampTempo(typeof candidate.tempo === "number" ? candidate.tempo : 118),
    masterVolume: clampMasterVolume(
      typeof candidate.masterVolume === "number" ? candidate.masterVolume : 100,
    ),
    meter: isMeter(candidate.meter) ? candidate.meter : "4/4",
    kitId:
      typeof candidate.kitId === "string" && getKitById(candidate.kitId)
        ? candidate.kitId
        : FACTORY_KITS[0].id,
    laneSteps: createLaneSteps(isRecord(candidate.laneSteps) ? (candidate.laneSteps as LaneSteps) : null),
    laneFx: createLaneFxState(isRecord(candidate.laneFx) ? (candidate.laneFx as LaneFxState) : null),
    laneMix: createLaneMixState(isRecord(candidate.laneMix) ? (candidate.laneMix as LaneMixState) : null),
    savedAt: typeof candidate.savedAt === "string" ? candidate.savedAt : new Date().toISOString(),
  };
}

export function restoreState(candidate: unknown): SequencerState {
  const defaults = createInitialState();

  if (!isRecord(candidate)) {
    return defaults;
  }

  const savedSessions = Array.isArray(candidate.savedSessions)
    ? candidate.savedSessions
        .map((session) => restoreSavedSession(session))
        .filter((session): session is SavedSession => session !== null)
    : defaults.savedSessions;

  const selectedSessionId =
    typeof candidate.selectedSessionId === "string" ? candidate.selectedSessionId : null;

  return {
    tempo: clampTempo(typeof candidate.tempo === "number" ? candidate.tempo : defaults.tempo),
    masterVolume: clampMasterVolume(
      typeof candidate.masterVolume === "number" ? candidate.masterVolume : defaults.masterVolume,
    ),
    meter: isMeter(candidate.meter) ? candidate.meter : defaults.meter,
    activeKitId:
      typeof candidate.activeKitId === "string" && getKitById(candidate.activeKitId)
        ? candidate.activeKitId
        : defaults.activeKitId,
    laneSteps: createLaneSteps(isRecord(candidate.laneSteps) ? (candidate.laneSteps as LaneSteps) : defaults.laneSteps),
    laneFx: createLaneFxState(isRecord(candidate.laneFx) ? (candidate.laneFx as LaneFxState) : defaults.laneFx),
    laneMix: createLaneMixState(isRecord(candidate.laneMix) ? (candidate.laneMix as LaneMixState) : defaults.laneMix),
    sessionName: sanitizeSessionName(candidate.sessionName),
    selectedSessionId,
    savedSessions,
  };
}
