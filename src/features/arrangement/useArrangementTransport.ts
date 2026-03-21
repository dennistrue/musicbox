import { useEffect, useMemo, useRef, useState } from "react";
import { buildSpectrumBands, updatePeakHoldBands } from "../diagnostics/runtime";
import {
  MASTER_OUTPUT_GAIN,
  getLoopDuration,
  mapLaneEqGainDb,
  mapLaneVolumeGain,
  mapMasterVolumeGain,
  renderPatternBufferOffline,
} from "../audio/engine";
import { FACTORY_KITS, getKitById, type Meter } from "../sequencer/model";
import {
  isArrangementLaneAudible,
  type ArrangementMixerState,
  type DrumLoop,
} from "./model";

interface UseArrangementTransportArgs {
  tempo: number;
  masterVolume: number;
  masterBalance: number;
  meter: Meter;
  drumSteps: Array<string | null>;
  loops: Record<string, DrumLoop>;
  laneMixers: ArrangementMixerState;
  isPlaying: boolean;
}

interface ArrangementTransportState {
  currentStep: number | null;
  outputLevel: number;
  isClipping: boolean;
  readyLoops: number;
  totalLoops: number;
  spectrumBands: number[];
  spectrumPeaks: number[];
  schedulerJitterMs: number;
  renderCostMs: number;
  laneLevels: {
    drums: number;
  };
}

interface ArrangementLaneGraph {
  inputGain: GainNode;
  panNode: StereoPannerNode;
  lowEqFilter: BiquadFilterNode;
  midEqFilter: BiquadFilterNode;
  highEqFilter: BiquadFilterNode;
  compressor: DynamicsCompressorNode;
  outputGain: GainNode;
  analyser: AnalyserNode;
}

interface CachedLoopBuffer {
  buffer: AudioBuffer;
  signature: string;
}

const lookAheadMs = 30;
const scheduleAheadSeconds = 0.12;

function createLoopRenderSignature(loop: DrumLoop, tempo: number, meter: Meter): string {
  return JSON.stringify({
    activeKitId: loop.activeKitId,
    laneFx: loop.laneFx,
    laneMix: loop.laneMix,
    laneSteps: loop.laneSteps,
    meter,
    tempo,
  });
}

function mapArrangementBalance(balance: number): number {
  return Math.min(1, Math.max(-1, balance / 100));
}

function mapCompressionThreshold(compression: number): number {
  return -8 - (compression / 100) * 24;
}

function mapCompressionRatio(compression: number): number {
  return 1 + (compression / 100) * 9;
}

