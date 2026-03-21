import type { DrumLoop, WorkstationState } from "../arrangement/model";
import { ARRANGEMENT_BAR_COUNT } from "../arrangement/model";
import { getKitById } from "../sequencer/model";
import {
  buildPlaybackEvents,
  createSyntheticReverbImpulseData,
  getLaneDelaySeconds,
  getLoopDuration,
  mapLaneDelayFeedbackGain,
  mapLaneDelaySendGain,
  mapLaneDelayTimeSeconds,
  mapLaneDistortionDrive,
  mapLaneDistortionMakeupGain,
  mapLaneDistortionMixGain,
  mapLaneEqGainDb,
  mapLanePlaybackSliceDurationSeconds,
  mapLanePitchPlaybackRate,
  mapLaneReverbSendGain,
  mapLaneSampleCutDurationSeconds,
  mapLaneVolumeGain,
  mapMasterBalancePan,
  mapMasterVolumeGain,
  shapeDriveSample,
} from "./engine";

const DEFAULT_SAMPLE_RATE = 44_100;
const DEFAULT_TAIL_SECONDS = 3.5;
const DEFAULT_WAVE_DURATION_SECONDS = {
  kick: 0.78,
  snare: 0.58,
  hiHat: 0.24,
} as const;

export interface SystemRenderMetrics {
  channelBalance: number;
  clippedSamples: number;
  leftPeak: number;
  nonSilentSamples: number;
  peak: number;
  rms: number;
  rightPeak: number;
  spectrumBands: number[];
  tailEnergy: number;
  totalSamples: number;
}

