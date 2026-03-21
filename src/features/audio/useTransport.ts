import { useEffect, useMemo, useRef, useState } from "react";
import { buildSpectrumBands, updatePeakHoldBands } from "../diagnostics/runtime";
import type { DrumId, Kit, LaneMixState, LaneSteps, Meter } from "../sequencer/model";
import { DRUM_IDS, getActiveStepCount } from "../sequencer/model";
import {
  applyLaneFxRouting,
  ensureKitBuffers,
  type LaneFxControls,
  type LaneFxState,
  getLiveHitGainForDrum,
  mapMasterVolumeGain,
  mapLanePlaybackSliceDurationSeconds,
  mapLanePitchPlaybackRate,
  getSecondsPerStep,
  type LaneFxRouting,
  MASTER_OUTPUT_GAIN,
  normalizeLaneFxState,
  schedulePlaybackEventThroughLane,
  createLaneFxRouting,
} from "./engine";

interface UseTransportArgs {
  tempo: number;
  masterVolume: number;
  masterBalance: number;
  meter: Meter;
  kit: Kit;
  laneSteps: LaneSteps;
  isPlaying: boolean;
  laneFx?: Partial<Record<DrumId, Partial<LaneFxControls>>>;
  laneMix: LaneMixState;
}

interface TransportState {
  currentStep: number | null;
  readySamples: number;
  totalSamples: number;
  outputLevel: number;
  isClipping: boolean;
  spectrumBands: number[];
  spectrumPeaks: number[];
  schedulerJitterMs: number;
  renderCostMs: number;
}

const lookAheadMs = 25;
const scheduleAheadSeconds = 0.1;

function areLaneFxControlsEqual(a: LaneFxControls, b: LaneFxControls): boolean {
  return (
    a.volume === b.volume &&
    a.pitch === b.pitch &&
    a.low === b.low &&
    a.mid === b.mid &&
    a.high === b.high &&
    a.sampleCut === b.sampleCut &&
    a.delay === b.delay &&
    a.delayFeedback === b.delayFeedback &&
    a.delayTime === b.delayTime &&
    a.delayType === b.delayType &&
    a.reverb === b.reverb &&
    a.reverbRoomSize === b.reverbRoomSize &&
    a.reverbType === b.reverbType &&
    a.distortion === b.distortion &&
    a.driveType === b.driveType &&
    a.distortionType === b.distortionType
  );
}

