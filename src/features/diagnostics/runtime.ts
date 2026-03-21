import type { ArrangementMixerState } from "../arrangement/model";
import type { DrumId, LaneFxSettings, LaneFxState, LaneMixState } from "../sequencer/model";
import { DRUM_IDS } from "../sequencer/model";

export const SPECTRUM_BAND_COUNT = 16;
const CRASH_LOG_LIMIT = 24;

export interface HeadroomMetrics {
  activeEffectCount: number;
  activeInstrumentCount: number;
  audioNodeCount: number;
  clippedRecently: boolean;
  frameBudgetMs: number;
  frameTimeMs: number;
  peakOutput: number;
  renderCostMs: number;
  schedulerJitterMs: number;
}

export interface HeadroomSummary {
  score: number;
  status: "safe" | "caution" | "hot";
}

export interface CrashRecord {
  breadcrumbs: string[];
  id: string;
  kind: "error" | "promise";
  message: string;
  stack: string | null;
  timestamp: string;
}

export function buildSpectrumBands(
  frequencyData: Uint8Array,
  bandCount = SPECTRUM_BAND_COUNT,
): number[] {
  if (frequencyData.length === 0 || bandCount <= 0) {
    return Array.from({ length: Math.max(0, bandCount) }, () => 0);
  }

  return Array.from({ length: bandCount }, (_, bandIndex) => {
    const start = Math.floor((bandIndex / bandCount) * frequencyData.length);
    const end = Math.max(start + 1, Math.floor(((bandIndex + 1) / bandCount) * frequencyData.length));
    let peak = 0;
    for (let index = start; index < end; index += 1) {
      peak = Math.max(peak, frequencyData[index] ?? 0);
    }
    return peak / 255;
  });
}

export function updatePeakHoldBands(
  previousBands: number[],
  nextBands: number[],
  decay = 0.02,
): number[] {
  return nextBands.map((value, bandIndex) =>
    Math.max(value, (previousBands[bandIndex] ?? 0) - decay),
  );
}

function isLaneFxActive(laneFx: LaneFxSettings): boolean {
  return (
    laneFx.volume !== 100 ||
    laneFx.pitch !== 0 ||
    laneFx.low !== 0 ||
    laneFx.mid !== 0 ||
    laneFx.high !== 0 ||
    laneFx.sampleCut !== 100 ||
    laneFx.delay !== 0 ||
    laneFx.delayFeedback !== 0 ||
    laneFx.reverb !== 0 ||
    laneFx.reverbRoomSize !== 0 ||
    laneFx.distortion !== 0
  );
}

export function countActiveDrumEffects(laneFxState: LaneFxState): number {
  return DRUM_IDS.reduce((count, drumId) => count + (isLaneFxActive(laneFxState[drumId]) ? 1 : 0), 0);
}

export function countSoloMuteLanes(laneMixState: LaneMixState): number {
  return DRUM_IDS.reduce(
    (count, drumId) => count + (laneMixState[drumId].muted || laneMixState[drumId].soloed ? 1 : 0),
    0,
  );
}

export function countArrangementMixerTweaks(
  laneMixers: ArrangementMixerState,
): number {
  return Object.values(laneMixers).reduce((count, lane) => {
    return (
      count +
      (lane.level !== 100 ? 1 : 0) +
      (lane.balance !== 0 ? 1 : 0) +
      (lane.low !== 0 ? 1 : 0) +
      (lane.mid !== 0 ? 1 : 0) +
      (lane.high !== 0 ? 1 : 0) +
      (lane.compression !== 0 ? 1 : 0) +
      (lane.muted ? 1 : 0) +
      (lane.soloed ? 1 : 0)
    );
  }, 0);
}

export function estimateAudioNodeCount(args: {
  arrangementAudioLanes: number;
  effectCount: number;
}): number {
  return 6 + args.arrangementAudioLanes * 8 + args.effectCount * 6;
}

export function computeHeadroomSummary(metrics: HeadroomMetrics): HeadroomSummary {
  const framePressure = metrics.frameBudgetMs <= 0 ? 0 : metrics.frameTimeMs / metrics.frameBudgetMs;
  const jitterPressure = Math.min(1.5, metrics.schedulerJitterMs / 18);
  const renderPressure = Math.min(1.5, metrics.renderCostMs / 28);
  const nodePressure = Math.min(1.5, metrics.audioNodeCount / 96);
  const effectPressure = Math.min(1.5, metrics.activeEffectCount / 18);
  const clipPressure = metrics.clippedRecently || metrics.peakOutput >= 0.99 ? 0.7 : 0;
  const combinedPressure =
    framePressure * 0.32 +
    jitterPressure * 0.22 +
    renderPressure * 0.18 +
    nodePressure * 0.14 +
    effectPressure * 0.08 +
    clipPressure;
  const score = Math.max(0, Math.min(100, Math.round(100 - combinedPressure * 42)));

  if (score >= 68) {
    return { score, status: "safe" };
  }
  if (score >= 42) {
    return { score, status: "caution" };
  }
  return { score, status: "hot" };
}

export function createCrashRecord(
  kind: CrashRecord["kind"],
  error: unknown,
  breadcrumbs: string[],
): CrashRecord {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : JSON.stringify(error);

  return {
    breadcrumbs: breadcrumbs.slice(-12),
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    message,
    stack: error instanceof Error ? error.stack ?? null : null,
    timestamp: new Date().toISOString(),
  };
}

export function restoreCrashLog(candidate: unknown): CrashRecord[] {
  if (!Array.isArray(candidate)) {
    return [];
  }

  return candidate
    .filter((entry): entry is CrashRecord => {
      return (
        typeof entry === "object" &&
        entry !== null &&
        typeof entry.id === "string" &&
        typeof entry.kind === "string" &&
        typeof entry.message === "string" &&
        typeof entry.timestamp === "string" &&
        Array.isArray(entry.breadcrumbs)
      );
    })
    .slice(0, CRASH_LOG_LIMIT);
}

export function appendCrashRecord(
  records: CrashRecord[],
  record: CrashRecord,
): CrashRecord[] {
  return [record, ...records].slice(0, CRASH_LOG_LIMIT);
}
