import type {
  DelayTime,
  DelayType,
  DrumId,
  DriveType,
  Kit,
  LaneFxSettings,
  LaneSteps,
  Meter,
  ReverbType,
} from "../sequencer/model";
import {
  clampLaneFxSettings,
  createLaneFxState,
  DRUM_IDS,
  getActiveStepCount,
} from "../sequencer/model";

const NON_SILENT_THRESHOLD = 0.001;
const CLIPPED_THRESHOLD = 0.99;
const HEARD_PEAK_THRESHOLD = 0.02;
const EVENT_ANALYSIS_WINDOW_MS = 120;
const DEFAULT_RENDER_TAIL_SECONDS = 3.25;
const DEFAULT_SAMPLE_RATE = 44_100;

export const MASTER_OUTPUT_GAIN = 0.7;

export type LaneFxControls = LaneFxSettings;
export type LaneFxState = Record<DrumId, LaneFxControls>;

interface LaneFxCaps {
  delay: number;
  reverb: number;
  distortion: number;
}

interface DelayTypeProfile {
  feedback: number;
  toneHz: number;
  wetTrim: number;
}

interface ReverbTypeProfile {
  durationSeconds: number;
  decayPower: number;
  highpassHz: number;
  lowpassHz: number;
  wetTrim: number;
}

interface LaneFxLaneGraph {
  hitGain: GainNode;
  volumeGain: GainNode;
  distortionNode: WaveShaperNode;
  makeupGain: GainNode;
  driveToneFilter: BiquadFilterNode;
  driveWetGain: GainNode;
  lowEqFilter: BiquadFilterNode;
  midEqFilter: BiquadFilterNode;
  highEqFilter: BiquadFilterNode;
  dryGain: GainNode;
  delaySendGain: GainNode;
  delayNode: DelayNode;
  delayFeedbackFilter: BiquadFilterNode;
  delayFeedbackGain: GainNode;
  delayWetGain: GainNode;
  reverbSendGain: GainNode;
  reverbPreDelay: DelayNode;
  reverbToneFilter: BiquadFilterNode;
  reverbAirFilter: BiquadFilterNode;
  reverbConvolver: ConvolverNode;
  reverbWetGain: GainNode;
}

export interface LaneFxRouting {
  lanes: Record<DrumId, LaneFxLaneGraph>;
}

const LANE_FX_CAPS: Record<DrumId, LaneFxCaps> = {
  kick: {
    delay: 0.28,
    reverb: 0.24,
    distortion: 12,
  },
  snare: {
    delay: 0.42,
    reverb: 0.36,
    distortion: 16,
  },
  hiHat: {
    delay: 0.24,
    reverb: 0.22,
    distortion: 10,
  },
};

const DELAY_TYPE_PROFILES: Record<DelayType, DelayTypeProfile> = {
  tight: {
    feedback: 0.18,
    toneHz: 6_400,
    wetTrim: 1.05,
  },
  tape: {
    feedback: 0.28,
    toneHz: 3_800,
    wetTrim: 1.12,
  },
  dub: {
    feedback: 0.38,
    toneHz: 2_600,
    wetTrim: 1.22,
  },
};

const REVERB_TYPE_PROFILES: Record<ReverbType, ReverbTypeProfile> = {
  room: {
    durationSeconds: 1.25,
    decayPower: 2,
    highpassHz: 180,
    lowpassHz: 7_200,
    wetTrim: 0.94,
  },
  plate: {
    durationSeconds: 1.8,
    decayPower: 2.5,
    highpassHz: 220,
    lowpassHz: 6_600,
    wetTrim: 1.04,
  },
  hall: {
    durationSeconds: 2.7,
    decayPower: 3.15,
    highpassHz: 120,
    lowpassHz: 6_000,
    wetTrim: 1.14,
  },
};

const DRIVE_TYPE_MULTIPLIER: Record<DriveType, number> = {
  warm: 1,
  crunch: 1.18,
  fuzz: 1.46,
};

const DRIVE_OVERSAMPLE: Record<DriveType, OverSampleType> = {
  warm: "4x",
  crunch: "4x",
  fuzz: "4x",
};

const LANE_FX_CURVE_SAMPLES = 2048;
const LANE_FX_PARAM_SMOOTHING = 0.015;

const distortionCurveCache = new Map<string, Float32Array>();
const reverbBufferCache = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>();

export interface PlaybackEvent {
  drumId: DrumId;
  sampleUrl: string;
  stepIndex: number;
  timeSeconds: number;
  velocity: number;
}

