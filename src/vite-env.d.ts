/// <reference types="vite/client" />

import type { AudioAnalysisResult } from "./features/audio/engine";
import type { WorkstationState } from "./features/arrangement/model";

declare global {
  interface Window {
    __musicboxDebug?: {
      analyzeCurrentAudio: () => Promise<AudioAnalysisResult>;
      snapshot: () => WorkstationState;
      transportSnapshot: () => {
        arrangement: {
          currentStep: number | null;
          isClipping: boolean;
          outputLevel: number;
          readyLoops: number;
          schedulerJitterMs: number;
          totalLoops: number;
        };
        isArrangementPlaying: boolean;
        isLoopPlaying: boolean;
        preview: {
          currentStep: number | null;
          isClipping: boolean;
          outputLevel: number;
          readySamples: number;
          schedulerJitterMs: number;
          totalSamples: number;
        };
      };
    };
  }
}
