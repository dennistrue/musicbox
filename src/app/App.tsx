import {
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { renderPatternOffline } from "../features/audio/engine";
import { useTransport } from "../features/audio/useTransport";
import {
  appendCrashRecord,
  buildSpectrumBands,
  computeHeadroomSummary,
  countActiveDrumEffects,
  countArrangementMixerTweaks,
  countSoloMuteLanes,
  createCrashRecord,
  estimateAudioNodeCount,
  restoreCrashLog,
  type CrashRecord,
} from "../features/diagnostics/runtime";
import {
  ARRANGEMENT_LANE_DEFINITIONS,
  formatArrangementStepLabel,
  getArrangementLaneDefinition,
  getDrumLoopFamilyRootId,
  getLoopColorFamily,
  getOpenDrumLoop,
  getSelectedDrumStepIndex,
  isLinkedDrumLoop,
  isAudioArrangementLane,
  restoreWorkstationState,
  type ArrangementLaneDefinition,
  type ArrangementLaneId,
  type ArrangementMixerSettings,
  type DrumLoop,
  type LoopColorFamily,
  type WorkstationState,
} from "../features/arrangement/model";
import {
  deleteSavedArrangement,
  loadAutosavedWorkstationState,
  loadSavedArrangementsFromStorage,
  saveAutosavedWorkstationState,
  saveSavedArrangementsToStorage,
  upsertSavedArrangement,
  type SavedArrangement,
} from "../features/arrangement/storage";
import { workstationReducer, type WorkstationAction } from "../features/arrangement/state";
import { useArrangementTransport } from "../features/arrangement/useArrangementTransport";
import {
  createDefaultLaneFxSettings,
  createDefaultLaneMixSettings,
  createEmptyLane,
  createLaneFxState,
  createLaneMixState,
  createLaneSteps,
  DRUM_DEFINITIONS,
  DRUM_IDS,
  FACTORY_KITS,
  getActiveStepCount,
  getKitById,
  type DelayTime,
  type DelayType,
  type DistortionType,
  type DrumId,
  type LaneFxSettings,
  type LaneMixSettings,
  type Meter,
} from "../features/sequencer/model";
import type { SequencerAction } from "../features/sequencer/state";

const storageKey = "musicbox.pwa.v1";
const arrangementsStorageKey = "musicbox.arrangements.v1";
const crashLogStorageKey = "musicbox.crash.v1";
const metronomeStorageKey = "musicbox.metronome.v1";
const defaultLaneFx = createDefaultLaneFxSettings();
const defaultLaneMix = createDefaultLaneMixSettings();
const UI_BUILD_LABEL = "v0.2.0-r30";

type GlobalPaneType = "master" | "tempo" | "performance" | "storage";

type ArrangementPanel =
  | {
      type: GlobalPaneType;
    }
  | {
      type: "lane-mixer";
      laneId: "drums";
    }
  | {
      type: "note-editor";
      stepIndex: number;
    }
  | null;

type EditorPanel =
  | {
      type: GlobalPaneType;
    }
  | {
      type: "kits";
    }
  | {
      type: "lane-fx";
      drumId: DrumId;
    }
  | null;

const DISTORTION_TYPES: DistortionType[] = ["warm", "crunch", "fuzz"];
const DELAY_TYPES: DelayType[] = ["tight", "tape", "dub"];
const REVERB_TYPES = ["room", "plate", "hall"] as const;
const DELAY_TIMES: DelayTime[] = ["1/16", "1/8", "3/16"];

const DISTORTION_LABELS: Record<DistortionType, string> = {
  warm: "Warm",
  crunch: "Crunch",
  fuzz: "Fuzz",
};

const DELAY_LABELS: Record<DelayType, string> = {
  tight: "Tight",
  tape: "Tape",
  dub: "Dub",
};

const REVERB_LABELS = {
  room: "Room",
  plate: "Plate",
  hall: "Hall",
} as const;

const DUMMY_LANE_DEFINITIONS = [
  { id: "juno", shortName: "JNO", name: "Juno", icon: "◫", color: "#4a5f8f" },
  { id: "bass", shortName: "BSS", name: "Bass", icon: "▤", color: "#9b8f2d" },
  { id: "voice", shortName: "VOC", name: "Voice", icon: "◌", color: "#b86d78" },
  { id: "samp", shortName: "SMP", name: "Sampler", icon: "▣", color: "#7b6bc1" },
  { id: "loop", shortName: "LOP", name: "Looper", icon: "⟲", color: "#5a7d57" },
  { id: "therm", shortName: "THR", name: "Theremin", icon: "∿", color: "#c98233" },
] as const;

type PreviewTransportState = ReturnType<typeof useTransport>;
type ArrangementTransportState = ReturnType<typeof useArrangementTransport>;

function loadInitialWorkstationState() {
  const baseState = restoreWorkstationState(null);

  if (typeof window === "undefined") {
    return baseState;
  }

  return loadAutosavedWorkstationState(window.localStorage, storageKey, baseState);
}

function loadSavedArrangements(): SavedArrangement[] {
  if (typeof window === "undefined") {
    return [];
  }

  return loadSavedArrangementsFromStorage(window.localStorage, arrangementsStorageKey);
}

function loadCrashRecords(): CrashRecord[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    return restoreCrashLog(JSON.parse(window.localStorage.getItem(crashLogStorageKey) ?? "[]"));
  } catch {
    return [];
  }
}

function loadMetronomeEnabled(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return window.localStorage.getItem(metronomeStorageKey) === "true";
}

function formatSavedAt(savedAt: string): string {
  const date = new Date(savedAt);
  if (Number.isNaN(date.getTime())) {
    return savedAt;
  }

  return date.toLocaleString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    month: "short",
    day: "numeric",
  });
}

function getHeadroomLabel(status: "safe" | "caution" | "hot"): string {
  if (status === "safe") {
    return "Room for more";
  }
  if (status === "caution") {
    return "Getting busy";
  }
  return "Near limit";
}

function getHeadroomHelper(status: "safe" | "caution" | "hot"): string {
  if (status === "safe") {
    return "This browser still has comfortable room for extra instruments and effects.";
  }
  if (status === "caution") {
    return "You can keep layering, but watch timing and peak output as the graph grows.";
  }
  return "This device is close to dropouts. Back off effects or lane count before adding more.";
}

function useFrameTiming() {
  const [frameTimeMs, setFrameTimeMs] = useState(16.7);

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    let frameId = 0;
    let lastTimestamp = 0;
    let smoothed = 16.7;

    const tick = (timestamp: number) => {
      if (lastTimestamp !== 0) {
        const delta = timestamp - lastTimestamp;
        smoothed = smoothed * 0.78 + delta * 0.22;
        setFrameTimeMs(Number(smoothed.toFixed(2)));
      }
      lastTimestamp = timestamp;
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  return frameTimeMs;
}

function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

function formatVolumeDb(value: number): string {
  if (value <= 100) {
    const db = -24 + (value / 100) * 24;
    return `${db === 0 ? "0" : db.toFixed(1)} dB`;
  }

  const db = ((value - 100) / 50) * 6;
  return `+${db.toFixed(1)} dB`;
}

function formatSemitones(value: number): string {
  return `${value > 0 ? "+" : ""}${value} st`;
}

function formatEqDb(value: number): string {
  return `${value > 0 ? "+" : ""}${value} dB`;
}

function isLaneFxActive(laneFx: LaneFxSettings): boolean {
  return (
    laneFx.volume !== defaultLaneFx.volume ||
    laneFx.pitch !== defaultLaneFx.pitch ||
    laneFx.low !== defaultLaneFx.low ||
    laneFx.mid !== defaultLaneFx.mid ||
    laneFx.high !== defaultLaneFx.high ||
    laneFx.sampleCut !== defaultLaneFx.sampleCut ||
    laneFx.delay !== defaultLaneFx.delay ||
    laneFx.delayFeedback !== defaultLaneFx.delayFeedback ||
    laneFx.reverb !== defaultLaneFx.reverb ||
    laneFx.reverbRoomSize !== defaultLaneFx.reverbRoomSize ||
    laneFx.distortion !== defaultLaneFx.distortion
  );
}

function getLaneMixLabel(laneMix: LaneMixSettings): string {
  if (laneMix.soloed) {
    return "Solo";
  }
  if (laneMix.muted) {
    return "Muted";
  }
  return "";
}

function isArrangementMixerActive(mixer: ArrangementMixerSettings): boolean {
  return (
    mixer.level !== 100 ||
    mixer.balance !== 0 ||
    mixer.low !== 0 ||
    mixer.mid !== 0 ||
    mixer.high !== 0 ||
    mixer.compression !== 0 ||
    mixer.muted !== defaultLaneMix.muted ||
    mixer.soloed !== defaultLaneMix.soloed
  );
}

function isPortraitPhoneViewport(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const touchPoints = navigator.maxTouchPoints ?? 0;
  const portrait =
    window.matchMedia?.("(orientation: portrait)").matches ?? window.innerHeight > window.innerWidth;
  const phoneLikeViewport = Math.min(window.innerWidth, window.innerHeight) <= 500;

  return (coarsePointer || touchPoints > 0) && portrait && phoneLikeViewport;
}

interface TypeChipProps<T extends string> {
  activeValue: T;
  ariaLabel: string;
  labels: Record<T, string>;
  onSelect: (value: T) => void;
  values: readonly T[];
}

function TypeChipRow<T extends string>({
  activeValue,
  ariaLabel,
  labels,
  onSelect,
  values,
}: TypeChipProps<T>) {
  return (
    <div className="fx-chip-row" role="group" aria-label={ariaLabel}>
      {values.map((value) => (
        <button
          aria-pressed={activeValue === value}
          className={activeValue === value ? "fx-chip active" : "fx-chip"}
          key={value}
          onClick={() => {
            onSelect(value);
          }}
          type="button"
        >
          {labels[value]}
        </button>
      ))}
    </div>
  );
}

interface MeterChipProps {
  isClipping: boolean;
  label: string;
  outputLevel: number;
}

function OutputMeterChip({ isClipping, label, outputLevel }: MeterChipProps) {
  return (
    <div className="status-chip strong output-meter-chip">
      <span>{label}</span>
      <div className="output-meter-row">
        <strong>{Math.round(outputLevel * 100)}%</strong>
        <div aria-hidden="true" className="output-meter-track">
          <div className="output-meter-fill" style={{ width: `${Math.round(outputLevel * 100)}%` }} />
        </div>
        <span className={isClipping ? "clip-indicator active" : "clip-indicator"}>Clip</span>
      </div>
    </div>
  );
}

interface TransportSliderProps {
  ariaLabel: string;
  label: string;
  max: string;
  min: string;
  onChange: (value: number) => void;
  value: number;
  valueLabel: string;
}

function TransportSlider({
  ariaLabel,
  label,
  max,
  min,
  onChange,
  value,
  valueLabel,
}: TransportSliderProps) {
  return (
    <label className="tempo-control">
      <span>{label}</span>
      <input
        aria-label={ariaLabel}
        className="lane-effect-slider transport-slider"
        max={max}
        min={min}
        onChange={(event) => {
          onChange(Number(event.target.value));
        }}
        type="range"
        value={value}
      />
      <strong>{valueLabel}</strong>
    </label>
  );
}

interface RangeFieldProps {
  ariaLabel: string;
  className?: string;
  label: string;
  max: string;
  min: string;
  onChange: (value: number) => void;
  value: number;
  valueLabel: string;
}

function RangeField({
  ariaLabel,
  className = "lane-effect-slider fx-inline-slider",
  label,
  max,
  min,
  onChange,
  value,
  valueLabel,
}: RangeFieldProps) {
  return (
    <label className="fx-slider-group">
      <div className="fx-inline-metric">
        <span>{label}</span>
        <strong>{valueLabel}</strong>
      </div>
      <input
        aria-label={ariaLabel}
        className={className}
        max={max}
        min={min}
        onChange={(event) => {
          onChange(Number(event.target.value));
        }}
        type="range"
        value={value}
      />
    </label>
  );
}

interface SpectrumMonitorProps {
  bands: number[];
  peaks: number[];
}

function SpectrumMonitor({ bands, peaks }: SpectrumMonitorProps) {
  return (
    <div className="spectrum-monitor" aria-hidden="true">
      {bands.map((band, bandIndex) => (
        <span className="spectrum-band" key={`spectrum-${bandIndex}`}>
          <span className="spectrum-band-fill" style={{ height: `${Math.round(band * 100)}%` }} />
          <span className="spectrum-band-peak" style={{ bottom: `${Math.round((peaks[bandIndex] ?? 0) * 100)}%` }} />
        </span>
      ))}
    </div>
  );
}

interface PerformanceStatProps {
  helper: string;
  label: string;
  value: string;
}

function PerformanceStat({ helper, label, value }: PerformanceStatProps) {
  return (
    <div className="performance-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      <p>{helper}</p>
    </div>
  );
}

function useBeatPulse(isPlaying: boolean, tempo: number) {
  const [pulseActive, setPulseActive] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !isPlaying) {
      setPulseActive(false);
      return;
    }

    let beatTimer: number | null = null;
    let pulseTimer: number | null = null;
    const beatIntervalMs = Math.max(180, (60 / Math.max(tempo, 1)) * 1000);

    const tick = () => {
      setPulseActive(true);
      if (pulseTimer !== null) {
        window.clearTimeout(pulseTimer);
      }
      pulseTimer = window.setTimeout(() => {
        setPulseActive(false);
      }, 180);
      beatTimer = window.setTimeout(tick, beatIntervalMs);
    };

    tick();

    return () => {
      if (beatTimer !== null) {
        window.clearTimeout(beatTimer);
      }
      if (pulseTimer !== null) {
        window.clearTimeout(pulseTimer);
      }
      setPulseActive(false);
    };
  }, [isPlaying, tempo]);

  return pulseActive;
}

