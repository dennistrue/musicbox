# Task: Build desktop drum sequencer v1

## TL;DR
Deliver `musicbox` as a macOS desktop drum sequencer with a strong multi-lane UI, arranger/song blocks, bundled acoustic and electronic kits, custom sample import, and AI-assisted beat generation. The task is re-scoped to match the clarified personal-use requirement: controller/pad capture is not part of v1, and local-only native backend key handling is acceptable without any end-user key-entry UX.

## Task Definition
Implement `musicbox` in two phases, with Phase 1 as the current active release target.

Phase 1: desktop sequencer v1
- packaged desktop application, not browser-hosted
- visually strong drum-machine UI with one clearly labeled/color-coded lane per drum
- bundled factory kits: at least one acoustic kit and one electronic kit with redistribution-safe licensing
- custom sample import and custom-kit assembly
- per-lane sequencer editing with velocity, swing/groove, fills, transitions, and pattern variations
- arranger/song view for chaining beat blocks and fills into sections
- MIDI-oriented lane mapping surface tied to the internal note/velocity model, without requiring live controller or pad capture
- prompt-driven AI beat generation that returns editable pattern/song-block data, not just a raw MIDI file
- local-only native backend handling of the existing OpenAI key, without any end-user key-entry UX

Phase 2: prompt-driven sample and kit acquisition
- prompt to discover, curate, or create new kits/samples
- attribution/license ledger for downloaded or bundled sample assets
- optional AI-assisted kit generation workflow

Non-goals for Phase 1:
- web deployment
- DAW plugin formats
- full online sample marketplace or automated scraping
- realtime collaborative editing
- live controller/pad input capture or recording

## Files Likely Affected
- `package.json`
- `vite.config.ts`
- `playwright.config.ts`
- `src/main.tsx`
- `src/app/App.tsx`
- `src/app/styles.css`
- `src/features/sequencer/*`
- `src/features/audio/*`
- `src/features/ai/*`
- `src/features/midi/*`
- `src/platform/bridge.ts`
- `tests/e2e/*`
- `src-tauri/Cargo.toml`
- `src-tauri/src/main.rs`
- `src-tauri/src/audio/*`
- `src-tauri/src/midi/*`
- `src-tauri/src/openai/*`
- `src-tauri/src/storage/*`
- `src-tauri/tauri.conf.json`
- `assets/kits/*`
- `README.md`

## Context
User requirements and clarifications:
- must be an application, not a web interface
- must look great
- needs acoustic and electronic kits
- needs one sequencer lane per drum with strong visual identity
- needs MIDI mode mapped to the sequencer model
- needs ChatGPT-backed prompt generation for beats, feel, groove, velocity, transitions, and song blocks
- needs an arranger view for juggling blocks, beats, and fills
- needs support for user-loaded samples and future prompt-driven sample/kit discovery or creation
- does not need controller or pad support
- targets macOS only for this phase

Current implementation state:
- the desktop shell, sequencer UI, arranger, kits, sample import, AI flow, and browser-side audio analysis are already in place
- the human-flow and audio bug-hunt slices are complete and archived separately
- local use already relies on a git-ignored repo-root `.env.local` path for the OpenAI key, which is acceptable for this product scope

## Constraints
- Keep the app macOS desktop-first and local-first.
- Sequencer timing must stay deterministic enough for drum-machine use even when the UI is busy.
- AI output must map into a structured internal model for patterns, fills, transitions, and song blocks.
- Bundled samples must have redistribution-compatible licenses; if not, do not ship them.
- Secret handling must stay in the native backend.
- Do not replace the electronic factory kit with synthesized fallback content.
- Live controller/pad capture remains explicitly out of scope for v1.

## Root Cause Evidence (Required for Bug Fixes)
- Evidence observed: not applicable; this is the umbrella product task after multiple completed implementation/debug slices.
- Hypothesis: none.
- Why this is likely the root cause: none.

## Observability Plan
- Keep the beat/song model serializable so AI outputs and arranger edits can be diffed and replayed.
- Retain the human-flow Playwright harness and browser-side audio render analysis as the base regression surface.
- Add native/backend logging around sample loading, local key discovery, kit validation, and OpenAI request/response schema validation where remaining release work requires it.

