# Task: Verify packaged playback with a reference drum loop

## TL;DR
Define one simple reference loop, play it in the actual packaged macOS app, and verify that what is heard matches what the sequencer says should happen. Missing info: none blocking. Required next-stage reasoning effort: `xhigh` for builder, because this is a packaged-audio debugging slice with live playback verification and likely scheduler/instrumentation work.

## Task Definition
Investigate the user's report that live playback "sounds totally insane" by reducing the problem to a known-good reference loop and verifying the packaged app against that expectation.

Scope:
- define a minimal reference drum loop with explicit expected hits
- load or construct that loop inside the app
- verify packaged-app live playback against the expected hit table
- add instrumentation or observability needed to compare expected events to actual scheduled playback
- fix any discrepancy between expected and actual playback
- add regression protection where practical for the root cause

Reference loop to use unless better evidence appears:
- tempo: `120 BPM`
- swing: `0.00`
- transport mode: `pattern`
- kit: start with the acoustic factory kit
- steps (1-based):
  - `Kick`: `1, 5, 9, 13` at `127`
  - `Snare`: `5, 13` at `104`
  - `Closed Hat`: `1, 3, 5, 7, 9, 11, 13, 15` at `72`
  - all other lanes silent

Expected audible result:
- stable four-on-the-floor kick pulse
- backbeat snare on beats 2 and 4
- even eighth-note hats
- no extra flam/duplicate hits, no timing collapse, no runaway density, no obviously wrong lane triggering

Non-goals:
- do not redesign the whole audio engine unless evidence forces it
- do not change bundled kits or samples unless they are proven to be the source of the issue
- do not add controller/pad support
- do not treat browser-preview offline analysis as sufficient by itself for this bug

## Files Likely Affected
- `src/app/App.tsx`
- `src/features/audio/useTransport.ts`
- `src/features/audio/engine.ts`
- `src/features/sequencer/model.ts`
- `src/features/sequencer/state.ts`
- `src/platform/bridge.ts`
- `tests/e2e/*`
- `README.md`
- `.dev/tasks/*`

## Context
Observed evidence:
- current browser-preview regression coverage is green, including deterministic audio-analysis checks
- those checks validate rendered/output analysis, but not packaged-app live playback as heard by the user
- the user reports that pressing play in the actual app sounds "totally insane"
- the live playback path still depends on `useTransport.ts`, which schedules in real time using `AudioContext.currentTime` and `setInterval`

Inference from the above:
- there is likely a mismatch between offline-render correctness and real-time packaged-app playback behavior
- likely classes of failure include duplicate scheduling, runaway transport timing, wrong persisted state, wrong transport mode, or lane/sample triggering mismatches that only show up in live playback

## Constraints
- Treat this as a packaged-app bug, not a browser-preview-only issue.
- Root cause with evidence before fix.
- Prefer observability-first instrumentation so the expected loop can be compared directly to scheduled playback.
- Keep the reference loop intentionally simple so audible mismatch is obvious.
- Preserve local-only native backend key handling; no key UX work belongs in this slice.

## Root Cause Evidence (Required for Bug Fixes)
- Evidence observed:
  - automated browser-preview audio checks are green
  - user reports severe live-playback mismatch in the packaged app
  - live scheduling and offline analysis are related but not identical execution paths
- Hypothesis:
  - real-time playback in the packaged app is diverging from the intended event schedule, and the current regression surface does not yet verify the heard result against a simple canonical loop
- Why this is likely the root cause:
  - if the issue only appears during live playback, deterministic offline checks can still pass while the packaged app sounds wrong

## Observability Plan
- Add a packaged-playback debug path or event log for the reference loop if needed.
- Compare expected hit events to scheduled real-time events.
- If practical, add a visible debug summary in development builds for current loop, transport mode, and scheduled event counts.
- Keep any added instrumentation reversible and scoped to development/debugging.

## Acceptance Criteria
- [x] A simple reference loop is defined and reproducible in the app.
- [ ] Packaged-app playback is checked against the expected audible result for that loop.
- [x] At least one concrete root cause is identified if playback is wrong, or a documented no-findings result is produced if the issue cannot be reproduced.
- [x] Any reproduced playback defect is fixed with regression protection where practical.
- [x] Browser-preview and packaged-app validation both still pass after the fix.

## Validation/Test Plan
- Tests:
  - `L1`: any helper or schedule-model tests needed for the diagnosed root cause
  - `L2`: keep browser-preview regression coverage green
  - `L3`: manual packaged-app verification using the explicit reference loop and expected hit table
- Runtime checks:
  - verify the app is in `pattern` mode, not `song` mode, during the reference-loop check
  - verify only the intended lanes are active
  - verify heard playback matches the expected kick/snare/hat pattern
  - verify there are no duplicate or runaway triggers during sustained playback

## Branch Recommendation
`codex/debug/packaged-audio-reference-loop`

## Missing Info
- No blocking missing info. If the user notices a specific lane sounding wrong or timing symptom (too fast, doubled, random hits, etc.), fold that into builder work as additional evidence.

## Approval Gate
- [x] Thinker output completed and presented
- [x] Explicit human approval received in a subsequent turn
- [x] Builder started

## Definition of Done
- [ ] Reference loop verification is completed
- [x] Root cause is identified and fixed, or documented as not reproduced
- [ ] Validation evidence is captured
- [ ] Review passes
- [ ] Process report is generated
- [ ] LOG is updated

## Notes / Hypotheses
- The current reference loop is intentionally sparse because dense default content can hide scheduler/pathology problems.
- Root cause found during builder work: `App.tsx` rebuilt `playbackSequence` on every render, while `useTransport.ts` restarted the live scheduler whenever `sequence` changed. Because the transport updates React state as it schedules, live playback could repeatedly restart from early steps and sound chaotic. The fix keeps the sequence identity stable across transport-state re-renders and adds a live reference-loop regression that waits for one exact 14-hit cycle.

## Test Level Expectation
`L1 + L2 + L3` with rationale: this is a live-audio packaged-app bug report that needs root-cause debugging, existing regression preservation, and direct manual verification of the real playback path.