function useMetronome({
  enabled,
  isPlaying,
  meter,
  tempo,
  volume,
}: {
  enabled: boolean;
  isPlaying: boolean;
  meter: Meter;
  tempo: number;
  volume: number;
}) {
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || typeof AudioContext === "undefined" || !enabled || !isPlaying) {
      return;
    }

    let beatIndex = 0;
    let cancelled = false;
    let beatTimer: number | null = null;
    const beatsPerBar = meter === "3/4" ? 3 : 4;

    async function tick() {
      if (cancelled) {
        return;
      }

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext();
      }

      try {
        await audioContextRef.current.resume();
      } catch {
        return;
      }

      if (cancelled || !audioContextRef.current) {
        return;
      }

      const context = audioContextRef.current;
      const now = context.currentTime;
      const accent = beatIndex % beatsPerBar === 0;
      const volumeScale = Math.max(0, Math.min(1, volume / 100));
      const targetGain = accent ? 0.1 * volumeScale : 0.06 * volumeScale;
      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.type = "triangle";
      oscillator.frequency.value = accent ? 1480 : 1120;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, targetGain), now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.1);

      beatIndex += 1;
      beatTimer = window.setTimeout(tick, Math.max(180, (60 / Math.max(tempo, 1)) * 1000));
    }

    void tick();

    return () => {
      cancelled = true;
      if (beatTimer !== null) {
        window.clearTimeout(beatTimer);
      }
    };
  }, [enabled, isPlaying, meter, tempo, volume]);
}

interface SwipeDismissPaneProps {
  ariaLabel: string;
  children: ReactNode;
  className?: string;
  onClose: () => void;
  style?: CSSProperties;
}

function SwipeDismissPane({
  ariaLabel,
  children,
  className = "fx-pane card",
  onClose,
  style,
}: SwipeDismissPaneProps) {
  const swipeStateRef = useRef<{
    dragging: boolean;
    pointerId: number;
    startX: number;
    startY: number;
  } | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isTrackingSwipe, setIsTrackingSwipe] = useState(false);

  const clearSwipe = (shouldResetOffset = true) => {
    swipeStateRef.current = null;
    setIsDragging(false);
    setIsTrackingSwipe(false);
    if (shouldResetOffset) {
      setDragOffset(0);
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    const target = event.target as HTMLElement;
    if (
      target.closest("button, input, select, textarea") &&
      !target.closest("[data-swipe-handle='true']")
    ) {
      return;
    }

    swipeStateRef.current = {
      dragging: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
    };
    setIsTrackingSwipe(true);
  };

  useEffect(() => {
    if (!isTrackingSwipe) {
      return undefined;
    }

    const handlePointerMove = (event: PointerEvent) => {
      const swipe = swipeStateRef.current;
      if (!swipe || swipe.pointerId !== event.pointerId) {
        return;
      }

      const deltaX = event.clientX - swipe.startX;
      const deltaY = event.clientY - swipe.startY;

      if (!swipe.dragging) {
        if (Math.hypot(deltaX, deltaY) < 10) {
          return;
        }

        if (Math.abs(deltaX) <= Math.abs(deltaY) || deltaX > 0) {
          clearSwipe();
          return;
        }

        swipe.dragging = true;
        setIsDragging(true);
      }

      if (event.cancelable) {
        event.preventDefault();
      }

      setDragOffset(Math.max(-320, Math.min(0, deltaX)));
    };

    const handlePointerComplete = (event: PointerEvent) => {
      const swipe = swipeStateRef.current;
      if (!swipe || swipe.pointerId !== event.pointerId) {
        return;
      }

      const deltaX = event.clientX - swipe.startX;
      const shouldClose = (swipe.dragging && deltaX <= -72) || deltaX <= -108;
      clearSwipe();
      if (shouldClose) {
        onClose();
      }
    };

    const handlePointerCancel = (event: PointerEvent) => {
      const swipe = swipeStateRef.current;
      if (!swipe || swipe.pointerId !== event.pointerId) {
        return;
      }

      clearSwipe();
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: false });
    window.addEventListener("pointerup", handlePointerComplete);
    window.addEventListener("pointercancel", handlePointerCancel);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerComplete);
      window.removeEventListener("pointercancel", handlePointerCancel);
    };
  }, [isTrackingSwipe, onClose]);

  const handlePointerCancel = (event: ReactPointerEvent<HTMLElement>) => {
    const swipe = swipeStateRef.current;
    if (!swipe || swipe.pointerId !== event.pointerId) {
      return;
    }
    clearSwipe();
  };

  const paneStyle: CSSProperties = {
    ...style,
    transform: dragOffset === 0 ? undefined : `translateX(${dragOffset}px)`,
  };

  return (
    <section
      aria-label={ariaLabel}
      className={[className, isDragging ? "is-dragging" : ""].filter(Boolean).join(" ")}
      onPointerCancel={handlePointerCancel}
      onPointerDown={handlePointerDown}
      role="dialog"
      style={paneStyle}
    >
      <div aria-hidden="true" className="fx-swipe-handle" data-swipe-handle="true" />
      {children}
    </section>
  );
}

interface GlobalRailProps {
  activePane: GlobalPaneType | null;
  children?: ReactNode;
  headroomScore: number;
  headroomStatus: "safe" | "caution" | "hot";
  isClipping: boolean;
  isPlaying: boolean;
  meter: Meter;
  onOpenPane: (pane: GlobalPaneType) => void;
  onTogglePlay: () => void;
  outputLevel: number;
  tempo: number;
}