## Acceptance Criteria
- [x] `musicbox` launches as a packaged desktop app on macOS without a browser dependency.
- [x] The main sequencer view shows one clearly labeled lane per drum with distinct color/icon treatment.
- [x] Users can edit step patterns, velocity, swing/groove, fills, and transitions.
- [x] An arranger view lets users combine beat blocks and fills into a song timeline.
- [x] The app ships with at least one acoustic factory kit and one electronic factory kit with acceptable redistribution terms.
- [x] Users can import their own samples and save custom kits locally.
- [x] A MIDI-oriented mapping surface exists per drum lane without requiring live controller input in v1.
- [x] AI prompting can generate or revise beats and arrangement blocks with groove, feel, and velocity detail, and the results remain editable in the UI.
- [x] Phase 1 ships without embedding secrets in frontend code.
- [x] Local-only native backend key handling via `.env.local` or environment variables is accepted for v1, with no end-user key-entry UX.
- [x] Feature-level human-style regression coverage exists across the current product surface via a dedicated follow-up subtask.
- [ ] Manual packaged-app QA passes for audio feel, imported-sample playback, and AI prompt flow with a real backend key.

## Validation/Test Plan
- Tests:
  - `L1`: beat-model serialization, step editing reducers, groove/velocity transforms, AI schema parsing, sample-kit validation, audio-analysis helpers
  - `L2`: human-flow Playwright coverage for sequencer, arranger, kits, AI flow, sample import, persistence, invalid imports, and audio sanity
  - `L3`: manual packaged-app checks for audio playback feel, imported-sample playback, and AI prompt flow with the existing local backend key path
- Runtime checks:
  - verify kit metadata and sample paths load correctly
  - verify AI responses round-trip into internal pattern and arranger data
  - verify imported samples remain audible after reload
  - verify packaged-app behavior matches preview/build assumptions for the remaining release slice

## Implementation Status
Completed in prior builder passes:
- Created a `Tauri 2 + React/TypeScript + Rust` desktop app foundation with a packaged macOS debug bundle.
- Built a polished sequencer UI with one color-coded lane per drum, transport controls, pattern duplication, and a song-block arranger.
- Added Web Audio playback scheduling for bundled factory kits and imported user samples.
- Bundled acoustic and electronic factory kits using a curated subset of the `Sample Pi` public-domain sample pack, with local attribution notes.
- Added custom sample import, native sample-file persistence, and local session persistence for kits/patterns/arrangement state.
- Added native backend diagnostics, MIDI note mapping UI, and backend-only AI beat generation with frontend fallback.
- Added human-flow Playwright coverage and deterministic browser-side audio analysis.
- Fixed imported-sample persistence, clipping-risk output, and invalid-sample import acceptance.

Remaining gaps:
- Manual packaged-app QA is still required for audio feel, imported-sample playback, and real-key AI flow.
- Phase 2 prompt-driven sample/kit acquisition is not yet proposed as a separate implementation task.

## Related Subtasks
- `./.dev/tasks/archive/2026-03-12-feature-regression-human-flows.md`

## Branch Recommendation
This file now functions as the umbrella product task. Follow-up builder work should happen through approval-gated child tasks with task-specific branches rather than reopening broad direct implementation from this artifact.

## Missing Info
- Decide whether the next builder slice should prioritize a dedicated packaged-app manual QA pass or a separate Phase 2 sample/kit-acquisition task.

## Approval Gate
- [x] Thinker output completed and presented
- [x] Explicit human approval received in a subsequent turn
- [x] Builder started

## Definition of Done
- [ ] Phase 1 implementation complete under the revised scope
- [x] Validation evidence captured for completed slices
- [x] Review passed for completed slices
- [x] Process report generated for completed slices
- [x] LOG updated
- [ ] Follow-up Phase 2 task proposed separately if still desired

## Notes / Hypotheses
- `Tauri 2 + Rust backend` remains the pragmatic fit for a desktop-first app with secure API access, filesystem control, and native integration while still allowing a strong UI.
- The internal source of truth should remain a structured beat/song model, with MIDI semantics as one view of that model rather than a controller-driven requirement.
- The remaining release risks are packaged-app behavior and regression confidence across the full current feature surface.

## Test Level Expectation
`L1 + L2 + L3` with rationale: this remains a multi-surface desktop audio app with UI, native backend, sample assets, AI integration, and release-only behaviors that automation does not fully cover yet.
