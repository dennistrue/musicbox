import { describe, expect, test } from "vitest";
import { FACTORY_KITS, createLaneSteps } from "../sequencer/model";
import {
  analyzeChannelData,
  buildPlaybackEvents,
  createSyntheticReverbImpulseData,
  createDefaultLaneFxState,
  getLaneDelaySeconds,
  mapLaneDelayFeedbackGain,
  mapLaneDelaySendGain,
  mapLaneDelayTimeSeconds,
  mapLaneDelayToneFrequency,
  mapLaneDistortionDrive,
  mapLaneDistortionMixGain,
  mapLaneDistortionMakeupGain,
  mapLaneDriveToneFrequency,
  mapLaneEqGainDb,
  getLoopDuration,
  mapLanePlaybackSliceDurationSeconds,
  mapLanePitchPlaybackRate,
  mapLaneSampleCutDurationSeconds,
  mapMasterBalancePan,
  mapMasterVolumeGain,
  mapLaneReverbSendGain,
  mapLaneReverbSizeMultiplier,
  mapLaneReverbToneFrequency,
  mapLaneVolumeDb,
  mapLaneVolumeGain,
  normalizeLaneFxState,
  renderDelayImpulseKernel,
  renderReverbImpulseKernel,
  shapeDriveSample,
} from "./engine";

function createSineWave(length: number, frequency: number, sampleRate: number): Float32Array {
  return Float32Array.from({ length }, (_, index) =>
    Math.sin((2 * Math.PI * frequency * index) / sampleRate),
  );
}

function getDftMagnitude(signal: Float32Array, bin: number): number {
  let real = 0;
  let imaginary = 0;

  for (let index = 0; index < signal.length; index += 1) {
    const angle = (2 * Math.PI * bin * index) / signal.length;
    real += signal[index] * Math.cos(angle);
    imaginary -= signal[index] * Math.sin(angle);
  }

  return Math.sqrt(real * real + imaginary * imaginary) / signal.length;
}

function findLastAboveThreshold(signal: Float32Array, threshold: number): number {
  for (let index = signal.length - 1; index >= 0; index -= 1) {
    if (Math.abs(signal[index]) >= threshold) {
      return index;
    }
  }

  return -1;
}

function findFirstAboveThreshold(signal: Float32Array, threshold: number): number {
  for (let index = 0; index < signal.length; index += 1) {
    if (Math.abs(signal[index]) >= threshold) {
      return index;
    }
  }

  return -1;
}

function getHarmonicFingerprint(signal: Float32Array, fundamentalBin: number): number[] {
  return [1, 2, 3, 4].map((multiplier) => getDftMagnitude(signal, fundamentalBin * multiplier));
}

function sumAbsoluteValues(signal: Float32Array): number {
  return signal.reduce((sum, sample) => sum + Math.abs(sample), 0);
}