export interface SystemRenderResult {
  left: Float32Array;
  metrics: SystemRenderMetrics;
  mono: Float32Array;
  right: Float32Array;
  sampleRate: number;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function dbToLinear(db: number): number {
  return 10 ** (db / 20);
}

function createBuffer(length: number): Float32Array {
  return new Float32Array(Math.max(1, Math.round(length)));
}

function getSeed(value: string): number {
  return Array.from(value).reduce((sum, character, index) => {
    return sum + character.charCodeAt(0) * (index + 7);
  }, 0);
}

function seededNoise(seed: number): number {
  const raw = Math.sin(seed * 12.9898 + 78.233) * 43_758.5453;
  return raw - Math.floor(raw);
}

function constantPowerPan(balance: number): { left: number; right: number } {
  const normalized = clamp(balance / 100, -1, 1);
  return {
    left: Math.sqrt((1 - normalized) / 2),
    right: Math.sqrt((1 + normalized) / 2),
  };
}

function createWaveformSample(
  drumId: "kick" | "snare" | "hiHat",
  sourceTime: number,
  durationSeconds: number,
  eventSeed: number,
): number {
  const progress = durationSeconds <= 0 ? 1 : clamp01(sourceTime / durationSeconds);
  const envelope =
    drumId === "kick"
      ? Math.pow(1 - progress, 2.5)
      : drumId === "snare"
        ? Math.pow(1 - progress, 1.8)
        : Math.pow(1 - progress, 1.15);
  const phaseSeed = eventSeed * 0.001 + sourceTime * 0.1;
  const noiseSeed = eventSeed + Math.floor(sourceTime * 10_000);

  if (drumId === "kick") {
    const low = Math.sin(2 * Math.PI * 52 * sourceTime + phaseSeed) * 0.82;
    const body = Math.sin(2 * Math.PI * 94 * sourceTime + phaseSeed * 0.5) * 0.22;
    const click = (seededNoise(noiseSeed) * 2 - 1) * 0.12;
    return (low + body + click) * envelope;
  }

  if (drumId === "snare") {
    const body = Math.sin(2 * Math.PI * 180 * sourceTime + phaseSeed) * 0.24;
    const tone = Math.sin(2 * Math.PI * 320 * sourceTime + phaseSeed * 1.3) * 0.16;
    const grit = (seededNoise(noiseSeed) * 2 - 1) * 0.56;
    return (body + tone + grit) * envelope;
  }

  const tick = Math.sin(2 * Math.PI * 6400 * sourceTime + phaseSeed) * 0.08;
  const shimmer = Math.sin(2 * Math.PI * 2000 * sourceTime + phaseSeed * 0.7) * 0.08;
  const air = (seededNoise(noiseSeed) * 2 - 1) * 0.62;
  return (tick + shimmer + air) * envelope;
}

function createWaveform(
  drumId: "kick" | "snare" | "hiHat",
  playbackRate: number,
  sampleCut: number,
  sampleRate: number,
  eventSeed: number,
): Float32Array {
  const baseDuration = DEFAULT_WAVE_DURATION_SECONDS[drumId];
  const sourceDuration = mapLaneSampleCutDurationSeconds(baseDuration, sampleCut);
  const playbackDuration = mapLanePlaybackSliceDurationSeconds(
    baseDuration,
    sampleCut,
    playbackRate,
  );
  const sampleCount = Math.max(1, Math.round(playbackDuration * sampleRate));
  const output = createBuffer(sampleCount);

  if (sourceDuration <= 0) {
    return output;
  }

  for (let index = 0; index < output.length; index += 1) {
    const playbackTime = index / sampleRate;
    const sourceTime = playbackTime * playbackRate;

    if (sourceTime > sourceDuration) {
      break;
    }

    output[index] = createWaveformSample(drumId, sourceTime, sourceDuration, eventSeed);
  }

  return output;
}

function applyCompression(sample: number, compression: number): number {
  const amount = clamp(compression, 0, 100) / 100;

  if (amount <= 0) {
    return sample;
  }

  const threshold = 1 - amount * 0.44;
  const ratio = 1 + amount * 4;
  const magnitude = Math.abs(sample);

  if (magnitude <= threshold) {
    return sample;
  }

  const over = magnitude - threshold;
  const compressed = threshold + over / ratio;
  return Math.sign(sample) * compressed;
}

function addStereoBuffer(
  left: Float32Array,
  right: Float32Array,
  startIndex: number,
  mono: Float32Array,
  leftGain: number,
  rightGain: number,
): void {
  for (let index = 0; index < mono.length; index += 1) {
    const targetIndex = startIndex + index;
    if (targetIndex < 0 || targetIndex >= left.length) {
      continue;
    }

    const sample = mono[index];
    left[targetIndex] += sample * leftGain;
    right[targetIndex] += sample * rightGain;
  }
}

function getBarDurationSeconds(state: WorkstationState): number {
  return getLoopDuration(state.tempo, state.meter);
}

function getArrangementEventTimeline(state: WorkstationState) {
  const barDurationSeconds = getBarDurationSeconds(state);
  const events: Array<{
    barIndex: number;
    event: ReturnType<typeof buildPlaybackEvents>[number];
    loopId: string;
  }> = [];

  for (let barIndex = 0; barIndex < ARRANGEMENT_BAR_COUNT; barIndex += 1) {
    const loopId = state.arrangement.drumSteps[barIndex];
    if (!loopId) {
      continue;
    }

    const loop = state.arrangement.loops[loopId];
    if (!loop) {
      continue;
    }

    const kit = getKitById(loop.activeKitId) ?? undefined;
    if (!kit) {
      continue;
    }

    const loopEvents = buildPlaybackEvents(kit, loop.laneSteps, state.tempo, state.meter);
    for (const event of loopEvents) {
      events.push({
        barIndex,
        event,
        loopId,
      });
    }
  }

  return {
    barDurationSeconds,
    events,
  };
}

function renderEventIntoTimeline(
  left: Float32Array,
  right: Float32Array,
  state: WorkstationState,
  sampleRate: number,
  barDurationSeconds: number,
  barIndex: number,
  loopId: string,
  event: ReturnType<typeof buildPlaybackEvents>[number],
  loopFx: DrumLoop["laneFx"],
  loopMix: DrumLoop["laneMix"],
): void {
  const drumId = event.drumId;
  const fx = loopFx[drumId];
  const mix = loopMix[drumId];
  const arrangementMixer = state.arrangement.laneMixers.drums;

  if (mix.muted || arrangementMixer.muted) {
    return;
  }

  const playbackRate = mapLanePitchPlaybackRate(fx.pitch);
  const playbackDuration = mapLanePlaybackSliceDurationSeconds(
    DEFAULT_WAVE_DURATION_SECONDS[drumId],
    fx.sampleCut,
    playbackRate,
  );
  if (playbackDuration <= 0) {
    return;
  }

  const eventSeed = getSeed(`${loopId}:${event.sampleUrl}:${event.stepIndex}`);
  const source = createWaveform(drumId, playbackRate, fx.sampleCut, sampleRate, eventSeed);
  const volumeGain = mapLaneVolumeGain(fx.volume) * mapLaneVolumeGain(arrangementMixer.level);
  const eqLow = dbToLinear(mapLaneEqGainDb(fx.low + arrangementMixer.low));
  const eqMid = dbToLinear(mapLaneEqGainDb(fx.mid + arrangementMixer.mid));
  const eqHigh = dbToLinear(mapLaneEqGainDb(fx.high + arrangementMixer.high));
  const distDrive = mapLaneDistortionDrive(fx.distortion, drumId, fx.driveType);
  const distMix = mapLaneDistortionMixGain(fx.distortion);
  const makeup = mapLaneDistortionMakeupGain(fx.distortion, drumId, fx.driveType);
  const delayGain = mapLaneDelaySendGain(fx.delay, drumId, fx.delayType);
  const delayFeedback = mapLaneDelayFeedbackGain(fx.delayFeedback, drumId, fx.delayType);
  const delaySeconds = getLaneDelaySeconds(state.tempo, fx.delayTime);
  const reverbGain = mapLaneReverbSendGain(fx.reverb, drumId, fx.reverbType);
  const reverbImpulse = createSyntheticReverbImpulseData(
    fx.reverbType,
    fx.reverbRoomSize,
    sampleRate,
    2,
  );
  const reverbTail = Math.max(reverbImpulse[0].length, reverbImpulse[1].length);
  const preDelaySamples = Math.round(mapLaneDelayTimeSeconds("1/16", state.tempo) * 0.35 * sampleRate);
  const laneBalance = clamp(arrangementMixer.balance / 100, -1, 1);
  const lanePan = constantPowerPan(laneBalance);
  const masterPan = constantPowerPan(mapMasterBalancePan(state.masterBalance));
  const startTime = event.timeSeconds;
  const startSample = Math.round((barIndex * barDurationSeconds + startTime) * sampleRate);
  const dry = createBuffer(source.length);

  for (let index = 0; index < source.length; index += 1) {
    const base = source[index];
    const shaped = shapeDriveSample(base, distDrive, fx.driveType);
    const mixedDrive = base * (1 - distMix) + shaped * distMix * makeup;
    const compressed = applyCompression(mixedDrive, arrangementMixer.compression);
    dry[index] = compressed * volumeGain * event.velocity;
  }

  const delayTapCount = delayGain > 0 ? 5 : 0;
  const effectLeft = createBuffer(
    dry.length +
      Math.max(1, Math.round(delaySeconds * sampleRate * 5)) +
      preDelaySamples +
      reverbTail,
  );
  const effectRight = createBuffer(effectLeft.length);

  addStereoBuffer(effectLeft, effectRight, 0, dry, lanePan.left, lanePan.right);

  if (delayTapCount > 0) {
    for (let tapIndex = 1; tapIndex <= delayTapCount; tapIndex += 1) {
      const tapGain = delayGain * Math.pow(delayFeedback, tapIndex - 1) * Math.pow(0.94, tapIndex - 1);
      const tapStart = Math.round(delaySeconds * sampleRate * tapIndex);
      addStereoBuffer(effectLeft, effectRight, tapStart, dry, lanePan.left * tapGain, lanePan.right * tapGain);
    }
  }

  const sourcePeak = dry.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0) || 0.001;
  const reverbMixBase = reverbGain * sourcePeak;
  addStereoBuffer(
    effectLeft,
    effectRight,
    preDelaySamples,
    reverbImpulse[0],
    lanePan.left * reverbMixBase,
    lanePan.right * reverbMixBase,
  );
  addStereoBuffer(
    effectLeft,
    effectRight,
    preDelaySamples,
    reverbImpulse[1],
    lanePan.left * reverbMixBase * 0.94,
    lanePan.right * reverbMixBase * 0.94,
  );