export function useTransport({
  tempo,
  masterVolume,
  masterBalance,
  meter,
  kit,
  laneSteps,
  isPlaying,
  laneFx,
  laneMix,
}: UseTransportArgs): TransportState {
  const audioContextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const masterPanRef = useRef<StereoPannerNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const routingRef = useRef<LaneFxRouting | null>(null);
  const timerRef = useRef<number | null>(null);
  const meterTimerRef = useRef<number | null>(null);
  const meterDataRef = useRef<Float32Array | null>(null);
  const frequencyDataRef = useRef<Uint8Array | null>(null);
  const peakBandsRef = useRef<number[]>(Array.from({ length: 16 }, () => 0));
  const clipUntilRef = useRef(0);
  const nextNoteTimeRef = useRef(0);
  const stepCounterRef = useRef(0);
  const bufferCacheRef = useRef(new Map<string, AudioBuffer>());
  const appliedLaneFxRef = useRef<LaneFxState | null>(null);
  const appliedTempoRef = useRef<number | null>(null);
  const laneStepsRef = useRef(laneSteps);
  const laneFxRef = useRef(laneFx);
  const laneMixRef = useRef(laneMix);
  const kitRef = useRef(kit);
  const tempoRef = useRef(tempo);
  const masterVolumeRef = useRef(masterVolume);
  const masterBalanceRef = useRef(masterBalance);
  const activeStepCountRef = useRef(getActiveStepCount(meter));
  const lastSchedulerTimestampRef = useRef<number | null>(null);
  const schedulerJitterRef = useRef(0);
  const activeStepCount = useMemo(() => getActiveStepCount(meter), [meter]);
  const [transportState, setTransportState] = useState<TransportState>({
    currentStep: null,
    readySamples: 0,
    totalSamples: DRUM_IDS.length,
    outputLevel: 0,
    isClipping: false,
    spectrumBands: Array.from({ length: 16 }, () => 0),
    spectrumPeaks: Array.from({ length: 16 }, () => 0),
    schedulerJitterMs: 0,
    renderCostMs: 0,
  });

  const ensureAudioNodes = () => {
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
    if (!analyserRef.current) {
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 1024;
      analyserRef.current.smoothingTimeConstant = 0.8;
      frequencyDataRef.current = new Uint8Array(analyserRef.current.frequencyBinCount);
      masterGainRef.current.connect(masterPanRef.current);
      masterPanRef.current.connect(analyserRef.current);
      analyserRef.current.connect(audioContextRef.current.destination);
      meterDataRef.current = new Float32Array(analyserRef.current.fftSize);
    }
    if (!routingRef.current) {
      routingRef.current = createLaneFxRouting(audioContextRef.current, masterGainRef.current);
    }
  };

  const syncLaneFxRouting = () => {
    if (!audioContextRef.current || !masterGainRef.current || !routingRef.current) {
      return;
    }

    const normalizedLaneFx = normalizeLaneFxState(laneFxRef.current);
    const nextTempo = tempoRef.current;
    const previousLaneFx = appliedLaneFxRef.current;
    const previousTempo = appliedTempoRef.current;
    const changedDrums =
      previousLaneFx && previousTempo === nextTempo
        ? DRUM_IDS.filter((drumId) => !areLaneFxControlsEqual(previousLaneFx[drumId], normalizedLaneFx[drumId]))
        : DRUM_IDS;

    if (changedDrums.length > 0) {
      applyLaneFxRouting(
        audioContextRef.current,
        routingRef.current,
        normalizedLaneFx,
        nextTempo,
        changedDrums,
      );
    }

    appliedLaneFxRef.current = normalizedLaneFx;
    appliedTempoRef.current = nextTempo;
    masterGainRef.current.gain.value = MASTER_OUTPUT_GAIN * mapMasterVolumeGain(masterVolume);
    if (masterPanRef.current) {
      masterPanRef.current.pan.value = masterBalanceRef.current / 100;
    }
  };

  const startMetering = () => {
    if (meterTimerRef.current || !analyserRef.current || !meterDataRef.current) {
      return;
    }

    meterTimerRef.current = window.setInterval(() => {
      if (!analyserRef.current || !meterDataRef.current) {
        return;
      }

      analyserRef.current.getFloatTimeDomainData(
        meterDataRef.current as Float32Array<ArrayBuffer>,
      );
      if (frequencyDataRef.current) {
        analyserRef.current.getByteFrequencyData(
          frequencyDataRef.current as Uint8Array<ArrayBuffer>,
        );
      }
      let peak = 0;
      for (const sample of meterDataRef.current) {
        peak = Math.max(peak, Math.abs(sample));
      }

      if (peak >= 0.99) {
        clipUntilRef.current = performance.now() + 900;
      }

      const outputLevel = Math.min(1, peak);
      const isClipping = clipUntilRef.current > performance.now();
      const spectrumBands = buildSpectrumBands(
        frequencyDataRef.current ?? new Uint8Array(0),
      );
      peakBandsRef.current = updatePeakHoldBands(peakBandsRef.current, spectrumBands, 0.004);

      setTransportState((current) => ({
        ...current,
        outputLevel,
        isClipping,
        spectrumBands,
        spectrumPeaks: peakBandsRef.current,
      }));
    }, 60);
  };

  useEffect(() => {
    laneStepsRef.current = laneSteps;
  }, [laneSteps]);

  useEffect(() => {
    laneFxRef.current = laneFx;
  }, [laneFx]);

  useEffect(() => {
    laneMixRef.current = laneMix;
  }, [laneMix]);

  useEffect(() => {
    kitRef.current = kit;
  }, [kit]);

  useEffect(() => {
    tempoRef.current = tempo;
  }, [tempo]);

  useEffect(() => {
    masterVolumeRef.current = masterVolume;
    if (masterGainRef.current) {
      masterGainRef.current.gain.value = MASTER_OUTPUT_GAIN * mapMasterVolumeGain(masterVolume);
    }
  }, [masterVolume]);

  useEffect(() => {
    masterBalanceRef.current = masterBalance;
    if (masterPanRef.current) {
      masterPanRef.current.pan.value = masterBalance / 100;
    }
  }, [masterBalance]);

  useEffect(() => {
    activeStepCountRef.current = activeStepCount;
  }, [activeStepCount]);

  useEffect(() => {
    return () => {
      if (meterTimerRef.current) {
        window.clearInterval(meterTimerRef.current);
        meterTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function ensureBuffers() {
      ensureAudioNodes();
      syncLaneFxRouting();
      startMetering();
      const context = audioContextRef.current;
      if (!context) {
        return;
      }

      const loadResult = await ensureKitBuffers(
        context,
        kit,
        bufferCacheRef.current,
      );

      if (!cancelled) {
        setTransportState((current) => ({
          ...current,
          readySamples: loadResult.readySamples,
          totalSamples: loadResult.totalSamples,
        }));
      }
    }

    void ensureBuffers();

    return () => {
      cancelled = true;
    };
  }, [kit]);

  useEffect(() => {
    syncLaneFxRouting();
  }, [laneFx, tempo]);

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
    syncLaneFxRouting();
    startMetering();

    const scheduleStep = (stepIndex: number, time: number) => {
      for (const drumId of DRUM_IDS) {
        if (
          !laneStepsRef.current[drumId][stepIndex] ||
          !isLaneAudible(drumId, laneMixRef.current)
        ) {
          continue;
        }

        const sample = kitRef.current.samples[drumId];
        const buffer = bufferCacheRef.current.get(sample.url);
        const sampleCut = laneFxRef.current?.[drumId]?.sampleCut ?? 100;
        const playbackRate = mapLanePitchPlaybackRate(laneFxRef.current?.[drumId]?.pitch ?? 0);
        const stopAfterSeconds = buffer
          ? mapLanePlaybackSliceDurationSeconds(buffer.duration, sampleCut, playbackRate)
          : 0;

        if (!buffer || !audioContextRef.current || !masterGainRef.current) {
          continue;
        }
        if (stopAfterSeconds <= 0) {
          continue;
        }

        const laneInputNode = routingRef.current?.lanes[drumId].hitGain ?? masterGainRef.current;
        schedulePlaybackEventThroughLane(
          audioContextRef.current,
          laneInputNode,
          {
            drumId,
            sampleUrl: sample.url,
            stepIndex,
            timeSeconds: time,
            velocity: 1,
          },
          buffer,
          getLiveHitGainForDrum(drumId),
          playbackRate,
          stopAfterSeconds,
        );
      }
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
      const secondsPerStep = getSecondsPerStep(tempoRef.current);

      while (nextNoteTimeRef.current < audioContextRef.current.currentTime + scheduleAheadSeconds) {
        const stepIndex = stepCounterRef.current % activeStepCountRef.current;
        scheduleStep(stepIndex, nextNoteTimeRef.current);
        latestStep = stepIndex;
        stepCounterRef.current += 1;
        nextNoteTimeRef.current += secondsPerStep;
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

export function isLaneAudible(drumId: DrumId, laneMix: LaneMixState): boolean {
  const hasSoloLane = DRUM_IDS.some((candidate) => laneMix[candidate].soloed);
  return hasSoloLane ? laneMix[drumId].soloed : !laneMix[drumId].muted;
}