describe("audio engine", () => {
  test("maps lane fx values into musical ranges", () => {
    expect(mapLaneVolumeDb(0)).toBeCloseTo(-24, 5);
    expect(mapLaneVolumeDb(100)).toBeCloseTo(0, 5);
    expect(mapLaneVolumeDb(150)).toBeCloseTo(6, 5);
    expect(mapLaneVolumeGain(100)).toBeCloseTo(1, 5);
    expect(mapLaneEqGainDb(20)).toBe(12);
    expect(mapLaneEqGainDb(-20)).toBe(-12);
    expect(mapLanePitchPlaybackRate(12)).toBeCloseTo(2, 5);
    expect(mapLanePitchPlaybackRate(-12)).toBeCloseTo(0.5, 5);
    expect(mapLaneSampleCutDurationSeconds(1.6, 25)).toBeCloseTo(0.4, 5);
    expect(mapLaneDelaySendGain(50, "kick")).toBeLessThan(mapLaneDelaySendGain(50, "snare"));
    expect(mapLaneReverbSendGain(50, "kick")).toBeLessThan(mapLaneReverbSendGain(50, "snare"));
    expect(mapLaneDelaySendGain(50, "snare", "dub")).toBeGreaterThan(
      mapLaneDelaySendGain(50, "snare", "tight"),
    );
    expect(mapLaneDelayFeedbackGain(50, "snare", "dub")).toBeGreaterThan(
      mapLaneDelayFeedbackGain(50, "snare", "tight"),
    );
    expect(mapLaneDelayToneFrequency("dub")).toBeLessThan(mapLaneDelayToneFrequency("tight"));
    expect(mapLaneReverbToneFrequency("hall")).toBeLessThan(mapLaneReverbToneFrequency("room"));
    expect(mapLaneReverbSizeMultiplier(100)).toBeGreaterThan(mapLaneReverbSizeMultiplier(0));
    expect(mapLaneDistortionDrive(100, "snare", "fuzz")).toBeGreaterThan(
      mapLaneDistortionDrive(100, "snare", "warm"),
    );
    expect(mapLaneDistortionMakeupGain(100, "snare", "fuzz")).toBeLessThan(
      mapLaneDistortionMakeupGain(100, "snare", "warm"),
    );
    expect(mapLaneDriveToneFrequency("fuzz")).toBeLessThan(mapLaneDriveToneFrequency("warm"));
    expect(getLaneDelaySeconds(120)).toBeCloseTo(0.25, 5);
    expect(mapLaneDelayTimeSeconds("1/16", 120)).toBeCloseTo(0.125, 5);
    expect(mapLaneDelayTimeSeconds("3/16", 120)).toBeCloseTo(0.375, 5);
  });

  test("clamps and normalizes lane fx state", () => {
    const state = normalizeLaneFxState({
      kick: {
        volume: 999,
        pitch: -18,
        low: 18,
        mid: -17,
        high: 5.5,
        sampleCut: 140,
        delay: -20,
        delayFeedback: 140,
        delayTime: "3/16",
        delayType: "dub",
        reverb: 44.7,
        reverbRoomSize: -12,
        reverbType: "hall",
        distortion: 12.4,
        driveType: "fuzz",
      },
    });

    expect(state.kick.volume).toBe(150);
    expect(state.kick.pitch).toBe(-12);
    expect(state.kick.low).toBe(12);
    expect(state.kick.mid).toBe(-12);
    expect(state.kick.high).toBe(6);
    expect(state.kick.sampleCut).toBe(100);
    expect(state.kick.delay).toBe(0);
    expect(state.kick.delayFeedback).toBe(100);
    expect(state.kick.delayTime).toBe("3/16");
    expect(state.kick.delayType).toBe("dub");
    expect(state.kick.reverb).toBe(45);
    expect(state.kick.reverbRoomSize).toBe(0);
    expect(state.kick.reverbType).toBe("hall");
    expect(state.kick.distortion).toBe(12);
    expect(state.kick.driveType).toBe("fuzz");
    expect(state.kick.distortionType).toBe("fuzz");
    expect(state.snare).toEqual(createDefaultLaneFxState().snare);
  });

  test("creates a dry default lane fx state", () => {
    const state = createDefaultLaneFxState();

    expect(state).toEqual({
      kick: {
        volume: 100,
        pitch: 0,
        low: 0,
        mid: 0,
        high: 0,
        sampleCut: 100,
        delay: 0,
        delayFeedback: 35,
        delayTime: "1/8",
        delayType: "tight",
        reverb: 0,
        reverbRoomSize: 45,
        reverbType: "room",
        distortion: 0,
        driveType: "warm",
        distortionType: "warm",
      },
      snare: {
        volume: 100,
        pitch: 0,
        low: 0,
        mid: 0,
        high: 0,
        sampleCut: 100,
        delay: 0,
        delayFeedback: 35,
        delayTime: "1/8",
        delayType: "tight",
        reverb: 0,
        reverbRoomSize: 45,
        reverbType: "room",
        distortion: 0,
        driveType: "warm",
        distortionType: "warm",
      },
      hiHat: {
        volume: 100,
        pitch: 0,
        low: 0,
        mid: 0,
        high: 0,
        sampleCut: 100,
        delay: 0,
        delayFeedback: 35,
        delayTime: "1/8",
        delayType: "tight",
        reverb: 0,
        reverbRoomSize: 45,
        reverbType: "room",
        distortion: 0,
        driveType: "warm",
        distortionType: "warm",
      },
    });
  });

  test("keeps drive type neutral when drive amount is zero", () => {
    const samples = [-0.75, -0.25, 0, 0.25, 0.75];

    for (const sample of samples) {
      expect(shapeDriveSample(sample, 0, "warm")).toBeCloseTo(sample, 8);
      expect(shapeDriveSample(sample, 0, "crunch")).toBeCloseTo(sample, 8);
      expect(shapeDriveSample(sample, 0, "fuzz")).toBeCloseTo(sample, 8);
    }
  });

  test("drive adds harmonic content instead of only level loss", () => {
    const sampleRate = 4096;
    const length = 4096;
    const fundamentalBin = 8;
    const source = createSineWave(length, fundamentalBin, sampleRate);
    const warm = source.map((sample) =>
      shapeDriveSample(sample, mapLaneDistortionDrive(70, "snare", "warm"), "warm"),
    );
    const crunch = source.map((sample) =>
      shapeDriveSample(sample, mapLaneDistortionDrive(70, "snare", "crunch"), "crunch"),
    );
    const fuzz = source.map((sample) =>
      shapeDriveSample(sample, mapLaneDistortionDrive(70, "snare", "fuzz"), "fuzz"),
    );
    const drySecondHarmonic = getDftMagnitude(source, fundamentalBin * 2);
    const warmFingerprint = getHarmonicFingerprint(warm, fundamentalBin);
    const crunchFingerprint = getHarmonicFingerprint(crunch, fundamentalBin);
    const fuzzFingerprint = getHarmonicFingerprint(fuzz, fundamentalBin);
    const extreme = [
      shapeDriveSample(0.9, mapLaneDistortionDrive(100, "snare", "warm"), "warm"),
      shapeDriveSample(0.9, mapLaneDistortionDrive(100, "snare", "crunch"), "crunch"),
      shapeDriveSample(0.9, mapLaneDistortionDrive(100, "snare", "fuzz"), "fuzz"),
    ];

    expect(warmFingerprint[1]).toBeGreaterThan(drySecondHarmonic * 4);
    expect(warmFingerprint[0]).toBeGreaterThan(0.1);
    expect(warmFingerprint).not.toEqual(crunchFingerprint);
    expect(crunchFingerprint).not.toEqual(fuzzFingerprint);
    expect(new Set([warmFingerprint.join(","), crunchFingerprint.join(","), fuzzFingerprint.join(",")]).size).toBe(3);
    expect(Math.max(...warm.map((sample) => Math.abs(sample)))).toBeLessThanOrEqual(1);
    expect(Math.max(...crunch.map((sample) => Math.abs(sample)))).toBeLessThanOrEqual(1);
    expect(Math.max(...fuzz.map((sample) => Math.abs(sample)))).toBeLessThanOrEqual(1);
    expect(extreme.every((sample) => Math.abs(sample) <= 2)).toBe(true);
    expect(mapLaneDistortionMixGain(70)).toBeGreaterThan(0);
    expect(mapLaneDistortionMakeupGain(70, "snare", "warm")).toBeGreaterThan(0.4);
  });

  test("delay mix and feedback stay independently controllable", () => {
    const lowMix = renderDelayImpulseKernel(20, 60, "tape", 120, "1/8", 2);
    const mediumMix = renderDelayImpulseKernel(50, 60, "tape", 120, "1/8", 2);
    const highMix = renderDelayImpulseKernel(80, 60, "tape", 120, "1/8", 2);
    const lowFeedback = renderDelayImpulseKernel(60, 20, "tape", 120, "1/8", 2);
    const mediumFeedback = renderDelayImpulseKernel(60, 50, "tape", 120, "1/8", 2);
    const highFeedback = renderDelayImpulseKernel(60, 90, "tape", 120, "1/8", 2);

    expect(findFirstAboveThreshold(highMix, 0.01)).toBe(findFirstAboveThreshold(lowMix, 0.01));
    expect(sumAbsoluteValues(highMix)).toBeGreaterThan(sumAbsoluteValues(mediumMix));
    expect(sumAbsoluteValues(mediumMix)).toBeGreaterThan(sumAbsoluteValues(lowMix));
    expect(findLastAboveThreshold(highFeedback, 0.01)).toBeGreaterThan(
      findLastAboveThreshold(lowFeedback, 0.01),
    );
    expect(findLastAboveThreshold(mediumFeedback, 0.01)).toBeGreaterThan(
      findLastAboveThreshold(lowFeedback, 0.01),
    );
    expect(findLastAboveThreshold(highFeedback, 0.01)).toBeGreaterThan(
      findLastAboveThreshold(mediumFeedback, 0.01),
    );
    expect(highMix.find((sample) => Math.abs(sample) > 0.01)).toBeDefined();
    expect(highFeedback.some((sample) => Math.abs(sample) > 0.01)).toBe(true);
  });

  test("reverb mix and room size stay independently controllable", () => {
    const smallRoomQuietMix = renderReverbImpulseKernel(20, 20, "hall", 4);
    const mediumRoomMediumMix = renderReverbImpulseKernel(50, 50, "hall", 4);
    const largeRoomQuietMix = renderReverbImpulseKernel(20, 80, "hall", 4);
    const smallRoomLoudMix = renderReverbImpulseKernel(80, 20, "hall", 4);
    const largeRoomLoudMix = renderReverbImpulseKernel(80, 80, "hall", 4);

    expect(findFirstAboveThreshold(smallRoomQuietMix, 0.001)).toBe(
      findFirstAboveThreshold(smallRoomLoudMix, 0.001),
    );
    expect(smallRoomQuietMix.length).toBe(smallRoomLoudMix.length);
    expect(sumAbsoluteValues(smallRoomLoudMix)).toBeGreaterThan(
      sumAbsoluteValues(mediumRoomMediumMix),
    );
    expect(sumAbsoluteValues(mediumRoomMediumMix)).toBeGreaterThan(
      sumAbsoluteValues(smallRoomQuietMix),
    );
    expect(findLastAboveThreshold(largeRoomQuietMix, 0.002)).toBeGreaterThan(
      findLastAboveThreshold(smallRoomQuietMix, 0.002),
    );
    expect(findLastAboveThreshold(largeRoomLoudMix, 0.002)).toBeGreaterThan(
      findLastAboveThreshold(smallRoomLoudMix, 0.002),
    );
    expect(sumAbsoluteValues(smallRoomLoudMix)).toBeGreaterThan(
      sumAbsoluteValues(smallRoomQuietMix),
    );
    expect(createSyntheticReverbImpulseData("hall", 80, 44100, 1)[0].length).toBeGreaterThan(
      createSyntheticReverbImpulseData("hall", 20, 44100, 1)[0].length,
    );
  });

  test("sample cut and pitch helpers clamp and stay consistent", () => {
    expect(mapLaneSampleCutDurationSeconds(1.6, -12)).toBeCloseTo(0, 5);
    expect(mapLaneSampleCutDurationSeconds(1.6, 0)).toBeCloseTo(0, 5);
    expect(mapLaneSampleCutDurationSeconds(1.6, 1)).toBeCloseTo(0.016, 5);
    expect(mapLaneSampleCutDurationSeconds(1.6, 50)).toBeCloseTo(0.8, 5);
    expect(mapLaneSampleCutDurationSeconds(1.6, 100)).toBeCloseTo(1.6, 5);
    expect(mapLaneSampleCutDurationSeconds(1.6, 150)).toBeCloseTo(1.6, 5);
    expect(mapLanePitchPlaybackRate(0)).toBeCloseTo(1, 5);
    expect(mapLanePlaybackSliceDurationSeconds(2, 25, mapLanePitchPlaybackRate(12))).toBeCloseTo(
      0.25,
      5,
    );
    expect(mapLanePlaybackSliceDurationSeconds(2, 100, mapLanePitchPlaybackRate(-12))).toBeCloseTo(
      4,
      5,
    );
    expect(mapLanePlaybackSliceDurationSeconds(2, 100, mapLanePitchPlaybackRate(0))).toBeCloseTo(
      2,
      5,
    );
  });

  test("master volume and balance helpers map to musical gain and pan", () => {
    expect(mapMasterVolumeGain(100)).toBeCloseTo(1, 5);
    expect(mapMasterVolumeGain(0)).toBeLessThan(mapMasterVolumeGain(100));
    expect(mapMasterBalancePan(-100)).toBeCloseTo(-1, 5);
    expect(mapMasterBalancePan(0)).toBeCloseTo(0, 5);
    expect(mapMasterBalancePan(100)).toBeCloseTo(1, 5);
    expect(mapMasterBalancePan(220)).toBeCloseTo(1, 5);
  });

  test("builds playback events for the active 4/4 steps", () => {
    const laneSteps = createLaneSteps({
      kick: [true, false, false, false, true, false, false, false, true, false, false, false, true],
      snare: [false, false, false, false, true, false, false, false, false, false, false, false, true],
      hiHat: [true, false, true, false, true, false, true, false],
    });

    const events = buildPlaybackEvents(FACTORY_KITS[0], laneSteps, 120, "4/4");

    expect(events.length).toBeGreaterThan(0);
    expect(events.some((event) => event.drumId === "kick" && event.stepIndex === 0)).toBe(true);
    expect(events.every((event) => event.sampleUrl.length > 0)).toBe(true);
  });

  test("ignores steps 13-16 in 3/4 mode", () => {
    const laneSteps = createLaneSteps({
      hiHat: [
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        true,
        true,
        true,
        true,
      ],
    });

    const events = buildPlaybackEvents(FACTORY_KITS[0], laneSteps, 120, "3/4");

    expect(events).toHaveLength(0);
  });

  test("meter changes keep event windows bounded and ordered", () => {
    const laneSteps = createLaneSteps({
      kick: [true, false, false, false, false, false, false, false, false, false, false, false, true, false, false, true],
      snare: [false, false, false, false, true, false, false, false, false, false, false, false, false, false, true, false],
    });

    const fourFourEvents = buildPlaybackEvents(FACTORY_KITS[0], laneSteps, 120, "4/4");
    const threeFourEvents = buildPlaybackEvents(FACTORY_KITS[0], laneSteps, 120, "3/4");

    expect(fourFourEvents.map((event) => event.timeSeconds)).toEqual(
      [...fourFourEvents.map((event) => event.timeSeconds)].sort((left, right) => left - right),
    );
    expect(threeFourEvents.map((event) => event.timeSeconds)).toEqual(
      [...threeFourEvents.map((event) => event.timeSeconds)].sort((left, right) => left - right),
    );
    expect(fourFourEvents.every((event) => event.timeSeconds < getLoopDuration(120, "4/4"))).toBe(
      true,
    );
    expect(threeFourEvents.every((event) => event.timeSeconds < getLoopDuration(120, "3/4"))).toBe(
      true,
    );
    expect(fourFourEvents.length).toBeGreaterThan(threeFourEvents.length);
    expect(threeFourEvents.every((event) => event.stepIndex < 12)).toBe(true);
  });

  test("analyzes peak, clipping, and heard-event windows from channel data", () => {
    const channelData = new Float32Array(400);
    channelData[10] = 1;
    channelData[210] = 0.4;

    const analysis = analyzeChannelData(
      channelData,
      1000,
      [
        {
          drumId: "kick",
          sampleUrl: "/samples/kick.wav",
          stepIndex: 0,
          timeSeconds: 0,
          velocity: 1,
        },
        {
          drumId: "snare",
          sampleUrl: "/samples/snare.wav",
          stepIndex: 2,
          timeSeconds: 0.2,
          velocity: 1,
        },
      ],
      ["/samples/missing.wav"],
    );

    expect(analysis.peak).toBe(1);
    expect(analysis.clippedSamples).toBe(1);
    expect(analysis.heardEventCount).toBe(2);
    expect(analysis.failedSampleUrls).toEqual(["/samples/missing.wav"]);
    expect(analysis.perDrum.kick.heardCount).toBe(1);
    expect(analysis.perDrum.snare.heardCount).toBe(1);
  });
});