export interface BufferLoadResult {
  buffers: Map<string, AudioBuffer>;
  failedSampleUrls: string[];
  readySamples: number;
  totalSamples: number;
}

export interface EventAnalysis {
  drumId: DrumId;
  timeSeconds: number;
  stepIndex: number;
  peak: number;
  rms: number;
  heard: boolean;
}

export interface DrumAnalysis {
  expectedCount: number;
  heardCount: number;
  peak: number;
}

export interface AudioAnalysisResult {
  clippedSamples: number;
  eventCount: number;
  events: EventAnalysis[];
  failedSampleUrls: string[];
  heardEventCount: number;
  nonSilentSamples: number;
  peak: number;
  perDrum: Record<DrumId, DrumAnalysis>;
  rms: number;
  totalSamples: number;
}

interface OfflinePatternRenderResult {
  events: PlaybackEvent[];
  failedSampleUrls: string[];
  rendered: AudioBuffer;
}

export interface RenderPatternArgs {
  kit: Kit;
  laneSteps: LaneSteps;
  tempo: number;
  masterVolume?: number;
  meter: Meter;
  laneFx?: Partial<Record<DrumId, Partial<LaneFxControls>>>;
}

function createEmptyDrumAnalysis(): Record<DrumId, DrumAnalysis> {
  return Object.fromEntries(
    DRUM_IDS.map((drumId) => [
      drumId,
      {
        expectedCount: 0,
        heardCount: 0,
        peak: 0,
      },
    ]),
  ) as Record<DrumId, DrumAnalysis>;
}

export function createDefaultLaneFxControls(): LaneFxControls {
  return clampLaneFxSettings();
}

export function createDefaultLaneFxState(): LaneFxState {
  return createLaneFxState();
}

export function clampLaneFxControls(candidate?: Partial<LaneFxControls> | null): LaneFxControls {
  return clampLaneFxSettings(candidate);
}

