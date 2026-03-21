# Task: Broaden human-flow bug hunt and analyze sound output

## TL;DR
Current checks still miss two classes of failure: broader interactive runtime bugs outside the single existing Playwright journey, and audio-output defects that do not show up in UI assertions. Add more human-flow coverage plus a deterministic sound-analysis path, use those checks to reproduce real failures, and fix the issues they expose.

## Task Definition
Implement a second bug-hunt slice for `musicbox` focused on runtime correctness and audible output quality.

Scope:
- expand the existing user-like E2E coverage beyond the current single happy path
- add a deterministic way to render the sequencer output for automated analysis
- analyze the rendered audio for silence, clipped peaks, missing hits, timing drift, and kit/sample load failures
- use failing UI/audio checks to identify concrete defects
- fix the defects surfaced by those checks and keep regression protection in place

Non-goals:
- do not add MIDI controller or pad support; the user explicitly does not need it
- do not redesign the app architecture or replace the audio engine wholesale unless evidence forces it
- do not add subjective "AI music taste" scoring; keep audio analysis measurable and defect-oriented

## Files Likely Affected
- `package.json`
- `playwright.config.ts`
- `tests/e2e/*`
- `src/app/App.tsx`
- `src/features/audio/useTransport.ts`
- `src/features/audio/*`
- `src/features/sequencer/*`
- `src/platform/bridge.ts`
- `src-tauri/src/lib.rs`
- `README.md`

## Context
Observed evidence:
- `npm test` passes
- `npm run test:e2e` passes
- `npm run build` passes
- `cargo check --manifest-path /Users/dennistrue/musicbox/src-tauri/Cargo.toml` passes
- `npm exec tauri build -- --debug` passes
- the current E2E suite contains one main user journey only
- there is still no automated assertion against the actual rendered sound output
- local tooling can support audio analysis because `ffmpeg` is installed with `astats`, `ebur128`, `silencedetect`, `volumedetect`, `showspectrumpic`, and `showwavespic`

Code-level evidence:
- the playback path in `src/features/audio/useTransport.ts` schedules directly to `AudioContext.destination`
- sample fetch/decode failures are currently swallowed in the preload path
- readiness counts are surfaced in the UI, but no automated check verifies the audio content itself
- there is no deterministic offline-render hook or audio artifact capture path for tests today

Inference from the above:
- a sequence can be visually correct while still sounding wrong or incomplete
- broader runtime/audio defects can pass all current checks because the test stack does not inspect the actual waveform

## Constraints
- Follow bug policy: root-cause-with-evidence before each fix.
- Keep the new checks close to user-observable behavior.
- Preserve the macOS desktop-app direction.
- Keep changes small and reversible.
- Treat audio analysis as deterministic validation, not a subjective listening test.
- MIDI controller work remains out of scope for this slice.

## Root Cause Evidence (Required for Bug Fixes)
- Evidence observed:
  - existing automated checks are green
  - current E2E coverage is narrow
  - no automated sound-output verification exists
  - the current transport code has no testable render/analyze seam and quietly ignores sample decode failures
- Hypothesis:
  - runtime and audio defects are escaping because the current harness verifies visible UI state and build health, but not the rendered waveform or a wider set of user journeys
- Why this is likely the root cause:
  - if the failure is audible rather than visible, or only appears in a different flow than the current test, the present checks will not catch it

## Observability Plan
- Extend Playwright coverage with traces/screenshots on failure.
- Add a deterministic audio-render path suitable for test capture.
- Persist audio-analysis artifacts on failure when practical: waveform/spectrum images and summary stats.
- Add targeted logging around sample-load failures, transport scheduling, and imported-sample playback only where tests expose ambiguity.

## Acceptance Criteria
- [x] Broader human-flow E2E coverage exists for at least transport, kit switching, pattern switching, arranger playback, imported-sample playback, and reload persistence.
- [x] Automated sound-output analysis runs locally and verifies at least non-silence, sane peak level, and expected hit presence/timing for a known pattern.
- [x] At least one real failure is reproduced by the new UI/audio checks, or a documented no-findings result is produced with evidence if none are found.
- [x] Defects found by the new checks are fixed with regression coverage.
- [x] Existing build/package validation still passes after the fixes.

## Validation/Test Plan
- Tests:
  - `L1`: add focused logic tests for any new render/analyze helpers
  - `L2`: broaden Playwright user-flow coverage
  - `L2`: add deterministic audio-analysis tests against a known pattern and kit
  - `L3`: rerun packaged-app smoke/build checks after fixes
- Runtime checks:
  - confirm the transport produces audible output for a known four-on-the-floor pattern
  - confirm imported samples still sound after reload, not just display metadata
  - confirm kit switching changes actual output instead of only UI state
  - confirm no obvious clipping/silence/timing collapse appears in rendered analysis artifacts

## Branch Recommendation
`codex/debug/audio-analysis-bug-hunt`

Recommended base:
- branch from the current `codex/debug/human-flow-e2e-bug-hunt` work so the existing Playwright harness is reused rather than duplicated

## Missing Info
- No blocking missing info. If the user has specific audible failures they noticed, those should be folded into the test matrix during builder work.

## Approval Gate
- [x] Thinker output completed and presented
- [x] Explicit human approval received in a subsequent turn
- [x] Builder started

## Definition of Done
- [x] Broader UI/audio bug-hunt harness added
- [x] Runtime/audio defects found and fixed, or documented as not reproduced
- [x] Validation evidence captured
- [x] Review passed
- [x] Process report generated
- [x] LOG updated

## Notes / Hypotheses
- The strongest implementation path is likely a deterministic render seam, probably via `OfflineAudioContext` or an equivalent testable render helper, with `ffmpeg` analysis as a secondary artifact/check layer rather than the only source of truth.
- Because the existing app already runs in browser-preview mode for Playwright, the most pragmatic first pass is a hybrid: drive the UI like a user, then capture and analyze audio output deterministically from the same state.
- Sample-load and decode failures are especially likely to hide right now because the preload path suppresses errors and only updates a readiness counter.

## Test Level Expectation
`L1 + L2 + L3` with rationale: this slice combines user-flow regression testing with deterministic audio-output validation and packaged-app smoke checks.