function GlobalRail({
  activePane,
  children,
  headroomScore,
  headroomStatus,
  isClipping,
  isPlaying,
  meter,
  onOpenPane,
  onTogglePlay,
  outputLevel,
  tempo,
}: GlobalRailProps) {
  const pulseActive = useBeatPulse(isPlaying, tempo);
  const volumeRingStyle = {
    "--ring-color": isClipping ? "#cf3f34" : "#d95d39",
    "--ring-progress": `${Math.max(10, Math.round(outputLevel * 360))}deg`,
  } as CSSProperties;
  const tempoRingStyle = {
    "--ring-color": pulseActive ? "#d95d39" : "rgba(217, 93, 57, 0.26)",
    "--ring-progress": "360deg",
  } as CSSProperties;
  const performanceRingStyle = {
    "--ring-color":
      headroomStatus === "safe"
        ? "#1b998b"
        : headroomStatus === "caution"
          ? "#cf9d2b"
          : "#cf3f34",
    "--ring-progress": `${Math.max(24, Math.round((headroomScore / 100) * 360))}deg`,
  } as CSSProperties;

  return (
    <section
      className={[
        "transport-card",
        "card",
        "inset-card",
        "workstation-transport",
        activePane ? "expanded" : "",
      ].join(" ")}
    >
      {activePane ? (
        <div className="global-rail-panel">
          <div className="global-pane-shell card" data-global-pane-surface="true">
            {children}
          </div>
        </div>
      ) : null}

      <div className="global-rail-icons">
        <button
          aria-label={isPlaying ? "Stop" : "Play"}
          className={["global-rail-button", "global-rail-play", isPlaying ? "is-playing" : ""]
            .filter(Boolean)
            .join(" ")}
          onClick={onTogglePlay}
          type="button"
        >
          <span
            aria-hidden="true"
            className={[
              "global-rail-play-glyph",
              isPlaying ? "is-stop" : "is-play",
            ].join(" ")}
          />
        </button>
        <button
          aria-label="Open master controls"
          className={[
            "global-rail-button",
            "global-rail-ring",
            "volume",
            activePane === "master" ? "active" : "",
            isClipping ? "is-clipping" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onClick={() => {
            onOpenPane("master");
          }}
          style={volumeRingStyle}
          type="button"
        >
          <span aria-hidden="true" className="global-rail-badge">
            <span className="global-rail-label">MSTR</span>
          </span>
        </button>
        <button
          aria-label="Open tempo controls"
          className={[
            "global-rail-button",
            "global-rail-ring",
            "tempo",
            activePane === "tempo" ? "active" : "",
            pulseActive ? "is-pulsing" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onClick={() => {
            onOpenPane("tempo");
          }}
          style={tempoRingStyle}
          type="button"
        >
          <span aria-hidden="true" className="global-rail-ring-copy">
            <span className="global-rail-tempo-text">{tempo}</span>
            <span className="global-rail-meter-text">{meter}</span>
          </span>
        </button>
        <button
          aria-label="Open performance controls"
          className={[
            "global-rail-button",
            "global-rail-ring",
            "performance",
            activePane === "performance" ? "active" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onClick={() => {
            onOpenPane("performance");
          }}
          style={performanceRingStyle}
          type="button"
        >
          <span aria-hidden="true" className="global-rail-badge">
            <span className="global-rail-cpu-text">{headroomScore}</span>
          </span>
        </button>
        <button
          aria-label="Open save and load"
          className={[
            "global-rail-button",
            "global-rail-settings",
            activePane === "storage" ? "active" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onClick={() => {
            onOpenPane("storage");
          }}
          type="button"
        >
          <span aria-hidden="true" className="global-rail-disk" />
        </button>
      </div>
    </section>
  );
}

interface MasterPaneProps {
  balance: number;
  bands: number[];
  isClipping: boolean;
  onBalanceChange: (value: number) => void;
  onClose: () => void;
  onVolumeChange: (value: number) => void;
  outputLevel: number;
  peaks: number[];
  volume: number;
}

function MasterPane({
  balance,
  bands,
  isClipping,
  onBalanceChange,
  onClose,
  onVolumeChange,
  outputLevel,
  peaks,
  volume,
}: MasterPaneProps) {
  return (
    <div className="global-pane-content">
      <div className="panel-header">
        <h2>Master</h2>
        <button className="button-ghost fx-pane-chip" onClick={onClose} type="button">
          Close
        </button>
      </div>

      <OutputMeterChip isClipping={isClipping} label="Output" outputLevel={outputLevel} />

      <div className="fx-slider-stack">
        <RangeField
          ariaLabel="Master volume"
          label="Volume"
          max="150"
          min="0"
          onChange={onVolumeChange}
          value={volume}
          valueLabel={formatVolumeDb(volume)}
        />
        <RangeField
          ariaLabel="Master balance"
          label="Balance"
          max="100"
          min="-100"
          onChange={onBalanceChange}
          value={balance}
          valueLabel={`${balance > 0 ? "R" : balance < 0 ? "L" : "C"}${Math.abs(balance)}`}
        />
      </div>

      <section className="lane-effect-card fx-stack-card global-spectrum-card">
        <div className="lane-effect-head">
          <div>
            <p className="panel-kicker">Spectrum</p>
          </div>
          <strong>{isClipping ? "Clip" : "Live"}</strong>
        </div>
        <SpectrumMonitor bands={bands} peaks={peaks} />
      </section>
    </div>
  );
}

interface TempoPaneProps {
  isMetronomeEnabled: boolean;
  isPlaying: boolean;
  meter: Meter;
  onClose: () => void;
  onMeterChange: (value: Meter) => void;
  onTapTempo: () => void;
  onTempoChange: (value: number) => void;
  onMetronomeVolumeChange: (value: number) => void;
  onToggleMetronome: () => void;
  tempo: number;
  metronomeVolume: number;
}

function TempoPane({
  isMetronomeEnabled,
  isPlaying,
  meter,
  metronomeVolume,
  onClose,
  onMeterChange,
  onMetronomeVolumeChange,
  onTapTempo,
  onTempoChange,
  onToggleMetronome,
  tempo,
}: TempoPaneProps) {
  const pulseActive = useBeatPulse(isPlaying, tempo);

  return (
    <div className="global-pane-content">
      <div className="panel-header">
        <h2>Tempo</h2>
        <button className="button-ghost fx-pane-chip" onClick={onClose} type="button">
          Close
        </button>
      </div>

      <div className={["tempo-hero-card", pulseActive ? "is-pulsing" : ""].filter(Boolean).join(" ")}>
        <strong>{tempo}</strong>
        <span>{meter}</span>
      </div>

      <div className="tempo-pane-actions">
        <button className="button-secondary" onClick={onTapTempo} type="button">
          Tap tempo
        </button>
        <button
          aria-pressed={isMetronomeEnabled}
          className={isMetronomeEnabled ? "button-ghost active" : "button-ghost"}
          onClick={onToggleMetronome}
          type="button"
        >
          {isMetronomeEnabled ? "Metronome on" : "Metronome off"}
        </button>
      </div>

      <TransportSlider
        ariaLabel="Tempo"
        label="Tempo"
        max="180"
        min="60"
        onChange={onTempoChange}
        value={tempo}
        valueLabel={`${tempo} BPM`}
      />

      <RangeField
        ariaLabel="Metronome volume"
        label="Metro vol"
        max="100"
        min="0"
        onChange={onMetronomeVolumeChange}
        value={metronomeVolume}
        valueLabel={`${metronomeVolume}%`}
      />

      <div className="global-meter-stack">
        <span className="inline-label">Meter</span>
        <div className="meter-inline">
          {(["4/4", "3/4"] as const).map((candidateMeter) => (
            <button
              aria-pressed={meter === candidateMeter}
              className={meter === candidateMeter ? "toggle active" : "toggle"}
              key={candidateMeter}
              onClick={() => {
                onMeterChange(candidateMeter);
              }}
              type="button"
            >
              {candidateMeter}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

interface PerformancePaneProps {
  crashRecords: CrashRecord[];
  headroomScore: number;
  headroomStatus: "safe" | "caution" | "hot";
  metrics: Array<{ helper: string; label: string; value: string }>;
  onClearCrashes: () => void;
  onClose: () => void;
}

function PerformancePane({
  crashRecords,
  headroomScore,
  headroomStatus,
  metrics,
  onClearCrashes,
  onClose,
}: PerformancePaneProps) {
  return (
    <div className="global-pane-content">
      <div className="panel-header">
        <h2>CPU</h2>
        <button className="button-ghost fx-pane-chip" onClick={onClose} type="button">
          Close
        </button>
      </div>

      <div className={["headroom-hero", `status-${headroomStatus}`].join(" ")}>
        <strong>{headroomScore}</strong>
        <span>{getHeadroomLabel(headroomStatus)}</span>
        <p>{getHeadroomHelper(headroomStatus)}</p>
      </div>

      <div className="performance-stat-grid">
        {metrics.map((metric) => (
          <PerformanceStat
            helper={metric.helper}
            key={metric.label}
            label={metric.label}
            value={metric.value}
          />
        ))}
      </div>

      <section className="lane-effect-card fx-stack-card crash-log-card">
        <div className="lane-effect-head">
          <div>
            <p className="panel-kicker">Crash log</p>
            <h3>Recent faults</h3>
          </div>
          <button className="button-ghost fx-pane-chip" onClick={onClearCrashes} type="button">
            Clear
          </button>
        </div>

        <div className="crash-log-list">
          {crashRecords.length === 0 ? (
            <span className="crash-log-empty">No captured crashes.</span>
          ) : (
            crashRecords.slice(0, 4).map((record) => (
              <article className="crash-log-item" key={record.id}>
                <strong>{record.message}</strong>
                <span>{formatSavedAt(record.timestamp)}</span>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

interface StoragePaneProps {
  draftName: string;
  onClose: () => void;
  onDelete: (id: string) => void;
  onDraftNameChange: (value: string) => void;
  onLoad: (id: string) => void;
  onSave: () => void;
  savedArrangements: SavedArrangement[];
}

function StoragePane({
  draftName,
  onClose,
  onDelete,
  onDraftNameChange,
  onLoad,
  onSave,
  savedArrangements,
}: StoragePaneProps) {
  return (
    <div className="global-pane-content">
      <div className="panel-header">
        <h2>Save / Load</h2>
        <button className="button-ghost fx-pane-chip" onClick={onClose} type="button">
          Close
        </button>
      </div>

      <label className="field">
        <span>Name</span>
        <input
          aria-label="Arrangement name"
          onChange={(event) => {
            onDraftNameChange(event.target.value);
          }}
          type="text"
          value={draftName}
        />
      </label>

      <button className="button-primary" onClick={onSave} type="button">
        Save arrangement
      </button>

      <div className="saved-arrangement-list">
        {savedArrangements.length === 0 ? (
          <div className="saved-arrangement-empty">No saved arrangements yet.</div>
        ) : (
          savedArrangements.map((entry) => (
            <article className="saved-arrangement-item" key={entry.id}>
              <div className="saved-arrangement-copy">
                <strong>{entry.name}</strong>
                <span>Updated {formatSavedAt(entry.savedAt)}</span>
              </div>
              <div className="saved-arrangement-actions">
                <button className="button-secondary" onClick={() => onLoad(entry.id)} type="button">
                  Load
                </button>
                <button className="button-ghost" onClick={() => onDelete(entry.id)} type="button">
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}

interface ArrangementViewProps {
  buildLabel: string;
  crashRecords: CrashRecord[];
  headroomMetrics: Array<{ helper: string; label: string; value: string }>;
  headroomScore: number;
  headroomStatus: "safe" | "caution" | "hot";
  isPlaying: boolean;
  isMetronomeEnabled: boolean;
  metronomeVolume: number;
  onClearCrashes: () => void;
  onDeleteSavedArrangement: (id: string) => void;
  onDispatch: (action: WorkstationAction) => void;
  onLoadSavedArrangement: (id: string) => void;
  onSaveArrangement: () => void;
  onSavedArrangementNameChange: (value: string) => void;
  onMetronomeVolumeChange: (value: number) => void;
  onTapTempo: () => void;
  onTogglePlay: () => void;
  onToggleMetronome: () => void;
  savedArrangementDraft: string;
  savedArrangements: SavedArrangement[];
  state: WorkstationState;
  transport: ArrangementTransportState;
}

function ArrangementView({
  buildLabel,
  crashRecords,
  headroomMetrics,
  headroomScore,
  headroomStatus,
  isPlaying,
  isMetronomeEnabled,
  metronomeVolume,
  onClearCrashes,
  onDeleteSavedArrangement,
  onDispatch,
  onLoadSavedArrangement,
  onSaveArrangement,
  onSavedArrangementNameChange,
  onMetronomeVolumeChange,
  onTapTempo,
  onTogglePlay,
  onToggleMetronome,
  savedArrangementDraft,
  savedArrangements,
  state,
  transport,
}: ArrangementViewProps) {
  const [activePanel, setActivePanel] = useState<ArrangementPanel>(null);
  const [isLoopSelectionActive, setIsLoopSelectionActive] = useState(false);
  const loopGestureRef = useRef<{
    longPressTimer: number | null;
    pointerId: number;
    startX: number;
    startY: number;
    stepIndex: number;
    dragging: boolean;
    longPressTriggered: boolean;
  } | null>(null);
  const suppressLoopClickRef = useRef(false);
  const [dragTargetStepIndex, setDragTargetStepIndex] = useState<number | null>(null);
  const selectedStepIndex = state.arrangement.selectedCell?.stepIndex ?? null;
  const selectedDrumStepIndex = getSelectedDrumStepIndex(state);
  const selectedLoopId =
    typeof selectedDrumStepIndex === "number"
      ? state.arrangement.drumSteps[selectedDrumStepIndex]
      : null;
  const selectedLoop = selectedLoopId ? state.arrangement.loops[selectedLoopId] ?? null : null;
  const drumLaneDefinition = getArrangementLaneDefinition("drums");
  const drumLaneMeter = transport.laneLevels.drums;
  const drumLaneMixer = state.arrangement.laneMixers.drums;
  const drumLoopLinkGroups = useMemo(() => {
    const groups = new Map<string, number[]>();

    state.arrangement.drumSteps.forEach((loopId, stepIndex) => {
      if (!loopId) {
        return;
      }

      const loop = state.arrangement.loops[loopId];
      if (!loop) {
        return;
      }

      const rootId = getDrumLoopFamilyRootId(loop);
      groups.set(rootId, [...(groups.get(rootId) ?? []), stepIndex]);
    });

    return groups;
  }, [state.arrangement.drumSteps, state.arrangement.loops]);
  const layoutOnlyLanes = ARRANGEMENT_LANE_DEFINITIONS.filter(
    (lane) => lane.kind === "layout" && lane.id !== "notes",
  );
  const activeGlobalPane =
    activePanel?.type === "master" ||
    activePanel?.type === "tempo" ||
    activePanel?.type === "performance" ||
    activePanel?.type === "storage"
      ? activePanel.type
      : null;

  function openMixerPane() {
    setActivePanel({
      type: "lane-mixer",
      laneId: "drums",
    });
  }

  function openGlobalPane(type: GlobalPaneType) {
    setActivePanel((current) => (current?.type === type ? null : { type }));
  }

  function handleDrumCellPress(stepIndex: number) {
    const loopId = state.arrangement.drumSteps[stepIndex];

    if (suppressLoopClickRef.current) {
      suppressLoopClickRef.current = false;
      return;
    }

    if (selectedLoopId && isLoopSelectionActive) {
      if (stepIndex === selectedDrumStepIndex && loopId) {
        onDispatch({
          type: "open-drum-loop-step",
          stepIndex,
        });
        return;
      }

      if (!loopId) {
        onDispatch({
          type: "copy-selected-loop-step",
          stepIndex,
        });
        return;
      }

      onDispatch({
        type: "select-arrangement-cell",
        laneId: "drums",
        stepIndex,
      });
      return;
    }

    onDispatch({
      type: "open-drum-loop-step",
      stepIndex,
    });
  }

  function handleNoteCellPress(stepIndex: number) {
    setIsLoopSelectionActive(false);
    onDispatch({
      type: "open-note-step",
      stepIndex,
    });
    setActivePanel({
      type: "note-editor",
      stepIndex,
    });
  }

  function closeActivePanel() {
    setActivePanel(null);
  }

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const clearGesture = () => {
      const gesture = loopGestureRef.current;
      if (gesture && gesture.longPressTimer !== null) {
        window.clearTimeout(gesture.longPressTimer);
      }
      loopGestureRef.current = null;
      setDragTargetStepIndex(null);
    };

    const handlePointerMove = (event: PointerEvent) => {
      const gesture = loopGestureRef.current;
      if (!gesture || gesture.pointerId !== event.pointerId) {
        return;
      }

      const deltaX = event.clientX - gesture.startX;
      const deltaY = event.clientY - gesture.startY;
      const movedEnough = Math.hypot(deltaX, deltaY) > 12;

      if (!gesture.longPressTriggered) {
        if (movedEnough && gesture.longPressTimer !== null) {
          window.clearTimeout(gesture.longPressTimer);
          gesture.longPressTimer = null;
        }
        return;
      }

      if (!isLoopSelectionActive || selectedDrumStepIndex !== gesture.stepIndex || !selectedLoopId) {
        return;
      }

      if (!gesture.dragging && !movedEnough) {
        return;
      }

      gesture.dragging = true;
      suppressLoopClickRef.current = true;
      const element = document.elementFromPoint(event.clientX, event.clientY);
      const targetStep = element?.closest<HTMLElement>("[data-arrangement-step='true']");
      if (!targetStep || targetStep.dataset.laneId !== "drums") {
        setDragTargetStepIndex(null);
        return;
      }

      const nextStepIndex = Number(targetStep.dataset.stepIndex);
      setDragTargetStepIndex(Number.isNaN(nextStepIndex) ? null : nextStepIndex);
    };

    const handlePointerComplete = (event: PointerEvent) => {
      const gesture = loopGestureRef.current;
      if (!gesture || gesture.pointerId !== event.pointerId) {
        return;
      }

      if (gesture.longPressTimer !== null) {
        window.clearTimeout(gesture.longPressTimer);
      }

      if (
        gesture.dragging &&
        dragTargetStepIndex !== null &&
        selectedDrumStepIndex !== null &&
        dragTargetStepIndex !== selectedDrumStepIndex
      ) {
        onDispatch({
          type: "move-selected-loop-step",
          stepIndex: dragTargetStepIndex,
        });
      }

      clearGesture();
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerComplete);
    window.addEventListener("pointercancel", clearGesture);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerComplete);
      window.removeEventListener("pointercancel", clearGesture);
    };
  }, [dragTargetStepIndex, isLoopSelectionActive, onDispatch, selectedDrumStepIndex, selectedLoopId]);

  function handleLoopPointerDown(
    event: ReactPointerEvent<HTMLButtonElement>,
    stepIndex: number,
  ) {
    const loopId = state.arrangement.drumSteps[stepIndex];
    if (!loopId) {
      return;
    }

    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    const isAlreadySelected = isLoopSelectionActive && selectedDrumStepIndex === stepIndex;
    loopGestureRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      stepIndex,
      dragging: false,
      longPressTriggered: isAlreadySelected,
      longPressTimer: null,
    };

    if (!isAlreadySelected) {
      loopGestureRef.current.longPressTimer = window.setTimeout(() => {
        suppressLoopClickRef.current = true;
        setIsLoopSelectionActive(true);
        onDispatch({
          type: "select-arrangement-cell",
          laneId: "drums",
          stepIndex,
        });
        if (loopGestureRef.current?.stepIndex === stepIndex) {
          loopGestureRef.current.longPressTriggered = true;
          loopGestureRef.current.longPressTimer = null;
        }
      }, 280);
    }
  }

  function renderGlobalPane() {
    switch (activeGlobalPane) {
      case "master":
        return (
          <MasterPane
            balance={state.masterBalance}
            bands={transport.spectrumBands}
            isClipping={transport.isClipping}
            onBalanceChange={(balance) => {
              onDispatch({
                type: "set-master-balance",
                balance,
              });
            }}
            onClose={closeActivePanel}
            onVolumeChange={(volume) => {
              onDispatch({
                type: "sequencer",
                action: {
                  type: "set-master-volume",
                  volume,
                },
              });
            }}
            outputLevel={transport.outputLevel}
            peaks={transport.spectrumPeaks}
            volume={state.masterVolume}
          />
        );
      case "tempo":
        return (
          <TempoPane
            isMetronomeEnabled={isMetronomeEnabled}
            isPlaying={isPlaying}
            meter={state.meter}
            metronomeVolume={metronomeVolume}
            onClose={closeActivePanel}
            onMeterChange={(meter) => {
              onDispatch({
                type: "sequencer",
                action: {
                  type: "set-meter",
                  meter,
                },
              });
            }}
            onMetronomeVolumeChange={onMetronomeVolumeChange}
            onTapTempo={onTapTempo}
            onTempoChange={(tempo) => {
              onDispatch({
                type: "sequencer",
                action: {
                  type: "set-tempo",
                  tempo,
                },
              });
            }}
            onToggleMetronome={onToggleMetronome}
            tempo={state.tempo}
          />
        );
      case "performance":
        return (
          <PerformancePane
            crashRecords={crashRecords}
            headroomScore={headroomScore}
            headroomStatus={headroomStatus}
            metrics={headroomMetrics}
            onClearCrashes={onClearCrashes}
            onClose={closeActivePanel}
          />
        );
      case "storage":
        return (
          <StoragePane
            draftName={savedArrangementDraft}
            onClose={closeActivePanel}
            onDelete={onDeleteSavedArrangement}
            onDraftNameChange={onSavedArrangementNameChange}
            onLoad={onLoadSavedArrangement}
            onSave={onSaveArrangement}
            savedArrangements={savedArrangements}
          />
        );
      default:
        return null;
    }
  }

  return (
    <section
      className={[
        "app-frame",
        "card",
        "workstation-frame",
        activeGlobalPane ? "global-expanded" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <GlobalRail
        activePane={activeGlobalPane}
        headroomScore={headroomScore}
        headroomStatus={headroomStatus}
        isClipping={transport.isClipping}
        isPlaying={isPlaying}
        meter={state.meter}
        onOpenPane={openGlobalPane}
        onTogglePlay={onTogglePlay}
        outputLevel={transport.outputLevel}
        tempo={state.tempo}
      >
        {renderGlobalPane()}
      </GlobalRail>

      <section className="stage-shell card inset-card workstation-stage arrangement-stage">
        {selectedLoop && isLoopSelectionActive ? (
          <button
            aria-label="Delete selected loop"
            className="arrangement-trash-button"
            onClick={() => {
              setIsLoopSelectionActive(false);
              onDispatch({
                type: "delete-selected-loop",
              });
            }}
            type="button"
          >
            ⌫
          </button>
        ) : null}

        <div className="arrangement-scroll-region">
          <div
            className="arrangement-grid"
            style={{ "--lane-count": ARRANGEMENT_LANE_DEFINITIONS.length } as CSSProperties}
          >
            <div
              className="arrangement-lane-row"
              style={{ "--lane-color": drumLaneDefinition.color } as CSSProperties}
            >
              <button
                aria-label="Open drums arrangement mixer"
                className={[
                  "lane-meta",
                  "lane-meta-button",
                  activePanel?.type === "lane-mixer" ? "active" : "",
                  isArrangementMixerActive(drumLaneMixer) ? "has-fx" : "",
                  drumLaneMixer.muted ? "is-muted" : "",
                  drumLaneMixer.soloed ? "is-soloed" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={openMixerPane}
                type="button"
              >
                <span className="lane-icon">{drumLaneDefinition.icon}</span>
                <div className="lane-copy">
                  <strong>{drumLaneDefinition.shortName}</strong>
                  <span>{drumLaneDefinition.name}</span>
                </div>
                <div className="lane-meter-mini" aria-hidden="true">
                  <div
                    className="lane-meter-mini-fill"
                    style={{ width: `${Math.round(drumLaneMeter * 100)}%` }}
                  />
                </div>
              </button>

              <div className="arrangement-step-track">
                {Array.from({ length: 16 }, (_, stepIndex) => {
                  const loopId = state.arrangement.drumSteps[stepIndex];
                  const loop = loopId ? state.arrangement.loops[loopId] ?? null : null;
                  const colorFamily = loop ? getLoopColorFamily(loop.familyIndex) : null;
                  const isCurrent = transport.currentStep === stepIndex;
                  const isSelected =
                    isLoopSelectionActive &&
                    state.arrangement.selectedCell?.laneId === "drums" &&
                    state.arrangement.selectedCell.stepIndex === stepIndex;
                  const isDragTarget = dragTargetStepIndex === stepIndex;
                  const rootId = loop ? getDrumLoopFamilyRootId(loop) : null;
                  const linkedSteps = rootId ? drumLoopLinkGroups.get(rootId) ?? [] : [];
                  const isLinkedFamily = linkedSteps.length > 1;
                  const isLinkedMaster = Boolean(loop && isLinkedFamily && !isLinkedDrumLoop(loop));
                  const isLinkedCopy = Boolean(loop && isLinkedFamily && isLinkedDrumLoop(loop));

                  return (
                    <button
                      aria-label={
                        loop
                          ? `Drum loop at bar ${stepIndex + 1}`
                          : `Create drum loop at bar ${stepIndex + 1}`
                      }
                      className={[
                        "loop-cell",
                        loop ? "filled" : "empty",
                        isCurrent ? "current" : "",
                        isSelected ? "selected" : "",
                        isLinkedMaster ? "linked-master" : "",
                        isLinkedCopy ? "linked-copy" : "",
                        isDragTarget ? "drag-target" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      data-arrangement-step="true"
                      data-lane-id="drums"
                      data-loop-link-state={
                        loop ? (isLinkedMaster ? "master" : isLinkedCopy ? "copy" : "unique") : "empty"
                      }
                      data-step-index={stepIndex}
                      key={`drum-slot-${stepIndex}`}
                      onClick={() => {
                        handleDrumCellPress(stepIndex);
                      }}
                      onPointerDown={(event) => {
                        handleLoopPointerDown(event, stepIndex);
                      }}
                      style={
                        colorFamily
                          ? ({
                              "--loop-fill": colorFamily.fill,
                              "--loop-border": colorFamily.border,
                              "--loop-text": colorFamily.text,
                            } as CSSProperties)
                          : undefined
                      }
                      type="button"
                    >
                      {loop ? <span className="loop-cell-dot" /> : <span className="loop-cell-plus">+</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="arrangement-lane-row arrangement-lane-row-notes"
              style={{ "--lane-color": "#4d7ea8" } as CSSProperties}
            >
              <div className="lane-meta arrangement-note-meta">
                <span className="lane-icon">✎</span>
                <div className="lane-copy">
                  <strong>NOTE</strong>
                  <span>Song notes</span>
                </div>
              </div>

              <div className="arrangement-step-track">
                {Array.from({ length: 16 }, (_, stepIndex) => {
                  const note = state.arrangement.songNotes[stepIndex];
                  const isCurrent = transport.currentStep === stepIndex;
                  const isSelected =
                    state.arrangement.selectedCell?.laneId === "notes" &&
                    state.arrangement.selectedCell.stepIndex === stepIndex;

                  return (
                    <button
                      aria-label={`Edit note at bar ${stepIndex + 1}`}
                      className={[
                        "loop-cell",
                        "notes-cell",
                        note ? "filled" : "empty",
                        isCurrent ? "current" : "",
                        isSelected ? "selected" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      data-arrangement-step="true"
                      data-lane-id="notes"
                      data-step-index={stepIndex}
                      key={`note-slot-${stepIndex}`}
                      onClick={() => {
                        handleNoteCellPress(stepIndex);
                      }}
                      type="button"
                    >
                      <strong>{note || "..."}</strong>
                    </button>
                  );
                })}
              </div>
            </div>

            {layoutOnlyLanes.map((lane) => (
              <div
                className="arrangement-lane-row arrangement-lane-row-placeholder"
                key={lane.id}
                style={{ "--lane-color": lane.color } as CSSProperties}
              >
                <div className="lane-meta arrangement-placeholder-meta">
                  <span className="lane-icon">{lane.icon}</span>
                  <div className="lane-copy">
                    <strong>{lane.shortName}</strong>
                    <span>{lane.name}</span>
                  </div>
                </div>

                <div className="arrangement-step-track">
                  {Array.from({ length: 16 }, (_, stepIndex) => (
                    <button
                      aria-label={`${lane.name} placeholder at bar ${stepIndex + 1}`}
                      className="loop-cell placeholder"
                      data-arrangement-step="true"
                      data-lane-id={lane.id}
                      data-step-index={stepIndex}
                      key={`${lane.id}-${stepIndex}`}
                      type="button"
                    >
                      <span className="placeholder-bar" />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <span className="build-badge stage-build-badge" data-build-label="true">
          {buildLabel}
        </span>

        {activeGlobalPane ? (
          <button
            aria-label="Dismiss global panel"
            className="stage-global-scrim"
            onClick={closeActivePanel}
            type="button"
          />
        ) : null}

        {activePanel?.type === "lane-mixer" || activePanel?.type === "note-editor" ? (
          <div className="stage-fx-overlay" role="presentation">
            <button
              aria-label="Dismiss arrangement panel"
              className="stage-fx-scrim"
              onClick={closeActivePanel}
              type="button"
            />

            {activePanel.type === "lane-mixer" ? (
              <SwipeDismissPane
                ariaLabel="Drums mixer"
                className="fx-pane mixer-pane card"
                onClose={closeActivePanel}
                style={{ "--lane-color": drumLaneDefinition.color } as CSSProperties}
              >
                <div className="fx-pane-header">
                  <div className="fx-identity">
                    <span className="lane-icon lane-fx-title-icon">{drumLaneDefinition.icon}</span>
                    <div className="fx-identity-copy">
                      <h2>{drumLaneDefinition.name}</h2>
                    </div>
                  </div>
                </div>

                <div className="fx-pane-actions">
                  <button
                    aria-pressed={drumLaneMixer.muted}
                    className={drumLaneMixer.muted ? "button-ghost fx-pane-chip active" : "button-ghost fx-pane-chip"}
                    onClick={() => {
                      onDispatch({
                        type: "toggle-arrangement-lane-mute",
                        laneId: "drums",
                      });
                    }}
                    type="button"
                  >
                    Mute
                  </button>
                  <button
                    aria-pressed={drumLaneMixer.soloed}
                    className={drumLaneMixer.soloed ? "button-ghost fx-pane-chip active" : "button-ghost fx-pane-chip"}
                    onClick={() => {
                      onDispatch({
                        type: "toggle-arrangement-lane-solo",
                        laneId: "drums",
                      });
                    }}
                    type="button"
                  >
                    Solo
                  </button>
                  <button
                    aria-label="Close mixer pane"
                    className="button-ghost fx-pane-chip"
                    onClick={closeActivePanel}
                    type="button"
                  >
                    Close
                  </button>
                </div>

                <div className="fx-pane-grid mixer-pane-grid">
                  <section className="lane-effect-card fx-stack-card">
                    <div className="lane-effect-head">
                      <div>
                        <p className="panel-kicker">Meter</p>
                        <h3>Output</h3>
                      </div>
                      <strong>{Math.round(drumLaneMeter * 100)}%</strong>
                    </div>

                    <div className="arrangement-meter-card">
                      <div className="output-meter-track arrangement-meter-track">
                        <div className="output-meter-fill" style={{ width: `${Math.round(drumLaneMeter * 100)}%` }} />
                      </div>
                      <span>{drumLaneMixer.muted ? "Muted" : drumLaneMixer.soloed ? "Solo focus" : "Live"}</span>
                    </div>

                    <div className="fx-slider-stack">
                      <RangeField
                        ariaLabel="Drums lane level"
                        label="Level"
                        max="150"
                        min="0"
                        onChange={(level) => {
                          onDispatch({
                            type: "set-arrangement-lane-level",
                            laneId: "drums",
                            level,
                          });
                        }}
                        value={drumLaneMixer.level}
                        valueLabel={formatVolumeDb(drumLaneMixer.level)}
                      />
                      <RangeField
                        ariaLabel="Drums lane balance"
                        label="Balance"
                        max="100"
                        min="-100"
                        onChange={(balance) => {
                          onDispatch({
                            type: "set-arrangement-lane-balance",
                            laneId: "drums",
                            balance,
                          });
                        }}
                        value={drumLaneMixer.balance}
                        valueLabel={`${drumLaneMixer.balance > 0 ? "R" : drumLaneMixer.balance < 0 ? "L" : "C"}${Math.abs(drumLaneMixer.balance)}`}
                      />
                      <RangeField
                        ariaLabel="Drums lane compression"
                        label="Compression"
                        max="100"
                        min="0"
                        onChange={(compression) => {
                          onDispatch({
                            type: "set-arrangement-lane-compression",
                            laneId: "drums",
                            compression,
                          });
                        }}
                        value={drumLaneMixer.compression}
                        valueLabel={formatPercent(drumLaneMixer.compression)}
                      />
                    </div>
                  </section>

                  <section className="lane-effect-card fx-stack-card">
                    <div className="lane-effect-head">
                      <div>
                        <p className="panel-kicker">EQ</p>
                        <h3>EQ</h3>
                      </div>
                      <strong>
                        {`${formatEqDb(drumLaneMixer.low)} / ${formatEqDb(drumLaneMixer.mid)} / ${formatEqDb(drumLaneMixer.high)}`}
                      </strong>
                    </div>

                    <div className="fx-slider-stack">
                      <RangeField
                        ariaLabel="Drums lane low EQ"
                        label="Low"
                        max="12"
                        min="-12"
                        onChange={(low) => {
                          onDispatch({
                            type: "set-arrangement-lane-low",
                            laneId: "drums",
                            low,
                          });
                        }}
                        value={drumLaneMixer.low}
                        valueLabel={formatEqDb(drumLaneMixer.low)}
                      />
                      <RangeField
                        ariaLabel="Drums lane mid EQ"
                        label="Mid"
                        max="12"
                        min="-12"
                        onChange={(mid) => {
                          onDispatch({
                            type: "set-arrangement-lane-mid",
                            laneId: "drums",
                            mid,
                          });
                        }}
                        value={drumLaneMixer.mid}
                        valueLabel={formatEqDb(drumLaneMixer.mid)}
                      />
                      <RangeField
                        ariaLabel="Drums lane high EQ"
                        label="High"
                        max="12"
                        min="-12"
                        onChange={(high) => {
                          onDispatch({
                            type: "set-arrangement-lane-high",
                            laneId: "drums",
                            high,
                          });
                        }}
                        value={drumLaneMixer.high}
                        valueLabel={formatEqDb(drumLaneMixer.high)}
                      />
                    </div>
                  </section>
                </div>
              </SwipeDismissPane>
            ) : (
              <SwipeDismissPane
                ariaLabel={`Song note for ${formatArrangementStepLabel(activePanel.stepIndex)}`}
                className="fx-pane mixer-pane note-pane card"
                onClose={closeActivePanel}
                style={{ "--lane-color": "#4d7ea8" } as CSSProperties}
              >
                <div className="fx-pane-header">
                  <div className="fx-identity">
                    <span className="lane-icon lane-fx-title-icon">✎</span>
                    <div className="fx-identity-copy">
                      <p className="panel-kicker">Song note</p>
                      <h2>{formatArrangementStepLabel(activePanel.stepIndex)}</h2>
                      <span>Label the section or write what should happen here.</span>
                    </div>
                  </div>

                  <div className="fx-pane-actions">
                    <button
                      aria-label="Close note editor"
                      className="button-ghost fx-pane-chip"
                      onClick={closeActivePanel}
                      type="button"
                    >
                      Close
                    </button>
                  </div>
                </div>

                <label className="field note-editor-field">
                  <span>Song section</span>
                  <textarea
                    aria-label={`Song note ${activePanel.stepIndex + 1}`}
                    onChange={(event) => {
                      onDispatch({
                        type: "set-song-note",
                        stepIndex: activePanel.stepIndex,
                        value: event.target.value,
                      });
                    }}
                    rows={5}
                    value={state.arrangement.songNotes[activePanel.stepIndex]}
                  />
                </label>
              </SwipeDismissPane>
            )}
          </div>
        ) : null}
      </section>
    </section>
  );
}

interface DrumEditorViewProps {
  buildLabel: string;
  crashRecords: CrashRecord[];
  headroomMetrics: Array<{ helper: string; label: string; value: string }>;
  headroomScore: number;
  headroomStatus: "safe" | "caution" | "hot";
  isPlaying: boolean;
  isMetronomeEnabled: boolean;
  metronomeVolume: number;
  onClearCrashes: () => void;
  onBack: () => void;
  onDeleteSavedArrangement: (id: string) => void;
  onDispatch: (action: WorkstationAction) => void;
  onLoadSavedArrangement: (id: string) => void;
  onSaveArrangement: () => void;
  onSavedArrangementNameChange: (value: string) => void;
  onMetronomeVolumeChange: (value: number) => void;
  onTapTempo: () => void;
  onTogglePlay: () => void;
  onToggleMetronome: () => void;
  savedArrangementDraft: string;
  savedArrangements: SavedArrangement[];
  selectedBarLabel: string;
  state: WorkstationState;
  transport: PreviewTransportState;
}

function DrumEditorView({
  buildLabel,
  crashRecords,
  headroomMetrics,
  headroomScore,
  headroomStatus,
  isPlaying,
  isMetronomeEnabled,
  metronomeVolume,
  onClearCrashes,
  onBack,
  onDeleteSavedArrangement,
  onDispatch,
  onLoadSavedArrangement,
  onSaveArrangement,
  onSavedArrangementNameChange,
  onMetronomeVolumeChange,
  onTapTempo,
  onTogglePlay,
  onToggleMetronome,
  savedArrangementDraft,
  savedArrangements,
  selectedBarLabel,
  state,
  transport,
}: DrumEditorViewProps) {
  const [activePanel, setActivePanel] = useState<EditorPanel>(null);
  const stepPaintRef = useRef<{
    drumId: DrumId;
    active: boolean;
    pointerId: number;
    stepIndex: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const suppressStepClickRef = useRef(false);
  const loop = getOpenDrumLoop(state) ?? Object.values(state.arrangement.loops)[0] ?? null;
  const activeKit = loop ? getKitById(loop.activeKitId) ?? FACTORY_KITS[0] : FACTORY_KITS[0];
  const laneSteps = loop?.laneSteps ?? createLaneSteps();
  const laneFx = loop?.laneFx ?? createLaneFxState();
  const laneMix = loop?.laneMix ?? createLaneMixState();
  const activeStepCount = getActiveStepCount(state.meter);
  const activeLanePanel = activePanel?.type === "lane-fx" ? activePanel : null;
  const activeLaneDefinition = activeLanePanel
    ? DRUM_DEFINITIONS.find((drum) => drum.id === activeLanePanel.drumId) ?? null
    : null;
  const activeLaneFx = activeLaneDefinition ? laneFx[activeLaneDefinition.id] : null;
  const activeLaneMix = activeLaneDefinition ? laneMix[activeLaneDefinition.id] : null;
  const activeGlobalPane =
    activePanel?.type === "master" ||
    activePanel?.type === "tempo" ||
    activePanel?.type === "performance" ||
    activePanel?.type === "storage"
      ? activePanel.type
      : null;

  function dispatchSequencer(action: SequencerAction) {
    onDispatch({
      type: "sequencer",
      action,
    });
  }

  function openLaneFxPanel(drumId: DrumId) {
    setActivePanel({
      type: "lane-fx",
      drumId,
    });
  }

  function closeActivePanel() {
    setActivePanel(null);
  }

  function handleStepPointerDown(
    event: ReactPointerEvent<HTMLButtonElement>,
    drumId: DrumId,
    stepIndex: number,
    stepActive: boolean,
    stepDisabled: boolean,
  ) {
    if (stepDisabled) {
      return;
    }

    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    if (typeof event.currentTarget.setPointerCapture === "function") {
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    stepPaintRef.current = {
      drumId,
      active: !stepActive,
      pointerId: event.pointerId,
      stepIndex,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };
  }

  function handleStepKeyToggle(
    event: ReactKeyboardEvent<HTMLButtonElement>,
    drumId: DrumId,
    stepIndex: number,
    stepDisabled: boolean,
  ) {
    if (stepDisabled) {
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      dispatchSequencer({
        type: "toggle-step",
        drumId,
        stepIndex,
      });
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const paintStepAtPoint = (clientX: number, clientY: number, pointerId: number) => {
      const paintState = stepPaintRef.current;
      if (!paintState || paintState.pointerId !== pointerId) {
        return;
      }

      const deltaX = clientX - paintState.startX;
      const deltaY = clientY - paintState.startY;
      if (!paintState.moved && Math.hypot(deltaX, deltaY) < 10) {
        return;
      }

      if (!paintState.moved) {
        paintState.moved = true;
        suppressStepClickRef.current = true;
        dispatchSequencer({
          type: "set-step",
          drumId: paintState.drumId,
          stepIndex: paintState.stepIndex,
          active: paintState.active,
        });
      }

      const element = document.elementFromPoint(clientX, clientY);
      const stepButton = element?.closest<HTMLButtonElement>("[data-step-button='true']");
      if (!stepButton || stepButton.disabled) {
        return;
      }

      const drumId = stepButton.dataset.drumId as DrumId | undefined;
      const stepIndex = Number(stepButton.dataset.stepIndex);

      if (!drumId || Number.isNaN(stepIndex) || drumId !== paintState.drumId) {
        return;
      }

      dispatchSequencer({
        type: "set-step",
        drumId,
        stepIndex,
        active: paintState.active,
      });
    };

    const handlePointerMove = (event: PointerEvent) => {
      paintStepAtPoint(event.clientX, event.clientY, event.pointerId);
    };

    const handlePointerComplete = (event: PointerEvent) => {
      const paintState = stepPaintRef.current;
      if (!paintState || paintState.pointerId !== event.pointerId) {
        return;
      }

      if (paintState.moved) {
        paintStepAtPoint(event.clientX, event.clientY, event.pointerId);
      }

      stepPaintRef.current = null;
    };

    const clearStepPaint = (event: PointerEvent) => {
      const paintState = stepPaintRef.current;
      if (!paintState || paintState.pointerId !== event.pointerId) {
        return;
      }

      stepPaintRef.current = null;
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerComplete);
    window.addEventListener("pointercancel", clearStepPaint);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerComplete);
      window.removeEventListener("pointercancel", clearStepPaint);
    };
  }, []);

  function handleStepClick(
    drumId: DrumId,
    stepIndex: number,
    stepDisabled: boolean,
  ) {
    if (stepDisabled) {
      return;
    }

    if (suppressStepClickRef.current) {
      suppressStepClickRef.current = false;
      return;
    }

    dispatchSequencer({
      type: "toggle-step",
      drumId,
      stepIndex,
    });
  }

  function openGlobalPane(type: GlobalPaneType) {
    setActivePanel((current) => (current?.type === type ? null : { type }));
  }

  function renderGlobalPane() {
    switch (activeGlobalPane) {
      case "master":
        return (
          <MasterPane
            balance={state.masterBalance}
            bands={transport.spectrumBands}
            isClipping={transport.isClipping}
            onBalanceChange={(balance) => {
              onDispatch({
                type: "set-master-balance",
                balance,
              });
            }}
            onClose={closeActivePanel}
            onVolumeChange={(volume) => {
              dispatchSequencer({
                type: "set-master-volume",
                volume,
              });
            }}
            outputLevel={transport.outputLevel}
            peaks={transport.spectrumPeaks}
            volume={state.masterVolume}
          />
        );
      case "tempo":
        return (
          <TempoPane
            isMetronomeEnabled={isMetronomeEnabled}
            isPlaying={isPlaying}
            meter={state.meter}
            metronomeVolume={metronomeVolume}
            onClose={closeActivePanel}
            onMeterChange={(meter) => {
              dispatchSequencer({
                type: "set-meter",
                meter,
              });
            }}
            onMetronomeVolumeChange={onMetronomeVolumeChange}
            onTapTempo={onTapTempo}
            onTempoChange={(tempo) => {
              dispatchSequencer({
                type: "set-tempo",
                tempo,
              });
            }}
            onToggleMetronome={onToggleMetronome}
            tempo={state.tempo}
          />
        );
      case "performance":
        return (
          <PerformancePane
            crashRecords={crashRecords}
            headroomScore={headroomScore}
            headroomStatus={headroomStatus}
            metrics={headroomMetrics}
            onClearCrashes={onClearCrashes}
            onClose={closeActivePanel}
          />
        );
      case "storage":
        return (
          <StoragePane
            draftName={savedArrangementDraft}
            onClose={closeActivePanel}
            onDelete={onDeleteSavedArrangement}
            onDraftNameChange={onSavedArrangementNameChange}
            onLoad={onLoadSavedArrangement}
            onSave={onSaveArrangement}
            savedArrangements={savedArrangements}
          />
        );
      default:
        return null;
    }
  }

  return (
    <section
      className={[
        "app-frame",
        "card",
        "workstation-frame",
        activeGlobalPane ? "global-expanded" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <GlobalRail
        activePane={activeGlobalPane}
        headroomScore={headroomScore}
        headroomStatus={headroomStatus}
        isClipping={transport.isClipping}
        isPlaying={isPlaying}
        meter={state.meter}
        onOpenPane={openGlobalPane}
        onTogglePlay={onTogglePlay}
        outputLevel={transport.outputLevel}
        tempo={state.tempo}
      >
        {renderGlobalPane()}
      </GlobalRail>

      <section
        className={[
        "stage-shell",
        "card",
        "inset-card",
        "workstation-stage",
        "drum-editor-stage",
        activeLanePanel ? "fx-open" : "",
      ]
        .filter(Boolean)
          .join(" ")}
      >
        <div className="editor-stage-tools">
          <button
            aria-label="Return to arrangement"
            className="button-ghost editor-stage-button"
            onClick={() => {
              onBack();
              setActivePanel(null);
            }}
            type="button"
          >
            <span aria-hidden="true">←</span>
            <span>Back</span>
          </button>
          <button
            aria-label="Open kit selector"
            className="button-ghost editor-stage-button"
            onClick={() => {
              setActivePanel({ type: "kits" });
            }}
            type="button"
          >
            <span aria-hidden="true">◎</span>
            <span>Kit</span>
          </button>
        </div>

        <div className="lane-grid">
          {DRUM_DEFINITIONS.map((drum) => (
            <div
              className={[
                "lane-row",
                activeLanePanel?.drumId === drum.id ? "editing" : "",
                activeLanePanel && activeLanePanel.drumId !== drum.id ? "background" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              data-drum={drum.id}
              key={drum.id}
              style={{ "--lane-color": drum.color } as CSSProperties}
            >
              <button
                aria-label={`Open ${drum.name} processing`}
                className={[
                  "lane-meta",
                  "lane-meta-button",
                  activePanel?.type === "lane-fx" && activePanel.drumId === drum.id ? "active" : "",
                  isLaneFxActive(laneFx[drum.id]) ? "has-fx" : "",
                  laneMix[drum.id].muted ? "is-muted" : "",
                  laneMix[drum.id].soloed ? "is-soloed" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => {
                  openLaneFxPanel(drum.id);
                }}
                type="button"
              >
                <span className="lane-icon">{drum.icon}</span>
                <div className="lane-copy">
                  <strong>{drum.shortName}</strong>
                  <span>{drum.name}</span>
                </div>
                {isLaneFxActive(laneFx[drum.id]) ? <span className="lane-fx-dot" aria-hidden="true" /> : null}
                {getLaneMixLabel(laneMix[drum.id]) ? (
                  <span className="lane-mix-badge">{getLaneMixLabel(laneMix[drum.id])}</span>
                ) : null}
              </button>

              <div className="step-row">
                {Array.from({ length: 16 }, (_, stepIndex) => {
                  const stepActive = laneSteps[drum.id][stepIndex];
                  const stepDisabled = stepIndex >= activeStepCount;
                  const stepCurrent = transport.currentStep === stepIndex;
                  const beatDivider =
                    state.meter === "3/4" ? stepIndex % 3 === 0 : stepIndex % 4 === 0;

                  return (
                    <button
                      aria-label={`${drum.name} step ${stepIndex + 1}`}
                      aria-pressed={stepActive}
                      className={[
                        "step-button",
                        stepActive ? "active" : "",
                        stepCurrent ? "current" : "",
                        stepDisabled ? "disabled" : "",
                        beatDivider ? "beat" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      data-step-button="true"
                      data-drum-id={drum.id}
                      data-step-index={stepIndex}
                      disabled={stepDisabled}
                      key={`${drum.id}-${stepIndex}`}
                      onClick={() => {
                        handleStepClick(drum.id, stepIndex, stepDisabled);
                      }}
                      onKeyDown={(event) => {
                        handleStepKeyToggle(event, drum.id, stepIndex, stepDisabled);
                      }}
                      onPointerDown={(event) => {
                        handleStepPointerDown(event, drum.id, stepIndex, stepActive, stepDisabled);
                      }}
                      type="button"
                    >
                      <span>{stepIndex + 1}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <span className="build-badge stage-build-badge" data-build-label="true">
          {buildLabel}
        </span>

        {activeGlobalPane ? (
          <button
            aria-label="Dismiss global panel"
            className="stage-global-scrim"
            onClick={closeActivePanel}
            type="button"
          />
        ) : null}

        {activeLaneDefinition && activeLaneFx && activeLaneMix ? (
          <div className="stage-fx-overlay" role="presentation">
            <button
              aria-label="Dismiss lane processing"
              className="stage-fx-scrim"
              onClick={closeActivePanel}
              type="button"
            />

            <SwipeDismissPane
              ariaLabel={`${activeLaneDefinition.name} FX editor`}
              className="fx-pane card"
              onClose={closeActivePanel}
              style={
                {
                  "--lane-color": activeLaneDefinition.color,
                } as CSSProperties
              }
            >
              <div className="fx-pane-header">
                <div className="fx-identity">
                  <span className="lane-icon lane-fx-title-icon">{activeLaneDefinition.icon}</span>
                  <div className="fx-identity-copy">
                    <h2>{activeLaneDefinition.name}</h2>
                  </div>
                  <span className="fx-status-pill">{isLaneFxActive(activeLaneFx) ? "FX On" : "Dry"}</span>
                </div>
              </div>

              <div className="fx-pane-actions">
                <div className="fx-lane-mix">
                  <button
                    aria-pressed={activeLaneMix.muted}
                    className={activeLaneMix.muted ? "button-ghost fx-pane-chip active" : "button-ghost fx-pane-chip"}
                    onClick={() => {
                      dispatchSequencer({
                        type: "toggle-lane-mute",
                        drumId: activeLaneDefinition.id,
                      });
                    }}
                    type="button"
                  >
                    Mute
                  </button>
                  <button
                    aria-pressed={activeLaneMix.soloed}
                    className={activeLaneMix.soloed ? "button-ghost fx-pane-chip active" : "button-ghost fx-pane-chip"}
                    onClick={() => {
                      dispatchSequencer({
                        type: "toggle-lane-solo",
                        drumId: activeLaneDefinition.id,
                      });
                    }}
                    type="button"
                  >
                    Solo
                  </button>
                </div>
                <button
                  className="button-ghost fx-pane-chip"
                  onClick={() => {
                    dispatchSequencer({
                      type: "reset-lane-fx",
                      drumId: activeLaneDefinition.id,
                    });
                  }}
                  type="button"
                >
                  Reset
                </button>
                <button
                  aria-label="Close FX pane"
                  className="button-ghost fx-pane-chip"
                  onClick={closeActivePanel}
                  type="button"
                >
                  Close
                </button>
              </div>

              <div className="fx-pane-grid">
                <div className="fx-pane-column">
                  <section className="lane-effect-card fx-stack-card">
                    <div className="lane-effect-head">
                      <div>
                        <p className="panel-kicker">Mix</p>
                        <h3>Level and tuning</h3>
                      </div>
                      <strong>{formatVolumeDb(activeLaneFx.volume)}</strong>
                    </div>

                    <div className="fx-slider-stack">
                      <RangeField
                        ariaLabel={`${activeLaneDefinition.name} level`}
                        label="Level"
                        max="150"
                        min="0"
                        onChange={(volume) => {
                          dispatchSequencer({
                            type: "set-lane-volume",
                            drumId: activeLaneDefinition.id,
                            volume,
                          });
                        }}
                        value={activeLaneFx.volume}
                        valueLabel={formatVolumeDb(activeLaneFx.volume)}
                      />
                      <RangeField
                        ariaLabel={`${activeLaneDefinition.name} pitch`}
                        label="Pitch"
                        max="12"
                        min="-12"
                        onChange={(pitch) => {
                          dispatchSequencer({
                            type: "set-lane-pitch",
                            drumId: activeLaneDefinition.id,
                            pitch,
                          });
                        }}
                        value={activeLaneFx.pitch}
                        valueLabel={formatSemitones(activeLaneFx.pitch)}
                      />
                      <RangeField
                        ariaLabel={`${activeLaneDefinition.name} cut`}
                        label="Cut"
                        max="100"
                        min="0"
                        onChange={(sampleCut) => {
                          dispatchSequencer({
                            type: "set-lane-sample-cut",
                            drumId: activeLaneDefinition.id,
                            sampleCut,
                          });
                        }}
                        value={activeLaneFx.sampleCut}
                        valueLabel={formatPercent(activeLaneFx.sampleCut)}
                      />
                    </div>
                  </section>

                  <section className="lane-effect-card fx-stack-card">
                    <div className="lane-effect-head">
                      <div>
                        <p className="panel-kicker">Tone</p>
                        <h3>Three-band EQ</h3>
                      </div>
                      <strong>{`${formatEqDb(activeLaneFx.low)} / ${formatEqDb(activeLaneFx.mid)} / ${formatEqDb(activeLaneFx.high)}`}</strong>
                    </div>

                    <div className="fx-slider-stack">
                      <RangeField
                        ariaLabel={`${activeLaneDefinition.name} low EQ`}
                        label="Low"
                        max="12"
                        min="-12"
                        onChange={(low) => {
                          dispatchSequencer({
                            type: "set-lane-low",
                            drumId: activeLaneDefinition.id,
                            low,
                          });
                        }}
                        value={activeLaneFx.low}
                        valueLabel={formatEqDb(activeLaneFx.low)}
                      />
                      <RangeField
                        ariaLabel={`${activeLaneDefinition.name} mid EQ`}
                        label="Mid"
                        max="12"
                        min="-12"
                        onChange={(mid) => {
                          dispatchSequencer({
                            type: "set-lane-mid",
                            drumId: activeLaneDefinition.id,
                            mid,
                          });
                        }}
                        value={activeLaneFx.mid}
                        valueLabel={formatEqDb(activeLaneFx.mid)}
                      />
                      <RangeField
                        ariaLabel={`${activeLaneDefinition.name} high EQ`}
                        label="High"
                        max="12"
                        min="-12"
                        onChange={(high) => {
                          dispatchSequencer({
                            type: "set-lane-high",
                            drumId: activeLaneDefinition.id,
                            high,
                          });
                        }}
                        value={activeLaneFx.high}
                        valueLabel={formatEqDb(activeLaneFx.high)}
                      />
                    </div>
                  </section>
                </div>

                <div className="fx-pane-column fx-pane-column-wide">
                  <section className="lane-effect-card fx-stack-card">
                    <div className="lane-effect-head">
                      <div>
                        <p className="panel-kicker">Drive</p>
                        <h3>Body and bite</h3>
                      </div>
                      <strong>{activeLaneFx.distortion === 0 ? "Off" : formatPercent(activeLaneFx.distortion)}</strong>
                    </div>

                    <TypeChipRow
                      activeValue={activeLaneFx.distortionType}
                      ariaLabel="Drive type"
                      labels={DISTORTION_LABELS}
                      onSelect={(distortionType) => {
                        dispatchSequencer({
                          type: "set-lane-distortion-type",
                          drumId: activeLaneDefinition.id,
                          distortionType,
                        });
                      }}
                      values={DISTORTION_TYPES}
                    />

                    <RangeField
                      ariaLabel={`${activeLaneDefinition.name} drive amount`}
                      label="Drive"
                      max="100"
                      min="0"
                      onChange={(distortion) => {
                        dispatchSequencer({
                          type: "set-lane-distortion",
                          drumId: activeLaneDefinition.id,
                          distortion,
                        });
                      }}
                      value={activeLaneFx.distortion}
                      valueLabel={formatPercent(activeLaneFx.distortion)}
                    />
                  </section>

                  <section className="lane-effect-card fx-stack-card">
                    <div className="lane-effect-head">
                      <div>
                        <p className="panel-kicker">Delay</p>
                        <h3>Echo and motion</h3>
                      </div>
                      <strong>{activeLaneFx.delay === 0 ? "Off" : formatPercent(activeLaneFx.delay)}</strong>
                    </div>

                    <TypeChipRow
                      activeValue={activeLaneFx.delayType}
                      ariaLabel="Delay type"
                      labels={DELAY_LABELS}
                      onSelect={(delayType) => {
                        dispatchSequencer({
                          type: "set-lane-delay-type",
                          drumId: activeLaneDefinition.id,
                          delayType,
                        });
                      }}
                      values={DELAY_TYPES}
                    />

                    <div className="fx-slider-stack">
                      <RangeField
                        ariaLabel={`${activeLaneDefinition.name} delay mix`}
                        label="Mix"
                        max="100"
                        min="0"
                        onChange={(delay) => {
                          dispatchSequencer({
                            type: "set-lane-delay",
                            drumId: activeLaneDefinition.id,
                            delay,
                          });
                        }}
                        value={activeLaneFx.delay}
                        valueLabel={formatPercent(activeLaneFx.delay)}
                      />
                      <RangeField
                        ariaLabel={`${activeLaneDefinition.name} delay feedback`}
                        label="Feedback"
                        max="100"
                        min="0"
                        onChange={(delayFeedback) => {
                          dispatchSequencer({
                            type: "set-lane-delay-feedback",
                            drumId: activeLaneDefinition.id,
                            delayFeedback,
                          });
                        }}
                        value={activeLaneFx.delayFeedback}
                        valueLabel={formatPercent(activeLaneFx.delayFeedback)}
                      />
                    </div>

                    <TypeChipRow
                      activeValue={activeLaneFx.delayTime}
                      ariaLabel="Delay time"
                      labels={{
                        "1/16": "1/16",
                        "1/8": "1/8",
                        "3/16": "3/16",
                      }}
                      onSelect={(delayTime) => {
                        dispatchSequencer({
                          type: "set-lane-delay-time",
                          drumId: activeLaneDefinition.id,
                          delayTime,
                        });
                      }}
                      values={DELAY_TIMES}
                    />
                  </section>

                  <section className="lane-effect-card fx-stack-card">
                    <div className="lane-effect-head">
                      <div>
                        <p className="panel-kicker">Reverb</p>
                        <h3>Space and tail</h3>
                      </div>
                      <strong>{activeLaneFx.reverb === 0 ? "Off" : formatPercent(activeLaneFx.reverb)}</strong>
                    </div>

                    <TypeChipRow
                      activeValue={activeLaneFx.reverbType}
                      ariaLabel="Reverb type"
                      labels={REVERB_LABELS}
                      onSelect={(reverbType) => {
                        dispatchSequencer({
                          type: "set-lane-reverb-type",
                          drumId: activeLaneDefinition.id,
                          reverbType,
                        });
                      }}
                      values={REVERB_TYPES}
                    />

                    <div className="fx-slider-stack">
                      <RangeField
                        ariaLabel={`${activeLaneDefinition.name} reverb mix`}
                        label="Mix"
                        max="100"
                        min="0"
                        onChange={(reverb) => {
                          dispatchSequencer({
                            type: "set-lane-reverb",
                            drumId: activeLaneDefinition.id,
                            reverb,
                          });
                        }}
                        value={activeLaneFx.reverb}
                        valueLabel={formatPercent(activeLaneFx.reverb)}
                      />
                      <RangeField
                        ariaLabel={`${activeLaneDefinition.name} reverb room size`}
                        label="Room size"
                        max="100"
                        min="0"
                        onChange={(reverbRoomSize) => {
                          dispatchSequencer({
                            type: "set-lane-reverb-room-size",
                            drumId: activeLaneDefinition.id,
                            reverbRoomSize,
                          });
                        }}
                        value={activeLaneFx.reverbRoomSize}
                        valueLabel={formatPercent(activeLaneFx.reverbRoomSize)}
                      />
                    </div>
                  </section>
                </div>
              </div>
            </SwipeDismissPane>
          </div>
        ) : null}

        {activePanel?.type === "kits" ? (
          <div className="overlay-shell" role="presentation">
            <button aria-label="Close panel" className="overlay-backdrop" onClick={closeActivePanel} type="button" />
            <section aria-label="Kit panel" className="overlay-panel card">
              <div className="panel-header">
                <div>
                  <p className="panel-kicker">Kits</p>
                  <h2>Factory voices</h2>
                </div>
                <div className="fx-pane-actions">
                  <button
                    aria-label="Clear current loop"
                    className="button-ghost fx-pane-chip"
                    onClick={() => {
                      dispatchSequencer({
                        type: "clear-pattern",
                      });
                    }}
                    type="button"
                  >
                    Clear
                  </button>
                  <button className="button-ghost icon-button" onClick={closeActivePanel} type="button">
                    Close
                  </button>
                </div>
              </div>

              <div className="kit-stack">
                {FACTORY_KITS.map((kit) => (
                  <button
                    aria-pressed={kit.id === activeKit.id}
                    className={kit.id === activeKit.id ? "kit-card active" : "kit-card"}
                    key={kit.id}
                    onClick={() => {
                      dispatchSequencer({
                        type: "set-active-kit",
                        kitId: kit.id,
                      });
                      closeActivePanel();
                    }}
                    type="button"
                  >
                    <strong>{kit.name}</strong>
                    <span>{kit.description}</span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        ) : null}
      </section>
    </section>
  );
}

export function App() {
  const [state, dispatch] = useReducer(workstationReducer, undefined, loadInitialWorkstationState);
  const [isArrangementPlaying, setIsArrangementPlaying] = useState(false);
  const [isLoopPlaying, setIsLoopPlaying] = useState(false);
  const [showRotateGate, setShowRotateGate] = useState(() => isPortraitPhoneViewport());
  const [savedArrangements, setSavedArrangements] = useState<SavedArrangement[]>(loadSavedArrangements);
  const [savedArrangementDraft, setSavedArrangementDraft] = useState("Musicbox sketch");
  const [crashRecords, setCrashRecords] = useState<CrashRecord[]>(loadCrashRecords);
  const [isMetronomeEnabled, setIsMetronomeEnabled] = useState(loadMetronomeEnabled);
  const breadcrumbsRef = useRef<string[]>([]);
  const tapTempoRef = useRef<number[]>([]);
  const frameTimeMs = useFrameTiming();
  const openLoop = getOpenDrumLoop(state) ?? Object.values(state.arrangement.loops)[0] ?? null;
  const previewKit = useMemo(
    () => (openLoop ? getKitById(openLoop.activeKitId) ?? FACTORY_KITS[0] : FACTORY_KITS[0]),
    [openLoop],
  );
  const previewTransport = useTransport({
    tempo: state.tempo,
    masterVolume: state.masterVolume,
    masterBalance: state.masterBalance,
    meter: state.meter,
    kit: previewKit,
    laneSteps: openLoop?.laneSteps ?? createLaneSteps(),
    laneFx: openLoop?.laneFx ?? createLaneFxState(),
    laneMix: openLoop?.laneMix ?? createLaneMixState(),
    isPlaying: isLoopPlaying,
  });
  const arrangementTransport = useArrangementTransport({
    tempo: state.tempo,
    masterVolume: state.masterVolume,
    masterBalance: state.masterBalance,
    meter: state.meter,
    drumSteps: state.arrangement.drumSteps,
    loops: state.arrangement.loops,
    laneMixers: state.arrangement.laneMixers,
    isPlaying: isArrangementPlaying,
  });
  const selectedBarLabel = state.arrangement.selectedCell
    ? formatArrangementStepLabel(state.arrangement.selectedCell.stepIndex)
    : "No bar selected";
  const activeTransport = state.arrangement.view === "arrangement" ? arrangementTransport : previewTransport;
  const activeEffectCount =
    countActiveDrumEffects(openLoop?.laneFx ?? createLaneFxState()) +
    countSoloMuteLanes(openLoop?.laneMix ?? createLaneMixState()) +
    countArrangementMixerTweaks(state.arrangement.laneMixers);
  const audioNodeCount = estimateAudioNodeCount({
    arrangementAudioLanes: 1,
    effectCount: activeEffectCount,
  });
  const headroomSummary = computeHeadroomSummary({
    activeEffectCount,
    activeInstrumentCount: 1,
    audioNodeCount,
    clippedRecently: activeTransport.isClipping,
    frameBudgetMs: 16.7,
    frameTimeMs,
    peakOutput: activeTransport.outputLevel,
    renderCostMs: activeTransport.renderCostMs,
    schedulerJitterMs: activeTransport.schedulerJitterMs,
  });
  const headroomMetrics = [
    {
      helper: "How long the UI takes to draw a frame.",
      label: "Screen draw",
      value: `${frameTimeMs.toFixed(1)} ms`,
    },
    {
      helper: "How far the transport timing drifts from the target grid.",
      label: "Timing drift",
      value: `${activeTransport.schedulerJitterMs.toFixed(1)} ms`,
    },
    {
      helper: "How expensive it is to build or refresh loop audio.",
      label: "Loop render",
      value: `${activeTransport.renderCostMs.toFixed(1)} ms`,
    },
    {
      helper: "Total active effects and mix tweaks in the current scene.",
      label: "Active FX",
      value: `${activeEffectCount}`,
    },
    {
      helper: "Approximate size of the live Web Audio graph.",
      label: "Audio graph",
      value: `${audioNodeCount}`,
    },
    {
      helper: "Current output peak; clipping risk rises as this approaches 100%.",
      label: "Peak output",
      value: `${Math.round(activeTransport.outputLevel * 100)}%`,
    },
  ];

  useMetronome({
    enabled: isMetronomeEnabled,
    isPlaying: isArrangementPlaying || isLoopPlaying,
    meter: state.meter,
    tempo: state.tempo,
    volume: state.metronomeVolume,
  });

  function pushBreadcrumb(label: string) {
    breadcrumbsRef.current = [...breadcrumbsRef.current.slice(-23), `${new Date().toISOString()} ${label}`];
  }

  useEffect(() => {
    saveAutosavedWorkstationState(window.localStorage, storageKey, state);
  }, [state]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    saveSavedArrangementsToStorage(window.localStorage, arrangementsStorageKey, savedArrangements);
  }, [savedArrangements]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(crashLogStorageKey, JSON.stringify(crashRecords));
  }, [crashRecords]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(metronomeStorageKey, String(isMetronomeEnabled));
  }, [isMetronomeEnabled]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handleError = (event: ErrorEvent) => {
      setCrashRecords((current) =>
        appendCrashRecord(
          current,
          createCrashRecord("error", event.error ?? event.message, breadcrumbsRef.current),
        ),
      );
    };

    const handleRejection = (event: PromiseRejectionEvent) => {
      setCrashRecords((current) =>
        appendCrashRecord(
          current,
          createCrashRecord("promise", event.reason, breadcrumbsRef.current),
        ),
      );
    };

    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleRejection);

    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleRejection);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const syncViewportMode = () => {
      setShowRotateGate(isPortraitPhoneViewport());
    };

    syncViewportMode();
    window.addEventListener("resize", syncViewportMode);
    window.addEventListener("orientationchange", syncViewportMode);

    return () => {
      window.removeEventListener("resize", syncViewportMode);
      window.removeEventListener("orientationchange", syncViewportMode);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    const touchPoints = navigator.maxTouchPoints ?? 0;
    if (!coarsePointer && touchPoints === 0) {
      return;
    }

    const orientationController = window.screen.orientation as ScreenOrientation & {
      lock?: (orientation: "landscape" | "portrait") => Promise<void>;
    };
    if (!orientationController || typeof orientationController.lock !== "function") {
      return;
    }

    void orientationController.lock("landscape").catch(() => {
      // iOS Safari and some browsers do not allow orientation lock here.
    });
  }, []);

  useEffect(() => {
    if (!import.meta.env.DEV || typeof window === "undefined") {
      return;
    }

    window.__musicboxDebug = {
      analyzeCurrentAudio: () => {
        const loop = getOpenDrumLoop(state) ?? Object.values(state.arrangement.loops)[0];
        const kit = getKitById(loop?.activeKitId ?? FACTORY_KITS[0].id) ?? FACTORY_KITS[0];
        return renderPatternOffline({
          kit,
          laneSteps: loop?.laneSteps ?? createLaneSteps(),
          laneFx: loop?.laneFx ?? createLaneFxState(),
          meter: state.meter,
          masterVolume: state.masterVolume,
          tempo: state.tempo,
        });
      },
      snapshot: () => structuredClone(state),
      transportSnapshot: () => ({
        arrangement: {
          currentStep: arrangementTransport.currentStep,
          isClipping: arrangementTransport.isClipping,
          outputLevel: arrangementTransport.outputLevel,
          readyLoops: arrangementTransport.readyLoops,
          schedulerJitterMs: arrangementTransport.schedulerJitterMs,
          totalLoops: arrangementTransport.totalLoops,
        },
        isArrangementPlaying,
        isLoopPlaying,
        preview: {
          currentStep: previewTransport.currentStep,
          isClipping: previewTransport.isClipping,
          outputLevel: previewTransport.outputLevel,
          readySamples: previewTransport.readySamples,
          schedulerJitterMs: previewTransport.schedulerJitterMs,
          totalSamples: previewTransport.totalSamples,
        },
      }),
    };

    return () => {
      delete window.__musicboxDebug;
    };
  }, [arrangementTransport, isArrangementPlaying, isLoopPlaying, previewTransport, state]);

  function handleArrangementPlayToggle() {
    pushBreadcrumb(isArrangementPlaying ? "arrangement-stop" : "arrangement-play");
    setIsLoopPlaying(false);
    setIsArrangementPlaying((current) => !current);
  }

  function handleLoopPlayToggle() {
    pushBreadcrumb(isLoopPlaying ? "loop-stop" : "loop-play");
    setIsArrangementPlaying(false);
    setIsLoopPlaying((current) => !current);
  }

  function handleDispatch(action: WorkstationAction) {
    pushBreadcrumb(`action:${action.type}`);
    if (action.type === "open-drum-loop-step") {
      setIsLoopPlaying(false);
    }
    dispatch(action);
  }

  function handleBackToArrangement() {
    pushBreadcrumb("return-to-arrangement");
    setIsLoopPlaying(false);
    dispatch({
      type: "return-to-arrangement",
    });
  }

  function handleSaveArrangement() {
    const next = upsertSavedArrangement(
      savedArrangements,
      structuredClone(state),
      savedArrangementDraft,
    );

    setSavedArrangements(next.entries);
    setSavedArrangementDraft(next.draftName);
    pushBreadcrumb(`save:${next.draftName}${next.didOverwrite ? ":overwrite" : ""}`);
  }

  function handleLoadSavedArrangement(id: string) {
    const entry = savedArrangements.find((candidate) => candidate.id === id);
    if (!entry) {
      return;
    }

    setIsArrangementPlaying(false);
    setIsLoopPlaying(false);
    dispatch({
      type: "load-workstation-state",
      state: restoreWorkstationState(entry.snapshot),
    });
    setSavedArrangementDraft(entry.name);
    pushBreadcrumb(`load:${entry.name}`);
  }

  function handleDeleteSavedArrangement(id: string) {
    setSavedArrangements((current) => deleteSavedArrangement(current, id));
  }

  function handleClearCrashes() {
    setCrashRecords([]);
  }

  function handleToggleMetronome() {
    setIsMetronomeEnabled((current) => {
      const next = !current;
      pushBreadcrumb(`metronome:${next ? "on" : "off"}`);
      return next;
    });
  }

  function handleMetronomeVolumeChange(volume: number) {
    dispatch({
      type: "set-metronome-volume",
      volume,
    });
    pushBreadcrumb(`metronome-volume:${Math.round(volume)}`);
  }

  function handleTapTempo() {
    const now = performance.now();
    const recentTaps = [...tapTempoRef.current, now].filter((timestamp) => now - timestamp <= 2_500);
    tapTempoRef.current = recentTaps;

    if (recentTaps.length < 2) {
      return;
    }

    const intervals = recentTaps.slice(1).map((timestamp, index) => timestamp - recentTaps[index]);
    const averageInterval = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
    const nextTempo = Math.max(60, Math.min(180, Math.round(60_000 / averageInterval)));
    pushBreadcrumb(`tap-tempo:${nextTempo}`);
    dispatch({
      type: "sequencer",
      action: {
        type: "set-tempo",
        tempo: nextTempo,
      },
    });
  }

  if (showRotateGate) {
    return (
      <main className="app-shell portrait-gate-shell">
        <div className="backdrop" />

        <section className="rotate-gate card">
          <div className="rotate-gate-mark">
            <img alt="" className="rotate-gate-logo" src="/app-icon.svg" />
          </div>

          <div className="rotate-gate-copy-block">
            <p className="eyebrow">Musicbox / Landscape first</p>
            <h1>Turn your phone sideways.</h1>
            <p className="rotate-gate-copy">
              Musicbox now leads with arrangement view and loop editing, and it still expects a
              landscape viewport for the full sequencer surface.
            </p>
            <span className="build-badge build-badge-hero" data-build-label="true">
              {UI_BUILD_LABEL}
            </span>
          </div>

          <div aria-hidden="true" className="rotate-gate-device">
            <div className="rotate-gate-device-screen">
              <div className="rotate-gate-device-grid">
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <div className="backdrop" />

      {state.arrangement.view === "arrangement" ? (
        <ArrangementView
          buildLabel={UI_BUILD_LABEL}
          crashRecords={crashRecords}
          headroomMetrics={headroomMetrics}
          headroomScore={headroomSummary.score}
          headroomStatus={headroomSummary.status}
          isPlaying={isArrangementPlaying}
          isMetronomeEnabled={isMetronomeEnabled}
          metronomeVolume={state.metronomeVolume}
          onClearCrashes={handleClearCrashes}
          onDeleteSavedArrangement={handleDeleteSavedArrangement}
          onDispatch={handleDispatch}
          onLoadSavedArrangement={handleLoadSavedArrangement}
          onSaveArrangement={handleSaveArrangement}
          onSavedArrangementNameChange={setSavedArrangementDraft}
          onMetronomeVolumeChange={handleMetronomeVolumeChange}
          onTapTempo={handleTapTempo}
          onTogglePlay={handleArrangementPlayToggle}
          onToggleMetronome={handleToggleMetronome}
          savedArrangementDraft={savedArrangementDraft}
          savedArrangements={savedArrangements}
          state={state}
          transport={arrangementTransport}
        />
      ) : (
        <DrumEditorView
          buildLabel={UI_BUILD_LABEL}
          crashRecords={crashRecords}
          headroomMetrics={headroomMetrics}
          headroomScore={headroomSummary.score}
          headroomStatus={headroomSummary.status}
          isPlaying={isLoopPlaying}
          isMetronomeEnabled={isMetronomeEnabled}
          metronomeVolume={state.metronomeVolume}
          onClearCrashes={handleClearCrashes}
          onBack={handleBackToArrangement}
          onDeleteSavedArrangement={handleDeleteSavedArrangement}
          onDispatch={handleDispatch}
          onLoadSavedArrangement={handleLoadSavedArrangement}
          onSaveArrangement={handleSaveArrangement}
          onSavedArrangementNameChange={setSavedArrangementDraft}
          onMetronomeVolumeChange={handleMetronomeVolumeChange}
          onTapTempo={handleTapTempo}
          onTogglePlay={handleLoopPlayToggle}
          onToggleMetronome={handleToggleMetronome}
          savedArrangementDraft={savedArrangementDraft}
          savedArrangements={savedArrangements}
          selectedBarLabel={selectedBarLabel}
          state={state}
          transport={previewTransport}
        />
      )}
    </main>
  );
}
