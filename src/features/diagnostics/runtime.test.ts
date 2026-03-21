import { describe, expect, test } from "vitest";
import {
  appendCrashRecord,
  buildSpectrumBands,
  computeHeadroomSummary,
  createCrashRecord,
  estimateAudioNodeCount,
  restoreCrashLog,
  updatePeakHoldBands,
} from "./runtime";

describe("runtime diagnostics", () => {
  test("builds 16 spectrum bands from analyser data", () => {
    const source = new Uint8Array(32).map((_, index) => index * 8);
    const bands = buildSpectrumBands(source, 16);

    expect(bands).toHaveLength(16);
    expect(bands[0]).toBeGreaterThanOrEqual(0);
    expect(bands.at(-1)).toBeLessThanOrEqual(1);
  });

  test("holds peaks above the current spectrum and decays them", () => {
    expect(updatePeakHoldBands([0.8, 0.2], [0.4, 0.9], 0.1)).toEqual([
      expect.closeTo(0.7, 5),
      0.9,
    ]);
  });

  test("summarizes headroom into safe/caution/hot states", () => {
    expect(
      computeHeadroomSummary({
        activeEffectCount: 2,
        activeInstrumentCount: 1,
        audioNodeCount: estimateAudioNodeCount({ arrangementAudioLanes: 1, effectCount: 2 }),
        clippedRecently: false,
        frameBudgetMs: 16.7,
        frameTimeMs: 11,
        peakOutput: 0.62,
        renderCostMs: 4,
        schedulerJitterMs: 1.1,
      }).status,
    ).toBe("safe");

    expect(
      computeHeadroomSummary({
        activeEffectCount: 18,
        activeInstrumentCount: 1,
        audioNodeCount: 140,
        clippedRecently: true,
        frameBudgetMs: 16.7,
        frameTimeMs: 24,
        peakOutput: 1,
        renderCostMs: 36,
        schedulerJitterMs: 28,
      }).status,
    ).toBe("hot");
  });

  test("keeps audio node estimates stable and monotonic as load increases", () => {
    const baseline = estimateAudioNodeCount({ arrangementAudioLanes: 1, effectCount: 2 });
    const identical = estimateAudioNodeCount({ arrangementAudioLanes: 1, effectCount: 2 });
    const moreEffects = estimateAudioNodeCount({ arrangementAudioLanes: 1, effectCount: 5 });
    const moreLanes = estimateAudioNodeCount({ arrangementAudioLanes: 3, effectCount: 5 });

    expect(identical).toBe(baseline);
    expect(moreEffects).toBeGreaterThan(baseline);
    expect(moreLanes).toBeGreaterThan(moreEffects);
  });

  test("serializes and restores crash records", () => {
    const record = createCrashRecord("error", new Error("Boom"), ["play", "save"]);
    const restored = restoreCrashLog([{ ...record }]);

    expect(restored).toHaveLength(1);
    expect(restored[0]?.message).toBe("Boom");
    expect(appendCrashRecord([], record)).toHaveLength(1);
  });
});
