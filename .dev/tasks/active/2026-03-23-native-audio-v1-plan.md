# Task: Write native audio v1 plan

## TL;DR
Capture the current native audio decisions in one practical roadmap doc before any audio implementation begins.

## Task Definition
Write the first native audio plan for Musicbox.

Scope:
- document the chosen starting direction for native audio
- keep the plan plain-language and implementation-oriented
- define what is decided now versus what remains intentionally open
- capture the source strategy for drums and the roadmap posture for Juno
- capture the sample sourcing policy for private/testing use
- define the first audio milestones without writing code

Non-goals:
- no audio implementation
- no DSP implementation
- no plugin hosting work
- no asset ingestion pipeline

## Acceptance Criteria
- [x] A dedicated audio plan doc exists in repo docs.
- [x] The doc reflects the thread decisions:
  - unified engine first
  - memory cache first
  - live while editing, cached where practical for arrangement playback
  - drums hybrid, sample-first with shaping
  - Apple-native first, AudioKit as fallback
  - no AUv3 hosting in v1 foundation
  - Juno kept as a three-path roadmap item
  - open/free samples acceptable for testing, evaluated per instrument
- [x] The plan defines concrete first audio milestones.
- [x] Supporting docs/runtime state point to the plan.

## Validation/Test Plan
- `L1`: read the new plan and verify it matches the latest conversation decisions
- `L1`: confirm epic/spec/runtime docs point to the new plan

## Constraints
- Keep this as a planning/documentation change only.
- Do not force final decisions on Juno, long-term cache strategy, or plugin hosting.
- Keep the document understandable without deep DSP background.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Audio plan doc written
- [x] Supporting docs updated
- [x] CURRENT updated

## Outcome Notes
- Native audio roadmap saved in [docs/native-audio-plan.md](/Users/dennistrue/musicbox/docs/native-audio-plan.md).
- [docs/native-epic-plan.md](/Users/dennistrue/musicbox/docs/native-epic-plan.md) now points to the audio roadmap.
- [docs/native-rebuild-behavior-spec.md](/Users/dennistrue/musicbox/docs/native-rebuild-behavior-spec.md) now references the implementation roadmap that supports its audio behavior goals.
