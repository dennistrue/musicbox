# Task: Feature-by-feature human-flow regression coverage

## TL;DR
Define and then implement a per-feature human-style regression matrix for the current `musicbox` product surface. The goal is not hypothetical perfection; it is full regression coverage of the features that actually exist today, with automated coverage where practical and explicit manual checks where desktop packaging or real backend behavior cannot be represented in browser preview.

## Task Definition
Create a dedicated regression slice that maps each current user-facing feature to at least one human-like regression path and implements the missing coverage.

Scope:
- enumerate the current product surface feature by feature
- define a human-like test path for each feature
- implement the missing automated coverage for browser-preview-representable features
- define the manual `L3` checklist for packaged-app-only or real-backend-only behavior
- keep test naming and documentation explicit so each feature has a visible coverage home

Non-goals:
- do not add controller or pad-input features
- do not claim coverage for future features that do not exist yet
- do not chase synthetic 100% metric coverage; target real user-facing regression protection

## Files Likely Affected
- `package.json`
- `playwright.config.ts`
- `tests/e2e/*`
- `src/features/audio/*`
- `src/features/sequencer/*`
- `src/app/App.tsx`
- `src/platform/bridge.ts`
- `README.md`
- `.dev/tasks/*`

## Context
Observed evidence:
- current regression coverage includes reducer tests, one earlier human-flow pass, and a newer browser-side audio-analysis pass
- current product surface is broader than the existing named E2E scenarios
- the user explicitly wants per-feature human/user-like tests to drive fuller regression confidence
- packaged-app audio feel and AI behavior through the existing local key path still require manual verification

Current feature surface to cover:
- app launch and runtime diagnostics
- transport controls
- tempo and swing controls
- lane sequencing and velocity cycling
- pattern selection and duplication
- arranger block add/edit/move/remove behavior
- transport mode switching between pattern and song
- factory kit switching
- valid custom sample import
- invalid sample rejection
- persistence across reload
- AI generate/apply flow
- MIDI note mapping surface
- audio render sanity and sample readiness
- packaged-app smoke behavior

## Constraints
- Keep the tests user-facing and recognizable as real usage.
- Reuse the current Playwright and browser-side audio-analysis harness instead of replacing it.
- Treat "full regression coverage" as coverage of the current committed feature surface, not future scope.
- Separate automated `L2` coverage from manual packaged-app `L3` checks where tooling limits require it.
- Controller/pad input remains out of scope.

## Root Cause Evidence (Required for Bug Fixes)
- Evidence observed:
  - several important features are already implemented
  - current automated E2E coverage still represents only a subset of that full surface
  - previous bug-hunt slices found real issues only after adding human-like and audio-aware flows
- Hypothesis:
  - missing per-feature regression mapping is allowing some implemented behaviors to remain unguarded
- Why this is likely the root cause:
  - features that do not have a named regression path are easier to break silently during future work

## Observability Plan
- Keep Playwright traces/screenshots on failure.
- Reuse deterministic audio render analysis where a feature has audible output expectations.
- Add small feature-specific helpers only when they remove ambiguity in assertions.
- Make the feature-to-test mapping explicit in either test names or a short matrix section in `README.md`.

## Feature Coverage Matrix
- `Launch / Runtime`
  - automated: app loads, heading/runtime indicators render, no page errors
  - manual: packaged `.app` launches cleanly on macOS
- `Transport / Tempo / Swing`
  - automated: play/stop controls respond, tempo/swing changes affect deterministic audio analysis
  - manual: packaged-app feel check for timing and responsiveness
- `Lane Sequencer`
  - automated: multiple lanes cycle through velocities and remain visible after edits
- `Pattern Management`
  - automated: select patterns, duplicate variation, edit duplicated content independently
- `Arranger / Song Blocks`
  - automated: add, rename, reorder, remove, set repeats, set transitions, switch song transport mode
- `Factory Kits`
  - automated: switch kits, verify labels and rendered audio differ
- `Custom Samples`
  - automated: import valid sample, hear it in deterministic analysis, persist through reload
  - automated: reject invalid sample with visible error
- `Persistence`
  - automated: edited state, selected kit, mappings, and custom imports survive reload when expected
- `AI Composer`
  - automated: generate beat, apply beat, confirm result remains editable
  - manual: real-backend prompt quality through the existing local key path
- `MIDI Mapping Surface`
  - automated: toggle MIDI mode, edit lane note numbers, verify persisted mapping
  - manual: none required for controller capture because that scope is excluded
- `Audio Sanity`
  - automated: non-silence, no clipping, expected event counts, missing sample failures surfaced
- `Packaged-App Smoke`
  - automated: build debug bundle
  - manual: launch packaged app and exercise the shortest core flow

## Acceptance Criteria
- [x] Every current user-facing feature has at least one named human-style regression path.
- [x] Automated coverage exists for all browser-preview-representable features in the current product surface.
- [x] Manual `L3` checks are explicitly defined for packaged-app-only or real-backend-only behaviors.
- [x] Feature-to-test mapping is visible and maintainable.
- [x] The resulting regression suite passes on the branch after any required fixes.

## Validation/Test Plan
- Tests:
  - `L1`: helper coverage for any new feature-specific assertion utilities
  - `L2`: expanded Playwright E2E matrix plus browser-side audio-analysis assertions
  - `L3`: packaged-app smoke checklist and local-key AI/manual QA checklist
- Runtime checks:
  - verify each feature listed in the matrix has a matching test or explicit manual check
  - verify failing coverage drives fixes before final green status is accepted

## Branch Recommendation
`codex/test/feature-regression-human-flows`

## Missing Info
- No blocking missing info. If there are specific features you personally distrust most, they should be prioritized first during builder work.

## Approval Gate
- [x] Thinker output completed and presented
- [x] Explicit human approval received in a subsequent turn
- [x] Builder started

## Definition of Done
- [x] Feature-by-feature regression matrix is implemented
- [x] Any newly exposed bugs are fixed with regression protection
- [x] Validation evidence is captured
- [x] Review passes
- [x] Process report is generated
- [x] LOG is updated

## Implementation Status
Completed in this builder pass:
- Expanded the Playwright suite to cover launch/runtime, transport, tempo/swing, lane editing, pattern duplication independence, arranger edits/song mode, factory kit switching, valid/invalid sample imports, persistence, AI apply/edit flow, and MIDI mapping persistence.
- Reused the browser-side audio-analysis hook for audible validation inside the human-flow paths.
- Added a durable regression-surface summary and manual packaged-app checklist to `README.md`.

Bug status from this pass:
- No new product defect remained after the regression matrix was implemented.
- The failing iterations during builder work were due to harness assumptions that were corrected inside the test suite itself.

## Notes / Hypotheses
- The right definition of "full regression coverage" here is "coverage for the current feature surface," not a claim that every possible user behavior is automated.
- The existing audio-analysis harness should be reused aggressively because audible regressions are part of the product, not a side concern.

## Test Level Expectation
`L1 + L2 + L3` with rationale: this task is explicitly about broad user-facing regression confidence across UI, audio, persistence, AI, and packaged-app behavior.
