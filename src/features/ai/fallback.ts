export interface BeatIdeaContext {
  tempo: number;
  meter?: string;
  activePatternName?: string;
}

export interface GeneratedBeatIdea {
  summary: string;
  suggestedTempo: number;
  note: string;
}

export function generateFallbackBeatIdea(
  prompt: string,
  context: BeatIdeaContext,
): GeneratedBeatIdea {
  return {
    summary: "AI beat generation is not part of the stripped-down PWA scope.",
    suggestedTempo: context.tempo,
    note: `Prompt ignored: ${prompt}`,
  };
}