export function useArrangementTransport({
  tempo,
  masterVolume,
  masterBalance,
  meter,
  drumSteps,
  loops,
  laneMixers,
  isPlaying,
}: UseArrangementTransportArgs): ArrangementTransportState {
  const audioContextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const masterPanRef = useRef<StereoPannerNode | null>(null);
  const masterAnalyserRef = useRef<AnalyserNode | null>(null);
  const laneGraphRef = useRef<ArrangementLaneGraph | null>(null);
  const bufferCacheRef = useRef(new Map<string, CachedLoopBuffer>());
  const timerRef = useRef<number | null>(null);
  const meterTimerRef = useRef<number | null>(null);
  const nextNoteTimeRef = useRef(0);
  const stepCounterRef = useRef(0);
  const clipUntilRef = useRef(0);
  const drumStepsRef = useRef(drumSteps);
  const loopsRef = useRef(loops);
  const laneMixersRef = useRef(laneMixers);
  const tempoRef = useRef(tempo);
  const meterRef = useRef(meter);
  const masterVolumeRef = useRef(masterVolume);
  const masterBalanceRef = useRef(masterBalance);
  const meterBufferRef = useRef<Float32Array | null>(null);
  const frequencyBufferRef = useRef<Uint8Array | null>(null);
  const laneMeterBufferRef = useRef<Float32Array | null>(null);
  const peakBandsRef = useRef<number[]>(Array.from({ length: 16 }, () => 0));
  const lastSchedulerTimestampRef = useRef<number | null>(null);
  const schedulerJitterRef = useRef(0);
  const renderCostRef = useRef(0);
  const [transportState, setTransportState] = useState<ArrangementTransportState>({
    currentStep: null,
    outputLevel: 0,
    isClipping: false,
    readyLoops: 0,
    totalLoops: 0,
    spectrumBands: Array.from({ length: 16 }, () => 0),
    spectrumPeaks: Array.from({ length: 16 }, () => 0),
    schedulerJitterMs: 0,
    renderCostMs: 0,
    laneLevels: {
      drums: 0,
    },
  });

  const totalLoops = useMemo(
    () => Array.from(new Set(drumSteps.filter((loopId): loopId is string => Boolean(loopId)))).length,
    [drumSteps],
  );

  function ensureAudioNodes() {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
    }

    if (!masterGainRef.current) {
      masterGainRef.current = audioContextRef.current.createGain();
      masterGainRef.current.gain.value = MASTER_OUTPUT_GAIN;
    }

    if (!masterPanRef.current) {
      masterPanRef.current = audioContextRef.current.createStereoPanner();
      masterPanRef.current.pan.value = masterBalanceRef.current / 100;
    }

    if (!masterAnalyserRef.current) {
      masterAnalyserRef.current = audioContextRef.current.createAnalyser();
      masterAnalyserRef.current.fftSize = 1024;
      masterAnalyserRef.current.smoothingTimeConstant = 0.82;
      meterBufferRef.current = new Float32Array(masterAnalyserRef.current.fftSize);
      frequencyBufferRef.current = new Uint8Array(masterAnalyserRef.current.frequencyBinCount);
      masterGainRef.current.connect(masterPanRef.current);
      masterPanRef.current.connect(masterAnalyserRef.current);
      masterAnalyserRef.current.connect(audioContextRef.current.destination);
    }

    if (!laneGraphRef.current) {
      const context = audioContextRef.current;
      const laneInput = context.createGain();
      const panNode = context.createStereoPanner();
      const lowEq = context.createBiquadFilter();
      lowEq.type = "lowshelf";
      lowEq.frequency.value = 220;
      const midEq = context.createBiquadFilter();
      midEq.type = "peaking";
      midEq.frequency.value = 1_200;
      midEq.Q.value = 0.9;
      const highEq = context.createBiquadFilter();
      highEq.type = "highshelf";
      highEq.frequency.value = 5_600;
      const compressor = context.createDynamicsCompressor();
      const outputGain = context.createGain();
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.76;
      laneMeterBufferRef.current = new Float32Array(analyser.fftSize);

      laneInput.connect(panNode);
      panNode.connect(lowEq);
      lowEq.connect(midEq);
      midEq.connect(highEq);
      highEq.connect(compressor);
      compressor.connect(outputGain);
      outputGain.connect(analyser);
      analyser.connect(masterGainRef.current);

      laneGraphRef.current = {
        inputGain: laneInput,
        panNode,
        lowEqFilter: lowEq,
        midEqFilter: midEq,
        highEqFilter: highEq,
        compressor,
        outputGain,
        analyser,
      };
    }
  }

  function applyLaneMixRouting() {
    if (!laneGraphRef.current || !masterGainRef.current) {
      return;
    }

    const drumsMixer = laneMixersRef.current.drums;
    laneGraphRef.current.outputGain.gain.value =
      isArrangementLaneAudible("drums", laneMixersRef.current)
        ? mapLaneVolumeGain(drumsMixer.level)
        : 0;
    laneGraphRef.current.panNode.pan.value = mapArrangementBalance(drumsMixer.balance);
    laneGraphRef.current.lowEqFilter.gain.value = mapLaneEqGainDb(drumsMixer.low);
    laneGraphRef.current.midEqFilter.gain.value = mapLaneEqGainDb(drumsMixer.mid);
    laneGraphRef.current.highEqFilter.gain.value = mapLaneEqGainDb(drumsMixer.high);
    laneGraphRef.current.compressor.threshold.value = mapCompressionThreshold(
      drumsMixer.compression,
    );
    laneGraphRef.current.compressor.knee.value = 20;
    laneGraphRef.current.compressor.ratio.value = mapCompressionRatio(drumsMixer.compression);
    laneGraphRef.current.compressor.attack.value = 0.003;
    laneGraphRef.current.compressor.release.value = 0.18;
    masterGainRef.current.gain.value =
      MASTER_OUTPUT_GAIN * mapMasterVolumeGain(masterVolumeRef.current);
    if (masterPanRef.current) {
      masterPanRef.current.pan.value = masterBalanceRef.current / 100;
    }
  }

  function startMetering() {
    if (meterTimerRef.current || !masterAnalyserRef.current || !laneGraphRef.current) {
      return;
    }

    meterTimerRef.current = window.setInterval(() => {
      if (
        !masterAnalyserRef.current ||
        !meterBufferRef.current ||
        !laneGraphRef.current?.analyser ||
        !laneMeterBufferRef.current
      ) {
        return;
      }

      masterAnalyserRef.current.getFloatTimeDomainData(
        meterBufferRef.current as Float32Array<ArrayBuffer>,
      );
      if (frequencyBufferRef.current) {
        masterAnalyserRef.current.getByteFrequencyData(
          frequencyBufferRef.current as Uint8Array<ArrayBuffer>,
        );
      }
      laneGraphRef.current.analyser.getFloatTimeDomainData(
        laneMeterBufferRef.current as Float32Array<ArrayBuffer>,
      );

      let masterPeak = 0;
      for (const sample of meterBufferRef.current) {
        masterPeak = Math.max(masterPeak, Math.abs(sample));
      }

      let lanePeak = 0;
      for (const sample of laneMeterBufferRef.current) {
        lanePeak = Math.max(lanePeak, Math.abs(sample));
      }

      if (masterPeak >= 0.99) {
        clipUntilRef.current = performance.now() + 900;
      }

      const spectrumBands = buildSpectrumBands(
        frequencyBufferRef.current ?? new Uint8Array(0),
      );
      peakBandsRef.current = updatePeakHoldBands(peakBandsRef.current, spectrumBands, 0.004);

      setTransportState((current) => ({
        ...current,
        outputLevel: Math.min(1, masterPeak),
        isClipping: clipUntilRef.current > performance.now(),
        spectrumBands,
        spectrumPeaks: peakBandsRef.current,
        renderCostMs: Number(renderCostRef.current.toFixed(2)),
        laneLevels: {
          drums: Math.min(1, lanePeak),
        },
      }));
    }, 60);
  }

  async function ensureLoopBuffers(nextLoops: Record<string, DrumLoop>, nextDrumSteps: Array<string | null>) {
    const referencedLoopIds = Array.from(
      new Set(nextDrumSteps.filter((loopId): loopId is string => Boolean(loopId))),
    );

    const staleLoopIds = Array.from(bufferCacheRef.current.keys()).filter(
      (loopId) => !referencedLoopIds.includes(loopId),
    );
    for (const staleLoopId of staleLoopIds) {
      bufferCacheRef.current.delete(staleLoopId);
    }

    for (const loopId of referencedLoopIds) {
      const loop = nextLoops[loopId];
      if (!loop) {
        continue;
      }

      const signature = createLoopRenderSignature(loop, tempoRef.current, meterRef.current);
      const cached = bufferCacheRef.current.get(loopId);
      if (cached && cached.signature === signature) {
        continue;
      }

      const kit = getKitById(loop.activeKitId) ?? FACTORY_KITS[0];
      const renderStartedAt = performance.now();
      const buffer = await renderPatternBufferOffline({
        kit,
        laneSteps: loop.laneSteps,
        laneFx: loop.laneFx,
        masterVolume: 100,
        meter: meterRef.current,
        tempo: tempoRef.current,
      });
      const renderDuration = performance.now() - renderStartedAt;
      renderCostRef.current =
        renderCostRef.current === 0
          ? renderDuration
          : renderCostRef.current * 0.64 + renderDuration * 0.36;
      bufferCacheRef.current.set(loopId, {
        buffer,
        signature,
      });
    }

    setTransportState((current) => ({
      ...current,
      readyLoops: referencedLoopIds.filter((loopId) => bufferCacheRef.current.has(loopId)).length,
      totalLoops: referencedLoopIds.length,
    }));
  }

  useEffect(() => {
    drumStepsRef.current = drumSteps;
  }, [drumSteps]);

  useEffect(() => {
    loopsRef.current = loops;
  }, [loops]);

  useEffect(() => {
    laneMixersRef.current = laneMixers;
    applyLaneMixRouting();
  }, [laneMixers]);

  useEffect(() => {
    tempoRef.current = tempo;
  }, [tempo]);

  useEffect(() => {
    meterRef.current = meter;
  }, [meter]);

  useEffect(() => {
    masterVolumeRef.current = masterVolume;
    applyLaneMixRouting();
  }, [masterVolume]);

  useEffect(() => {
    masterBalanceRef.current = masterBalance;
    applyLaneMixRouting();
  }, [masterBalance]);

  useEffect(() => {
    let cancelled = false;

    async function warmBuffers() {
      ensureAudioNodes();
      applyLaneMixRouting();
      startMetering();
      await ensureLoopBuffers(loops, drumSteps);
      if (cancelled) {
        return;
      }

      setTransportState((current) => ({
        ...current,
        totalLoops,
      }));
    }

    void warmBuffers();

    return () => {
      cancelled = true;
    };
  }, [drumSteps, loops, meter, tempo, totalLoops]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (meterTimerRef.current) {
        window.clearInterval(meterTimerRef.current);
        meterTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }

      setTransportState((current) => ({
        ...current,
        currentStep: null,
      }));

      return;
    }

    let cancelled = false;

    ensureAudioNodes();
    applyLaneMixRouting();
    startMetering();

    const scheduleStep = (stepIndex: number, timeSeconds: number) => {
      const loopId = drumStepsRef.current[stepIndex];
      if (!loopId || !isArrangementLaneAudible("drums", laneMixersRef.current)) {
        return;
      }

      const cached = bufferCacheRef.current.get(loopId);
      if (!cached || !audioContextRef.current || !laneGraphRef.current) {
        return;
      }

      const source = audioContextRef.current.createBufferSource();
      source.buffer = cached.buffer;
      source.connect(laneGraphRef.current.inputGain);
      source.start(timeSeconds);
    };

    const scheduler = () => {
      if (cancelled || !audioContextRef.current) {
        return;
      }

      const now = performance.now();
      if (lastSchedulerTimestampRef.current !== null) {
        const jitter = Math.abs(now - lastSchedulerTimestampRef.current - lookAheadMs);
        schedulerJitterRef.current = schedulerJitterRef.current * 0.72 + jitter * 0.28;
      }
      lastSchedulerTimestampRef.current = now;

      let latestStep: number | null = null;
      const arrangementStepDuration = getLoopDuration(tempoRef.current, meterRef.current);

      while (
        nextNoteTimeRef.current <
        audioContextRef.current.currentTime + scheduleAheadSeconds
      ) {
        const stepIndex = stepCounterRef.current % drumStepsRef.current.length;
        scheduleStep(stepIndex, nextNoteTimeRef.current);
        latestStep = stepIndex;
        stepCounterRef.current += 1;
        nextNoteTimeRef.current += arrangementStepDuration;
      }

      if (latestStep !== null) {
        setTransportState((current) => ({
          ...current,
          currentStep: latestStep,
          schedulerJitterMs: Number(schedulerJitterRef.current.toFixed(2)),
        }));
      }
    };

    async function startScheduler() {
      const context = audioContextRef.current;
      if (!context) {
        return;
      }

      await ensureLoopBuffers(loopsRef.current, drumStepsRef.current);

      try {
        await context.resume();
      } catch {
        return;
      }

      if (cancelled) {
        return;
      }

      nextNoteTimeRef.current = context.currentTime;
      stepCounterRef.current = 0;
      lastSchedulerTimestampRef.current = performance.now();
      timerRef.current = window.setInterval(scheduler, lookAheadMs);
      scheduler();
    }

    void startScheduler();

    return () => {
      cancelled = true;
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying]);

  return transportState;
}