  const masterVolumeGain = mapMasterVolumeGain(state.masterVolume);
  const length = Math.min(left.length, startSample + effectLeft.length);
  for (let index = startSample; index < length; index += 1) {
    const localIndex = index - startSample;
    const leftSample = effectLeft[localIndex] * masterVolumeGain * masterPan.left;
    const rightSample = effectRight[localIndex] * masterVolumeGain * masterPan.right;
    left[index] += leftSample;
    right[index] += rightSample;
  }
}

function computeSpectrumBands(signal: Float32Array, sampleRate: number, bandCount = 16): number[] {
  if (signal.length === 0 || bandCount <= 0) {
    return Array.from({ length: Math.max(0, bandCount) }, () => 0);
  }

  const frequencies = Array.from({ length: bandCount }, (_, bandIndex) => {
    const ratio = bandIndex / Math.max(1, bandCount - 1);
    return 55 * 2 ** (ratio * 6);
  });

  return frequencies.map((frequency) => {
    let real = 0;
    let imaginary = 0;
    const omega = (2 * Math.PI * frequency) / sampleRate;

    for (let index = 0; index < signal.length; index += 1) {
      const angle = omega * index;
      real += signal[index] * Math.cos(angle);
      imaginary -= signal[index] * Math.sin(angle);
    }

    return Math.min(1, Math.sqrt(real * real + imaginary * imaginary) / signal.length * 18);
  });
}

function mixToMono(left: Float32Array, right: Float32Array): Float32Array {
  const mono = createBuffer(Math.min(left.length, right.length));

  for (let index = 0; index < mono.length; index += 1) {
    mono[index] = (left[index] + right[index]) * 0.5;
  }

  return mono;
}

