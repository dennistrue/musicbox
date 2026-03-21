export interface SchedulerJitterSample {
  actualAtMs: number;
  expectedAtMs: number;
  label?: string;
}

export interface FrameTimingSample {
  endAtMs: number;
  label?: string;
  startAtMs: number;
}

export interface RenderCostSample {
  durationMs: number;
  label: string;
}

export interface RenderCostBucket {
  averageDurationMs: number;
  count: number;
  label: string;
  totalDurationMs: number;
  worstDurationMs: number;
}

export interface SchedulerJitterSummary {
  averageLateMs: number;
  averageAbsoluteMs: number;
  budgetMs: number;
  overBudgetCount: number;
  p95LateMs: number;
  sampleCount: number;
  worstLateMs: number;
}

export interface FrameTimingSummary {
  averageDurationMs: number;
  budgetMs: number;
  droppedFrameCount: number;
  overBudgetCount: number;
  p95DurationMs: number;
  sampleCount: number;
  worstDurationMs: number;
}

export interface RenderCostSummary {
  averageDurationMs: number;
  bucketCount: number;
  buckets: RenderCostBucket[];
  sampleCount: number;
  totalDurationMs: number;
  worstDurationMs: number;
}

export interface AppHeadroomInput {
  activeEffectCount?: number;
  activeInstrumentCount?: number;
  audioNodeCount?: number | null;
  frameTimingSamples?: FrameTimingSample[];
  renderCostSamples?: RenderCostSample[];
  schedulerJitterSamples?: SchedulerJitterSample[];
  frameBudgetMs?: number;
  schedulerBudgetMs?: number;
}

export type HeadroomRating = "ample" | "tight" | "critical";

export interface AppHeadroomSnapshot {
  activeEffectCount: number;
  activeInstrumentCount: number;
  audioNodeCount: number | null;
  frameTiming: FrameTimingSummary;
  headroomScore: number;
  recommendations: string[];
  rating: HeadroomRating;
  renderCosts: RenderCostSummary;
  schedulerJitter: SchedulerJitterSummary;
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function average(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function percentile(values: number[], percentileValue: number): number {
  if (values.length === 0) {
    return 0;
  }

  const sorted = [...values].sort((left, right) => left - right);
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((percentileValue / 100) * sorted.length) - 1),
  );

  return sorted[index];
}