export function normalizeLaneFxState(
  candidate?: Partial<Record<DrumId, Partial<LaneFxControls>>> | null,
): LaneFxState {
  return createLaneFxState(candidate);
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function clampRange(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

function mapLinear(value: number, fromMin: number, fromMax: number, toMin: number, toMax: number): number {
  if (fromMax === fromMin) {
    return toMin;
  }

  const ratio = (value - fromMin) / (fromMax - fromMin);
  return toMin + (toMax - toMin) * ratio;
}

export function mapLaneVolumeDb(volume: number): number {
  const clamped = clampRange(volume, 0, 150);

  if (clamped <= 100) {
    return mapLinear(clamped, 0, 100, -24, 0);
  }

  return mapLinear(clamped, 100, 150, 0, 6);
}

export function mapLaneVolumeGain(volume: number): number {
  return 10 ** (mapLaneVolumeDb(volume) / 20);
}

export function mapMasterVolumeGain(volume: number): number {
  return mapLaneVolumeGain(volume);
}

export function mapMasterBalancePan(balance: number): number {
  return clampRange(balance, -100, 100) / 100;
}

export function mapLaneEqGainDb(value: number): number {
  return clampRange(value, -12, 12);
}

export function mapLanePitchPlaybackRate(semitones: number): number {
  const clamped = clampRange(semitones, -12, 12);
  return 2 ** (clamped / 12);
}

export function mapLaneSampleCutDurationSeconds(
  bufferDuration: number,
  sampleCut: number,
): number {
  return bufferDuration * clamp01(clampRange(sampleCut, 0, 100) / 100);
}

export function mapLanePlaybackSliceDurationSeconds(
  bufferDuration: number,
  sampleCut: number,
  playbackRate: number,
): number {
  const safeRate = Math.max(0.001, playbackRate);
  return mapLaneSampleCutDurationSeconds(bufferDuration, sampleCut) / safeRate;
}

function mapLaneAmount(value: number, cap: number): number {
  const normalized = clamp01(value / 100);
  return normalized * normalized * cap;
}

export function mapLaneDelaySendGain(
  value: number,
  drumId: DrumId,
  delayType: DelayType = "tight",
): number {
  const normalized = clamp01(clampRange(value, 0, 100) / 100);
  const drumTrim = drumId === "kick" ? 0.9 : drumId === "hiHat" ? 0.96 : 1;
  return mapLinear(
    normalized * normalized,
    0,
    1,
    0,
    DELAY_TYPE_PROFILES[delayType].wetTrim * drumTrim,
  );
}

export function mapLaneReverbSendGain(
  value: number,
  drumId: DrumId,
  reverbType: ReverbType = "room",
): number {
  const normalized = clamp01(clampRange(value, 0, 100) / 100);
  const drumTrim = drumId === "kick" ? 0.92 : drumId === "hiHat" ? 0.96 : 1;
  return mapLinear(
    normalized * normalized,
    0,
    1,
    0,
    REVERB_TYPE_PROFILES[reverbType].wetTrim * drumTrim,
  );
}

export function mapLaneDelayToneFrequency(delayType: DelayType = "tight"): number {
  return DELAY_TYPE_PROFILES[delayType].toneHz;
}

export function mapLaneDelayFeedbackGain(
  value: number,
  _drumId: DrumId,
  delayType: DelayType = "tight",
): number {
  const normalized = clamp01(clampRange(value, 0, 100) / 100);
  const profile = DELAY_TYPE_PROFILES[delayType];
  return Math.min(0.94, mapLinear(normalized, 0, 1, 0.08, profile.feedback + 0.28));
}

export function mapLaneReverbToneFrequency(reverbType: ReverbType = "room"): number {
  return REVERB_TYPE_PROFILES[reverbType].highpassHz;
}

export function mapLaneReverbSizeMultiplier(roomSize: number): number {
  return mapLinear(clampRange(roomSize, 0, 100), 0, 100, 0.72, 1.48);
}

export function mapLaneReverbPreDelaySeconds(roomSize: number): number {
  return mapLinear(clampRange(roomSize, 0, 100), 0, 100, 0.008, 0.052);
}

export function mapLaneDriveToneFrequency(driveType: DriveType = "warm"): number {
  return driveType === "warm" ? 6_400 : driveType === "crunch" ? 4_900 : 3_600;
}

export function mapLaneDistortionMixGain(value: number): number {
  const normalized = clamp01(clampRange(value, 0, 100) / 100);
  return normalized * 0.92;
}

export function mapLaneDistortionDrive(
  value: number,
  drumId: DrumId,
  driveType: DriveType = "warm",
): number {
  return (
    mapLaneAmount(clampRange(value, 0, 100), LANE_FX_CAPS[drumId].distortion) *
    DRIVE_TYPE_MULTIPLIER[driveType]
  );
}

export function mapLaneDistortionMakeupGain(
  value: number,
  drumId: DrumId,
  driveType: DriveType = "warm",
): number {
  const drive = mapLaneDistortionDrive(value, drumId, driveType);
  return drive <= 0 ? 1 : 1 / (1 + drive * 0.08);
}

function getDelayStepMultiplier(delayTime: DelayTime): number {
  switch (delayTime) {
    case "1/16":
      return 1;
    case "1/8":
      return 2;
    case "3/16":
      return 3;
  }
}

export function getLaneDelaySeconds(
  tempo: number,
  delayTime: DelayTime = "1/8",
): number {
  return getSecondsPerStep(tempo) * getDelayStepMultiplier(delayTime);
}

export function mapLaneDelayTimeSeconds(delayTime: DelayTime, tempo: number): number {
  return getLaneDelaySeconds(tempo, delayTime);
}

export function getLiveHitGainForDrum(drumId: DrumId): number {
  if (drumId === "hiHat") {
    return 0.48;
  }

  return 0.7;
}

export function shapeDriveSample(
  input: number,
  drive: number,
  driveType: DriveType,
): number {
  if (drive <= 0) {
    return input;
  }

  switch (driveType) {
    case "warm": {
      const biased = input + 0.08 * drive * input * input;
      return Math.tanh((1 + drive) * biased) / Math.tanh(1 + drive);
    }
    case "crunch": {
      const boosted = (1 + drive * 1.3) * input;
      return (2 / Math.PI) * Math.atan(boosted);
    }
    case "fuzz": {
      const clipped = Math.tanh((1 + drive * 1.8) * input);
      return Math.sin((Math.PI / 2) * clipped);
    }
  }
}

export function renderDelayImpulseKernel(
  mix: number,
  feedback: number,
  delayType: DelayType,
  tempo: number,
  delayTime: DelayTime,
  durationSeconds = 2,
  sampleRate = DEFAULT_SAMPLE_RATE,
): Float32Array {
  const output = new Float32Array(Math.max(1, Math.round(durationSeconds * sampleRate)));
  const delaySamples = Math.max(1, Math.round(getLaneDelaySeconds(tempo, delayTime) * sampleRate));
  let amplitude = mapLaneDelaySendGain(mix, "snare", delayType);
  const feedbackGain = mapLaneDelayFeedbackGain(feedback, "snare", delayType);
  let index = delaySamples;

  while (index < output.length && amplitude > 0.0005) {
    output[index] += amplitude;
    amplitude *= feedbackGain;
    index += delaySamples;
  }

  return output;
}

export function renderReverbImpulseKernel(
  mix: number,
  roomSize: number,
  reverbType: ReverbType,
  durationSeconds = 4,
  sampleRate = DEFAULT_SAMPLE_RATE,
): Float32Array {
  const source = createSyntheticReverbImpulseData(reverbType, roomSize, sampleRate, 1)[0];
  const output = new Float32Array(Math.max(source.length, Math.round(durationSeconds * sampleRate)));
  const wetGain = mapLaneReverbSendGain(mix, "snare", reverbType);

  for (let index = 0; index < Math.min(output.length, source.length); index += 1) {
    output[index] = source[index] * wetGain;
  }

  return output;
}

function getDistortionCurve(drive: number, driveType: DriveType): Float32Array {
  const cacheKey = `${driveType}:${drive.toFixed(3)}`;
  const cached = distortionCurveCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const curve = new Float32Array(LANE_FX_CURVE_SAMPLES);
  let peak = 1;

  for (let index = 0; index < LANE_FX_CURVE_SAMPLES; index += 1) {
    const x = (index * 2) / (LANE_FX_CURVE_SAMPLES - 1) - 1;
    const shaped = shapeDriveSample(x, drive, driveType);

    peak = Math.max(peak, Math.abs(shaped));
    curve[index] = shaped;
  }

  const normalization = peak > 0 ? 1 / peak : 1;

  for (let index = 0; index < LANE_FX_CURVE_SAMPLES; index += 1) {
    curve[index] = Math.max(-1, Math.min(1, curve[index] * normalization));
  }

  distortionCurveCache.set(cacheKey, curve);
  return curve;
}

function getTypeSeed(type: string): number {
  return Array.from(type).reduce((sum, character, index) => sum + character.charCodeAt(0) * (index + 3), 0);
}

export function createSyntheticReverbImpulseData(
  reverbType: ReverbType,
  roomSize: number,
  sampleRate = DEFAULT_SAMPLE_RATE,
  channelCount = 2,
): Float32Array[] {
  const profile = REVERB_TYPE_PROFILES[reverbType];
  const sizeMultiplier = mapLaneReverbSizeMultiplier(roomSize);
  const length = Math.max(1, Math.round(sampleRate * profile.durationSeconds * sizeMultiplier));
  const seedOffset = getTypeSeed(reverbType);
  const earlyReflectionCount = reverbType === "room" ? 7 : reverbType === "plate" ? 10 : 14;
  const earlyTapStep = reverbType === "room" ? 0.008 : reverbType === "plate" ? 0.011 : 0.015;

  return Array.from({ length: channelCount }, (_, channelIndex) => {
    const channelData = new Float32Array(length);
    const channelSpread = channelIndex === 0 ? 1 : 0.92;

    for (let tapIndex = 0; tapIndex < earlyReflectionCount; tapIndex += 1) {
      const jitter = ((tapIndex * 17 + channelIndex * 13 + seedOffset) % 23) / 1000;
      const tapTime = 0.006 + tapIndex * earlyTapStep + jitter;
      const tapSample = Math.min(length - 1, Math.round(tapTime * sampleRate));
      const tapGain = Math.pow(1 - tapIndex / earlyReflectionCount, 1.35) * 0.72 * channelSpread;
      channelData[tapSample] += tapGain;
    }

    for (let sampleIndex = 0; sampleIndex < length; sampleIndex += 1) {
      const progress = sampleIndex / length;
      const decay = Math.pow(1 - progress, profile.decayPower * (0.92 + sizeMultiplier * 0.08));
      const seed =
        Math.sin((sampleIndex + 1) * (channelIndex + 1) * 12.9898 + seedOffset) * 43_758.5453;
      const noise = seed - Math.floor(seed) - 0.5;
      const shimmer = Math.sin(progress * Math.PI * (channelIndex + 1) * 36 + seedOffset) * 0.06;
      const bloom =
        Math.sin(progress * Math.PI * (channelIndex + 2) * 9 + seedOffset * 0.25) * 0.04;
      channelData[sampleIndex] += (noise * 0.52 + shimmer + bloom) * decay * channelSpread;
    }

    return channelData;
  });
}

function createImpulseResponse(
  audioContext: BaseAudioContext,
  reverbType: ReverbType,
  roomSize: number,
): AudioBuffer {
  let contextCache = reverbBufferCache.get(audioContext);
  if (!contextCache) {
    contextCache = new Map();
    reverbBufferCache.set(audioContext, contextCache);
  }

  const cacheKey = `${reverbType}:${clampRange(roomSize, 0, 100)}`;
  const cached = contextCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const sampleRate = audioContext.sampleRate;
  const data = createSyntheticReverbImpulseData(reverbType, roomSize, sampleRate, 2);
  const buffer = audioContext.createBuffer(2, data[0].length, sampleRate);

  for (let channelIndex = 0; channelIndex < 2; channelIndex += 1) {
    buffer.getChannelData(channelIndex).set(data[channelIndex]);
  }

  contextCache.set(cacheKey, buffer);
  return buffer;
}

function setParamValue(param: AudioParam, value: number, audioContext: BaseAudioContext): void {
  param.setTargetAtTime(value, audioContext.currentTime, LANE_FX_PARAM_SMOOTHING);
}

export function createLaneFxRouting(
  audioContext: BaseAudioContext,
  masterGain: GainNode,
): LaneFxRouting {
  const createLaneGraph = (): LaneFxLaneGraph => {
    const hitGain = audioContext.createGain();
    const volumeGain = audioContext.createGain();
    const distortionNode = audioContext.createWaveShaper();
    const makeupGain = audioContext.createGain();
    const driveToneFilter = audioContext.createBiquadFilter();
    const driveWetGain = audioContext.createGain();
    const lowEqFilter = audioContext.createBiquadFilter();
    const midEqFilter = audioContext.createBiquadFilter();
    const highEqFilter = audioContext.createBiquadFilter();
    const dryGain = audioContext.createGain();
    const delaySendGain = audioContext.createGain();
    const delayNode = audioContext.createDelay(1.5);
    const delayFeedbackFilter = audioContext.createBiquadFilter();
    const delayFeedbackGain = audioContext.createGain();
    const delayWetGain = audioContext.createGain();
    const reverbSendGain = audioContext.createGain();
    const reverbPreDelay = audioContext.createDelay(0.2);
    const reverbToneFilter = audioContext.createBiquadFilter();
    const reverbAirFilter = audioContext.createBiquadFilter();
    const reverbConvolver = audioContext.createConvolver();
    const reverbWetGain = audioContext.createGain();

    delayFeedbackFilter.type = "lowpass";
    reverbToneFilter.type = "highpass";
    reverbAirFilter.type = "lowpass";
    driveToneFilter.type = "lowpass";
    lowEqFilter.type = "lowshelf";
    lowEqFilter.frequency.value = 180;
    midEqFilter.type = "peaking";
    midEqFilter.frequency.value = 1_250;
    midEqFilter.Q.value = 0.85;
    highEqFilter.type = "highshelf";
    highEqFilter.frequency.value = 4_800;
    distortionNode.oversample = "4x";

    hitGain.connect(volumeGain);
    volumeGain.connect(lowEqFilter);
    volumeGain.connect(distortionNode);
    distortionNode.connect(makeupGain);
    makeupGain.connect(driveToneFilter);
    driveToneFilter.connect(driveWetGain);
    driveWetGain.connect(lowEqFilter);
    lowEqFilter.connect(midEqFilter);
    midEqFilter.connect(highEqFilter);
    highEqFilter.connect(dryGain);
    dryGain.connect(masterGain);

    dryGain.connect(delaySendGain);
    delaySendGain.connect(delayNode);
    delayNode.connect(delayFeedbackFilter);
    delayFeedbackFilter.connect(delayWetGain);
    delayFeedbackFilter.connect(delayFeedbackGain);
    delayFeedbackGain.connect(delayNode);
    delayWetGain.connect(masterGain);

    dryGain.connect(reverbSendGain);
    reverbSendGain.connect(reverbPreDelay);
    reverbPreDelay.connect(reverbToneFilter);
    reverbToneFilter.connect(reverbAirFilter);
    reverbAirFilter.connect(reverbConvolver);
    reverbConvolver.connect(reverbWetGain);
    reverbWetGain.connect(masterGain);

    return {
      hitGain,
      volumeGain,
      distortionNode,
      makeupGain,
      driveToneFilter,
      driveWetGain,
      lowEqFilter,
      midEqFilter,
      highEqFilter,
      dryGain,
      delaySendGain,
      delayNode,
      delayFeedbackFilter,
      delayFeedbackGain,
      delayWetGain,
      reverbSendGain,
      reverbPreDelay,
      reverbToneFilter,
      reverbAirFilter,
      reverbConvolver,
      reverbWetGain,
    };
  };

  return {
    lanes: {
      kick: createLaneGraph(),
      snare: createLaneGraph(),
      hiHat: createLaneGraph(),
    },
  };
}

export function applyLaneFxRouting(
  audioContext: BaseAudioContext,
  routing: LaneFxRouting,
  laneFx: LaneFxState,
  tempo: number,
  drumIds: readonly DrumId[] = DRUM_IDS,
): void {
  for (const drumId of drumIds) {
    const controls = laneFx[drumId];
    const lane = routing.lanes[drumId];
    const drive = mapLaneDistortionDrive(
      controls.distortion,
      drumId,
      controls.driveType,
    );
    const delayProfile = DELAY_TYPE_PROFILES[controls.delayType];
    const reverbProfile = REVERB_TYPE_PROFILES[controls.reverbType];
    const isDriveBypassed = controls.distortion <= 0;

    setParamValue(lane.volumeGain.gain, mapLaneVolumeGain(controls.volume), audioContext);
    lane.lowEqFilter.gain.value = mapLaneEqGainDb(controls.low);
    lane.midEqFilter.gain.value = mapLaneEqGainDb(controls.mid);
    lane.highEqFilter.gain.value = mapLaneEqGainDb(controls.high);
    setParamValue(
      lane.delaySendGain.gain,
      mapLaneDelaySendGain(controls.delay, drumId, controls.delayType),
      audioContext,
    );
    setParamValue(lane.delayNode.delayTime, getLaneDelaySeconds(tempo, controls.delayTime), audioContext);
    setParamValue(
      lane.delayFeedbackGain.gain,
      mapLaneDelayFeedbackGain(controls.delayFeedback, drumId, controls.delayType),
      audioContext,
    );
    setParamValue(lane.delayWetGain.gain, 1, audioContext);
    lane.delayFeedbackFilter.frequency.value = delayProfile.toneHz;
    lane.driveToneFilter.frequency.value = isDriveBypassed
      ? 18_000
      : mapLaneDriveToneFrequency(controls.driveType);
    setParamValue(
      lane.driveWetGain.gain,
      isDriveBypassed ? 0 : mapLaneDistortionMixGain(controls.distortion),
      audioContext,
    );

    setParamValue(
      lane.reverbSendGain.gain,
      mapLaneReverbSendGain(controls.reverb, drumId, controls.reverbType),
      audioContext,
    );
    setParamValue(
      lane.reverbPreDelay.delayTime,
      mapLaneReverbPreDelaySeconds(controls.reverbRoomSize),
      audioContext,
    );
    setParamValue(lane.reverbWetGain.gain, reverbProfile.wetTrim, audioContext);
    lane.reverbToneFilter.frequency.value = reverbProfile.highpassHz;
    lane.reverbAirFilter.frequency.value = reverbProfile.lowpassHz;
    lane.reverbConvolver.buffer = createImpulseResponse(
      audioContext,
      controls.reverbType,
      controls.reverbRoomSize,
    );

    setParamValue(
      lane.makeupGain.gain,
      mapLaneDistortionMakeupGain(controls.distortion, drumId, controls.driveType),
      audioContext,
    );
    lane.distortionNode.curve = getDistortionCurve(drive, controls.driveType) as unknown as Float32Array<ArrayBuffer>;
    lane.distortionNode.oversample = isDriveBypassed ? "2x" : DRIVE_OVERSAMPLE[controls.driveType];
  }
}

export function getSecondsPerStep(tempo: number): number {
  return 60 / tempo / 4;
}

export function getLoopDuration(tempo: number, meter: Meter): number {
  return getSecondsPerStep(tempo) * getActiveStepCount(meter);
}

function getVelocityForDrum(drumId: DrumId): number {
  if (drumId === "hiHat") {
    return 0.68;
  }

  if (drumId === "snare") {
    return 0.9;
  }

  return 1;
}

export function buildPlaybackEvents(
  kit: Kit,
  laneSteps: LaneSteps,
  tempo: number,
  meter: Meter,
): PlaybackEvent[] {
  const events: PlaybackEvent[] = [];
  const secondsPerStep = getSecondsPerStep(tempo);
  const activeStepCount = getActiveStepCount(meter);

  for (let stepIndex = 0; stepIndex < activeStepCount; stepIndex += 1) {
    const timeSeconds = stepIndex * secondsPerStep;

    for (const drumId of DRUM_IDS) {
      if (!laneSteps[drumId][stepIndex]) {
        continue;
      }

      events.push({
        drumId,
        sampleUrl: kit.samples[drumId].url,
        stepIndex,
        timeSeconds,
        velocity: getVelocityForDrum(drumId),
      });
    }
  }

  return events;
}

export async function ensureKitBuffers(
  audioContext: BaseAudioContext,
  kit: Kit,
  cache: Map<string, AudioBuffer> = new Map(),
): Promise<BufferLoadResult> {
  const failedSampleUrls: string[] = [];
  const sampleUrls = DRUM_IDS.map((drumId) => kit.samples[drumId].url);
  let readySamples = 0;

  for (const sampleUrl of sampleUrls) {
    if (cache.has(sampleUrl)) {
      readySamples += 1;
      continue;
    }

    try {
      const response = await fetch(sampleUrl);
      const arrayBuffer = await response.arrayBuffer();
      const decoded = await audioContext.decodeAudioData(arrayBuffer.slice(0));
      cache.set(sampleUrl, decoded);
      readySamples += 1;
    } catch {
      failedSampleUrls.push(sampleUrl);
    }
  }

  return {
    buffers: cache,
    failedSampleUrls,
    readySamples,
    totalSamples: sampleUrls.length,
  };
}

export function schedulePlaybackEvent(
  audioContext: BaseAudioContext,
  destination: AudioNode,
  event: PlaybackEvent,
  buffer: AudioBuffer,
  playbackRate = 1,
  stopAfterSeconds?: number,
): void {
  const source = audioContext.createBufferSource();
  const gain = audioContext.createGain();

  gain.gain.value = event.velocity * MASTER_OUTPUT_GAIN;
  source.buffer = buffer;
  source.playbackRate.value = playbackRate;
  source.connect(gain).connect(destination);
  source.start(event.timeSeconds);
  if (typeof stopAfterSeconds === "number" && stopAfterSeconds > 0) {
    const stopTime = event.timeSeconds + stopAfterSeconds;
    const fadeStart = Math.max(event.timeSeconds, stopTime - 0.006);
    gain.gain.setValueAtTime(gain.gain.value, fadeStart);
    gain.gain.linearRampToValueAtTime(0.0001, stopTime);
    source.stop(stopTime);
  }
}

export function schedulePlaybackEventThroughLane(
  audioContext: BaseAudioContext,
  laneInputNode: AudioNode,
  event: PlaybackEvent,
  buffer: AudioBuffer,
  sourceGain = event.velocity,
  playbackRate = 1,
  stopAfterSeconds?: number,
): void {
  const source = audioContext.createBufferSource();
  const gain = audioContext.createGain();

  gain.gain.value = sourceGain;
  source.buffer = buffer;
  source.playbackRate.value = playbackRate;
  source.connect(gain).connect(laneInputNode);
  source.start(event.timeSeconds);
  if (typeof stopAfterSeconds === "number" && stopAfterSeconds > 0) {
    const stopTime = event.timeSeconds + stopAfterSeconds;
    const fadeStart = Math.max(event.timeSeconds, stopTime - 0.006);
    gain.gain.setValueAtTime(sourceGain, fadeStart);
    gain.gain.linearRampToValueAtTime(0.0001, stopTime);
    source.stop(stopTime);
  }
}

function mixToMono(rendered: AudioBuffer): Float32Array {
  const mono = new Float32Array(rendered.length);

  for (let channelIndex = 0; channelIndex < rendered.numberOfChannels; channelIndex += 1) {
    const channelData = rendered.getChannelData(channelIndex);
    for (let sampleIndex = 0; sampleIndex < channelData.length; sampleIndex += 1) {
      mono[sampleIndex] += channelData[sampleIndex] / rendered.numberOfChannels;
    }
  }

  return mono;
}

export function analyzeChannelData(
  channelData: Float32Array,
  sampleRate: number,
  events: PlaybackEvent[],
  failedSampleUrls: string[] = [],
): AudioAnalysisResult {
  let peak = 0;
  let sumSquares = 0;
  let nonSilentSamples = 0;
  let clippedSamples = 0;

  for (const sample of channelData) {
    const absolute = Math.abs(sample);
    peak = Math.max(peak, absolute);
    sumSquares += sample * sample;

    if (absolute > NON_SILENT_THRESHOLD) {
      nonSilentSamples += 1;
    }

    if (absolute >= CLIPPED_THRESHOLD) {
      clippedSamples += 1;
    }
  }

  const perDrum = createEmptyDrumAnalysis();
  const windowSamples = Math.max(1, Math.round((EVENT_ANALYSIS_WINDOW_MS / 1000) * sampleRate));
  const eventResults = events.map((event) => {
    const startIndex = Math.max(0, Math.floor(event.timeSeconds * sampleRate));
    const endIndex = Math.min(channelData.length, startIndex + windowSamples);

    let eventPeak = 0;
    let eventSumSquares = 0;
    let sampleCount = 0;

    for (let sampleIndex = startIndex; sampleIndex < endIndex; sampleIndex += 1) {
      const sample = channelData[sampleIndex];
      const absolute = Math.abs(sample);
      eventPeak = Math.max(eventPeak, absolute);
      eventSumSquares += sample * sample;
      sampleCount += 1;
    }

    const rms = sampleCount ? Math.sqrt(eventSumSquares / sampleCount) : 0;
    const heard = eventPeak >= HEARD_PEAK_THRESHOLD;
    const drumSummary = perDrum[event.drumId];
    drumSummary.expectedCount += 1;
    drumSummary.peak = Math.max(drumSummary.peak, eventPeak);

    if (heard) {
      drumSummary.heardCount += 1;
    }

    return {
      drumId: event.drumId,
      heard,
      peak: eventPeak,
      rms,
      stepIndex: event.stepIndex,
      timeSeconds: event.timeSeconds,
    };
  });

  return {
    clippedSamples,
    eventCount: eventResults.length,
    events: eventResults,
    failedSampleUrls,
    heardEventCount: eventResults.filter((event) => event.heard).length,
    nonSilentSamples,
    peak,
    perDrum,
    rms: Math.sqrt(sumSquares / channelData.length),
    totalSamples: channelData.length,
  };
}

async function renderPatternBuffer({
  kit,
  laneSteps,
  tempo,
  masterVolume = 100,
  meter,
  laneFx,
}: RenderPatternArgs): Promise<OfflinePatternRenderResult> {
  const durationSeconds = getLoopDuration(tempo, meter);
  const renderLength = Math.ceil(
    (durationSeconds + DEFAULT_RENDER_TAIL_SECONDS) * DEFAULT_SAMPLE_RATE,
  );
  const audioContext = new OfflineAudioContext(2, renderLength, DEFAULT_SAMPLE_RATE);
  const loadResult = await ensureKitBuffers(audioContext, kit);
  const events = buildPlaybackEvents(kit, laneSteps, tempo, meter);
  const normalizedLaneFx = normalizeLaneFxState(laneFx);
  const masterGain = audioContext.createGain();
  masterGain.gain.value = MASTER_OUTPUT_GAIN * mapMasterVolumeGain(masterVolume);
  masterGain.connect(audioContext.destination);
  const routing = createLaneFxRouting(audioContext, masterGain);
  applyLaneFxRouting(audioContext, routing, normalizedLaneFx, tempo);

  for (const event of events) {
    const buffer = loadResult.buffers.get(event.sampleUrl);
    if (!buffer) {
      continue;
    }

    const sliceDurationSeconds = mapLaneSampleCutDurationSeconds(
      buffer.duration,
      normalizedLaneFx[event.drumId].sampleCut,
    );
    const playbackRate = mapLanePitchPlaybackRate(normalizedLaneFx[event.drumId].pitch);
    const stopAfterSeconds = mapLanePlaybackSliceDurationSeconds(
      buffer.duration,
      normalizedLaneFx[event.drumId].sampleCut,
      playbackRate,
    );
    if (sliceDurationSeconds <= 0 || stopAfterSeconds <= 0) {
      continue;
    }

    schedulePlaybackEventThroughLane(
      audioContext,
      routing.lanes[event.drumId].hitGain,
      event,
      buffer,
      event.velocity,
      playbackRate,
      stopAfterSeconds,
    );
  }

  const rendered = await audioContext.startRendering();

  return {
    events,
    failedSampleUrls: loadResult.failedSampleUrls,
    rendered,
  };
}

export async function renderPatternBufferOffline(
  args: RenderPatternArgs,
): Promise<AudioBuffer> {
  const result = await renderPatternBuffer(args);
  return result.rendered;
}

export async function renderPatternOffline({
  kit,
  laneSteps,
  tempo,
  masterVolume = 100,
  meter,
  laneFx,
}: RenderPatternArgs): Promise<AudioAnalysisResult> {
  const result = await renderPatternBuffer({
    kit,
    laneSteps,
    tempo,
    masterVolume,
    meter,
    laneFx,
  });

  return analyzeChannelData(
    mixToMono(result.rendered),
    result.rendered.sampleRate,
    result.events,
    result.failedSampleUrls,
  );
}