function computeMetrics(left: Float32Array, right: Float32Array, sampleRate: number): SystemRenderMetrics {
  let peak = 0;
  let leftPeak = 0;
  let rightPeak = 0;
  let clippedSamples = 0;
  let nonSilentSamples = 0;
  let sumSquares = 0;
  let lastNonSilentIndex = -1;
  const sampleCount = Math.min(left.length, right.length);

  for (let index = 0; index < sampleCount; index += 1) {
    const leftSample = left[index];
    const rightSample = right[index];
    const mono = (leftSample + rightSample) * 0.5;
    const absoluteLeft = Math.abs(leftSample);
    const absoluteRight = Math.abs(rightSample);
    const absoluteMono = Math.abs(mono);

    peak = Math.max(peak, absoluteLeft, absoluteRight);
    leftPeak = Math.max(leftPeak, absoluteLeft);
    rightPeak = Math.max(rightPeak, absoluteRight);
    if (absoluteMono > 0.001) {
      nonSilentSamples += 1;
      lastNonSilentIndex = index;
    }
    if (absoluteLeft >= 0.99 || absoluteRight >= 0.99) {
      clippedSamples += 1;
    }
    sumSquares += mono * mono;
  }

  const mono = mixToMono(left, right);
  const spectrumBands = computeSpectrumBands(mono, sampleRate, 16);
  const tailWindow = Math.max(1, Math.round(sampleRate * 0.5));
  let tailEnergy = 0;
  const tailStart = Math.max(0, (lastNonSilentIndex >= 0 ? lastNonSilentIndex + 1 : mono.length) - tailWindow);
  for (let index = tailStart; index <= lastNonSilentIndex; index += 1) {
    tailEnergy += Math.abs(mono[index]);
  }

  return {
    channelBalance: (rightPeak - leftPeak) / Math.max(rightPeak + leftPeak, 0.0001),
    clippedSamples,
    leftPeak,
    nonSilentSamples,
    peak,
    rms: Math.sqrt(sumSquares / sampleCount),
    rightPeak,
    spectrumBands,
    tailEnergy,
    totalSamples: sampleCount,
  };
}

export function renderWorkstationScene(
  state: WorkstationState,
  options?: {
    sampleRate?: number;
    tailSeconds?: number;
  },
): SystemRenderResult {
  const sampleRate = options?.sampleRate ?? DEFAULT_SAMPLE_RATE;
  const tailSeconds = options?.tailSeconds ?? DEFAULT_TAIL_SECONDS;
  const { barDurationSeconds, events } = getArrangementEventTimeline(state);
  const totalDurationSeconds = barDurationSeconds * ARRANGEMENT_BAR_COUNT + tailSeconds;
  const totalSamples = Math.max(1, Math.ceil(totalDurationSeconds * sampleRate));
  const left = createBuffer(totalSamples);
  const right = createBuffer(totalSamples);

  for (const { barIndex, event, loopId } of events) {
    const loop = state.arrangement.loops[loopId];
    if (!loop) {
      continue;
    }

    renderEventIntoTimeline(
      left,
      right,
      state,
      sampleRate,
      barDurationSeconds,
      barIndex,
      loopId,
      event,
      loop.laneFx,
      loop.laneMix,
    );
  }

  return {
    left,
    metrics: computeMetrics(left, right, sampleRate),
    mono: mixToMono(left, right),
    right,
    sampleRate,
  };
}

export function sliceStereoWindow(
  left: Float32Array,
  right: Float32Array,
  startSeconds: number,
  durationSeconds: number,
  sampleRate = DEFAULT_SAMPLE_RATE,
): { left: Float32Array; right: Float32Array } {
  const startIndex = Math.max(0, Math.round(startSeconds * sampleRate));
  const length = Math.max(1, Math.round(durationSeconds * sampleRate));
  const nextLeft = createBuffer(length);
  const nextRight = createBuffer(length);

  for (let index = 0; index < length; index += 1) {
    const sourceIndex = startIndex + index;
    if (sourceIndex >= left.length || sourceIndex >= right.length) {
      break;
    }

    nextLeft[index] = left[sourceIndex];
    nextRight[index] = right[sourceIndex];
  }

  return {
    left: nextLeft,
    right: nextRight,
  };
}

export function compareStereoWindows(
  a: { left: Float32Array; right: Float32Array },
  b: { left: Float32Array; right: Float32Array },
): number {
  const length = Math.min(a.left.length, b.left.length, a.right.length, b.right.length);
  let difference = 0;

  for (let index = 0; index < length; index += 1) {
    difference += Math.abs(a.left[index] - b.left[index]);
    difference += Math.abs(a.right[index] - b.right[index]);
  }

  return difference / Math.max(1, length);
}