function normalizeDuration(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function summarizeSchedulerJitter(
  samples: SchedulerJitterSample[] = [],
  budgetMs = 16,
): SchedulerJitterSummary {
  const lateDurations = samples
    .map((sample) => sample.actualAtMs - sample.expectedAtMs)
    .filter((value) => Number.isFinite(value));

  const absoluteDurations = lateDurations.map((value) => Math.abs(value));

  return {
    averageLateMs: average(lateDurations),
    averageAbsoluteMs: average(absoluteDurations),
    budgetMs,
    overBudgetCount: lateDurations.filter((value) => value > budgetMs).length,
    p95LateMs: percentile(lateDurations, 95),
    sampleCount: lateDurations.length,
    worstLateMs: lateDurations.length > 0 ? Math.max(...lateDurations) : 0,
  };
}

export function summarizeFrameTimings(
  samples: FrameTimingSample[] = [],
  budgetMs = 16.7,
): FrameTimingSummary {
  const durations = samples
    .map((sample) => sample.endAtMs - sample.startAtMs)
    .filter((value) => Number.isFinite(value) && value >= 0);

  return {
    averageDurationMs: average(durations),
    budgetMs,
    droppedFrameCount: durations.filter((duration) => duration > budgetMs * 1.5).length,
    overBudgetCount: durations.filter((duration) => duration > budgetMs).length,
    p95DurationMs: percentile(durations, 95),
    sampleCount: durations.length,
    worstDurationMs: durations.length > 0 ? Math.max(...durations) : 0,
  };
}

export function summarizeRenderCosts(samples: RenderCostSample[] = []): RenderCostSummary {
  const normalizedSamples = samples
    .map((sample) => ({
      durationMs: normalizeDuration(sample.durationMs),
      label: sample.label.trim() || "unknown",
    }))
    .filter((sample) => sample.durationMs > 0);

  const buckets = Array.from(
    normalizedSamples.reduce((map, sample) => {
      const bucket = map.get(sample.label) ?? {
        averageDurationMs: 0,
        count: 0,
        label: sample.label,
        totalDurationMs: 0,
        worstDurationMs: 0,
      };

      bucket.count += 1;
      bucket.totalDurationMs += sample.durationMs;
      bucket.worstDurationMs = Math.max(bucket.worstDurationMs, sample.durationMs);
      bucket.averageDurationMs = bucket.totalDurationMs / bucket.count;
      map.set(sample.label, bucket);
      return map;
    }, new Map<string, RenderCostBucket>()).values(),
  ).sort((left, right) => right.totalDurationMs - left.totalDurationMs);

  const totalDurationMs = normalizedSamples.reduce((sum, sample) => sum + sample.durationMs, 0);

  return {
    averageDurationMs: average(normalizedSamples.map((sample) => sample.durationMs)),
    bucketCount: buckets.length,
    buckets,
    sampleCount: normalizedSamples.length,
    totalDurationMs,
    worstDurationMs: normalizedSamples.length > 0 ? Math.max(...normalizedSamples.map((sample) => sample.durationMs)) : 0,
  };
}

export function countAudioNodes(nodes: Iterable<AudioNode | null | undefined>): number {
  const seen = new Set<AudioNode>();

  for (const node of nodes) {
    if (node) {
      seen.add(node);
    }
  }

  return seen.size;
}

function buildRecommendations(snapshot: AppHeadroomSnapshot): string[] {
  const recommendations: string[] = [];

  if (snapshot.schedulerJitter.overBudgetCount > 0 || snapshot.schedulerJitter.p95LateMs > snapshot.schedulerJitter.budgetMs) {
    recommendations.push("Reduce scheduler work or move non-audio work off the timing path.");
  }

  if (
    snapshot.frameTiming.overBudgetCount > 0 ||
    snapshot.frameTiming.p95DurationMs > snapshot.frameTiming.budgetMs
  ) {
    recommendations.push("Trim render cost or split the busiest overlay into a lighter pass.");
  }

  if (snapshot.audioNodeCount !== null && snapshot.audioNodeCount > 64) {
    recommendations.push("Review audio-node lifecycle and disconnect stale nodes.");
  }

  if (snapshot.activeEffectCount > snapshot.activeInstrumentCount * 4) {
    recommendations.push("Collapse or defer effect controls that are not actively edited.");
  }

  if (snapshot.renderCosts.totalDurationMs > snapshot.frameTiming.budgetMs) {
    recommendations.push("Defer expensive render paths until the next animation frame.");
  }

  return recommendations.length > 0 ? recommendations : ["Headroom looks stable at the sampled load."];
}

export function estimateAppHeadroom(input: AppHeadroomInput = {}): AppHeadroomSnapshot {
  const schedulerJitter = summarizeSchedulerJitter(
    input.schedulerJitterSamples,
    input.schedulerBudgetMs,
  );
  const frameTiming = summarizeFrameTimings(input.frameTimingSamples, input.frameBudgetMs);
  const renderCosts = summarizeRenderCosts(input.renderCostSamples);
  const activeInstrumentCount = Math.max(0, Math.round(input.activeInstrumentCount ?? 0));
  const activeEffectCount = Math.max(0, Math.round(input.activeEffectCount ?? 0));
  const audioNodeCount =
    input.audioNodeCount === null || input.audioNodeCount === undefined
      ? null
      : Math.max(0, Math.round(input.audioNodeCount));

  const schedulerPressure = clampNumber(
    (schedulerJitter.p95LateMs / Math.max(1, schedulerJitter.budgetMs)) * 36 +
      (schedulerJitter.overBudgetCount > 0 ? 12 : 0),
    0,
    48,
  );
  const framePressure = clampNumber(
    (frameTiming.p95DurationMs / Math.max(1, frameTiming.budgetMs)) * 36 +
      (frameTiming.overBudgetCount > 0 ? 12 : 0),
    0,
    48,
  );
  const activityPressure = clampNumber(
    activeInstrumentCount * 2.5 + activeEffectCount * 1.25 + (audioNodeCount ?? 0) / 6,
    0,
    28,
  );
  const renderPressure = clampNumber(
    (renderCosts.totalDurationMs / Math.max(1, frameTiming.budgetMs)) * 18,
    0,
    24,
  );

  const headroomScore = Math.round(
    clampNumber(100 - schedulerPressure - framePressure - activityPressure - renderPressure, 0, 100),
  );

  const rating: HeadroomRating =
    headroomScore >= 75 ? "ample" : headroomScore >= 45 ? "tight" : "critical";

  const snapshot: AppHeadroomSnapshot = {
    activeEffectCount,
    activeInstrumentCount,
    audioNodeCount,
    frameTiming,
    headroomScore,
    recommendations: [],
    rating,
    renderCosts,
    schedulerJitter,
  };

  snapshot.recommendations = buildRecommendations(snapshot);
  return snapshot;
}

