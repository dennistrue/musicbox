import type { DrumId } from "../features/sequencer/model";
import {
  generateFallbackBeatIdea,
  type BeatIdeaContext,
  type GeneratedBeatIdea,
} from "../features/ai/fallback";

export interface BackendDiagnostics {
  nativeRuntime: boolean;
  openAiConfigured: boolean;
  openAiSource?: string;
  midiInputs: Array<{ id: string; name: string }>;
  message: string;
}

interface PersistedSample {
  path: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }
      reject(new Error("Could not read file as data URL."));
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error("Could not read imported file."));
    };
    reader.readAsDataURL(file);
  });
}

export async function getBackendDiagnostics(): Promise<BackendDiagnostics> {
  return {
    nativeRuntime: false,
    openAiConfigured: false,
    midiInputs: [],
    message: "Native backend features are inactive in the stripped-down PWA build.",
  };
}

export async function generateBeatIdea(
  prompt: string,
  context: BeatIdeaContext,
): Promise<GeneratedBeatIdea> {
  return generateFallbackBeatIdea(prompt, context);
}

export async function persistImportedSample(
  _drumId: DrumId,
  file: File,
): Promise<PersistedSample | null> {
  return {
    path: await readFileAsDataUrl(file),
  };
}
