import { describe, expect, test } from "vitest";
import {
  countAudioNodes,
  estimateAppHeadroom,
  summarizeFrameTimings,
  summarizeRenderCosts,
  summarizeSchedulerJitter,
} from "./headroom";

describe("headroom diagnostics", () => {
  test("summarizes timing jitter, frame timing, and render cost hotspots", () => {
    const scheduler = summarizeSchedulerJitter([
      { expectedAtMs: 0, actualAtMs: 2 },
      { expectedAtMs: 8, actualAtMs: 18 },
      { expectedAtMs: 16, actualAtMs: 26 },
    ], 8);

    const frames = summarizeFrameTimings([
      { startAtMs: 0, endAtMs: 10 },
      { startAtMs: 10, endAtMs: 29 },
      { startAtMs: 29, endAtMs: 51 },
    ], 16.7);

    const renders = summarizeRenderCosts([
      { label: "arrangement grid", durationMs: 3.2 },
      { label: "arrangement grid", durationMs: 2.3 },
      { label: "fx overlay", durationMs: 8.8 },
    ]);

    expect(scheduler.sampleCount).toBe(3);
    expect(scheduler.overBudgetCount).toBe(2);
    expect(scheduler.p95LateMs).toBe(10);
    expect(frames.overBudgetCount).toBe(2);
    expect(frames.worstDurationMs).toBe(22);
    expect(renders.bucketCount).toBe(2);
    expect(renders.buckets.find((bucket) => bucket.label === "arrangement grid")?.count).toBe(2);
    expect(renders.totalDurationMs).toBeCloseTo(14.3, 5);
  });

  test("counts distinct tracked audio nodes and estimates headroom", () => {
    const gainA = { id: "gain-a" } as unknown as AudioNode;
    const gainB = { id: "gain-b" } as unknown as AudioNode;

    expect(countAudioNodes([gainA, gainA, gainB, null, undefined])).toBe(2);

    const snapshot = estimateAppHeadroom({
      activeEffectCount: 14,
      activeInstrumentCount: 2,
      audioNodeCount: 72,
      frameTimingSamples: [{ startAtMs: 0, endAtMs: 24 }],
      renderCostSamples: [{ label: "lane editor", durationMs: 19 }],
      schedulerJitterSamples: [{ expectedAtMs: 0, actualAtMs: 18 }],
    });

    expect(snapshot.rating).toBe("critical");
    expect(snapshot.headroomScore).toBeLessThan(45);
    expect(snapshot.recommendations.length).toBeGreaterThan(0);
    expect(snapshot.recommendations.join(" ")).toContain("audio-node lifecycle");
  });
});
