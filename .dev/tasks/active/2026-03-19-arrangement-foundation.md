# Task: Add arrangement foundation and drum loop editor

## TL;DR
Expand Musicbox from a single-loop drum PWA into a loop-workstation foundation with an arrangement-first master view, `16` arrangement bars, a drums lane plus a song-notes lane, bar-linked loop identities with stable colors, arrangement mixer controls, and the existing drum sequencer reused as the first instrument editor.

## Task Definition
Implement the first arrangement slice approved by the user.

Scope:
- add an arrangement-first master view with `16` horizontal bars
- keep global `tempo`, `master volume`, `meter`, and arrangement `play/stop`
- add a drums lane whose cells reference reusable drum loops
- add a song-notes lane for section labels / arrangement notes
- clicking an empty drum cell creates a new loop and opens the drum editor
- clicking a populated drum cell opens the referenced drum loop
- matching loop references share a stable color family
- support loop `copy`, `move`, and `delete` from the arrangement view
- add a slide-out arrangement mixer pane for the drums lane with:
  - `level`
  - `balance`
  - `EQ`
  - `compression`
  - `mute`
  - `solo`
  - live lane meter
- keep the existing drum sequencer as the first instrument editor with local preview playback
- keep phone-first landscape handling and the visible build badge

Non-goals:
- no Juno synth yet
- no bass synth yet
- no sampler/looper/voice/theremin/toolkit yet
- no full multi-instrument audio architecture beyond the first drums lane
- no arrangement file export/import or sync yet

## Files Likely Affected
- `src/app/App.tsx`
- `src/app/styles.css`
- `src/features/arrangement/*`
- `src/features/audio/engine.ts`
- `src/features/audio/useTransport.ts`
- `src/vite-env.d.ts`
- `tests/e2e/musicbox.spec.ts`
- `.dev/*`

## Context
- The branch had already converged on a strong mobile-first drum sequencer with lane FX, DSP, metering, and Tailscale/LAN access.
- The user approved a roadmap to branch out into a broader Musicbox workstation, starting with the arrangement master view and using the current drum sequencer as the first instrument lane.
- The safest architecture for this first slice is a new arrangement/workstation reducer that wraps the existing drum reducer for the currently open loop, plus a separate arrangement transport that plays rendered loop buffers per bar.

## Constraints
- Keep changes small and reversible where practical.
- Preserve the current browser-first/mobile-first runtime.
- Preserve the current drum sequencer/editor behavior rather than rewriting its DSP stack.
- Keep the first slice limited to arrangement foundation plus drums as the first instrument.

## Acceptance Criteria
- [x] A new arrangement-first master view exists with `16` bars.
- [x] The arrangement exposes global `Play/Stop`, `Tempo`, `Master Volume`, and `Meter`.
- [x] Arrangement playback traverses bars, while the drum editor still previews only the current loop.
- [x] Empty drum bars create/open a new loop; populated bars open the referenced loop.
- [x] Matching loop references share a stable color family.
- [x] Arrangement supports loop `copy`, `move`, and `delete`.
- [x] Arrangement includes a song-notes lane.
- [x] Drums lane icon opens a slide-out mixer with `level`, `balance`, `EQ`, `compression`, `mute`, `solo`, and a live level meter.
- [x] The previous drum sequencer survives as the first instrument editor.

## Validation/Test Plan
- `L1`: arrangement model/state tests for loop creation, migration, copy/move/delete, and sequencer-wrapper behavior
- `L1`: arrangement transport hook tests for buffer warmup and bar traversal
- `L2`: browser coverage for arrangement create/edit/copy, notes editing, mixer pane updates, portrait rotate gate, and iPhone 14 landscape fit

## Branch Recommendation
Current branch remains acceptable for this approved slice.

## Missing Info
- None blocking for the arrangement foundation slice.

## Approval Gate
- [x] Thinker output completed and presented
- [x] Explicit human approval received in a subsequent turn
- [x] Builder started

## Definition of Done
- [x] Arrangement foundation implemented
- [x] Validation evidence captured
- [x] Review passed
- [x] `CURRENT` updated
- [x] `LOG` updated

## Implementation Notes
- Added `src/features/arrangement/` with a new workstation model, arrangement reducer, loop-family colors, lane mixer settings, and legacy migration from the previous single-sequencer local-storage shape.
- Added a dedicated arrangement transport that pre-renders referenced drum loops as full bars and schedules them through a live arrangement lane bus, leaving the existing drum preview transport intact.
- Replaced the app shell with an arrangement-first master surface and a drum-editor subview while preserving the landscape-first mobile UX.
- Kept the visible build badge and bumped it to `v0.2.0-r21`.
- Follow-up review pass: fixed the inherited low-height transport-card grid and utility-action rules that were scrambling the new workstation top controls, reintroduced compact stage headers for the arrangement/editor screens, and bumped the visible build badge to `v0.2.0-r22`.
- Razor pass follow-up: removed explanatory titles/bylines from the arrangement and drum-editor windows, collapsed low-frequency actions into compact settings menus, demoted the notes lane, disabled zoom in the viewport meta, suppressed text selection on the interactive shell, and bumped the visible build badge to `v0.2.0-r24`.
- Shell overhaul follow-up: replaced the old top strip with a slim left global rail, moved transport/master controls into circular thumb-reach icons with animated volume and tempo rings, expanded low-frequency globals behind the rail settings panel, and converted the lane mixer, note pane, and lane FX editor into swipe-dismissable stage overlays while preserving the dominant main surface. Bumped the visible build badge to `v0.2.0-r25`.
- State-slice follow-up: expanded the arrangement model with six layout-only instrument lanes, explicit 16-bar and 8-bar viewport constants, and selection-based loop copy/move/delete reducers that shift occupied targets right while keeping the clipboard actions as compatibility shims.
- Workstation-shell follow-up: moved the global rail to the right, split it into dedicated `MSTR`, `Tempo`, `CPU`, and `Save/Load` panes, widened the arrangement to an 8-bar in-frame viewport with internal horizontal/vertical scrolling, added arrangement save/load, crash logging, browser-runtime headroom telemetry, a regression inventory document, and widened the main-area overlays for the new shell.
- Direct-manipulation follow-up: aligned the trash-can interaction with the user requirement by deleting the selected loop family everywhere in the arrangement, not just the current reference, and bumped the visible build badge to `v0.2.0-r26`.
- Layout-repair follow-up: fixed the low-height shell composition bugs by keeping the editor stage vertically occupied, turning the expanded right rail into an overlay instead of consuming stage width, compressing global/mixer/FX pane headers, and adding geometry assertions for master/mixer/FX layout. Bumped the visible build badge to `v0.2.0-r27`.
- Manual simulation follow-up: added `docs/view-checklist.md` and captured a fresh `iPhone 14` landscape screenshot sweep. That pass initially exposed remaining visual issues the current assertions did not catch, especially a large dead zone above the drum editor grid and residual crowding in the arrangement mixer header.
- Regression-suite follow-up: added the repo-maintained numbered regression matrix in `docs/regression-suite.md`, updated `AGENTS.md` so future feature/layout changes must keep it current, repaired the stage-row placement and mixer density after the first simulated run failed, then restarted and completed a timed simulated-browser regression pass logged in `docs/regression-runs/2026-03-20-r27-simulated.md`.
- Regression-suite follow-up continued: added a deterministic pure full-system audio render harness in `src/features/audio/system-render.ts`, plus new full-system audio tests covering render boundedness, repeated-loop consistency, panning, stress renders, storage round-trips, and live-edit stability; the numbered suite now marks items `100-107` as implemented, leaving only the combined visual-plus-audio smoke case as partial.
- Regression-suite follow-up finalized: extracted pure arrangement storage codecs and tests, expanded the browser suite for reload persistence, swipe-dismiss thresholds, mixer/kit/FX flows, crash-log clearing, and playback while panes are open and the arrangement scrolls, then reran the canonical timed regression in `docs/regression-runs/2026-03-20-r27-expanded.md`. The numbered suite now leaves only `8`, `49`, and `107` outside full implementation.
- Regression-suite closure follow-up: tightened the arrangement vertical-scroll alignment assertion, relied on the existing multi-lane arrangement-audibility helper test for mute/solo combinations, fixed the runtime so opening the drum editor no longer drops arrangement playback, and validated the new browser continuity case `arrangement playback survives live step, FX, and mixer edits`. Logged the restart-on-failure closure run in `docs/regression-runs/2026-03-20-r27-gap-closure.md`; the numbered suite now has no remaining gaps for the current simulated-browser surface.
- Regression-harness follow-up: upgraded `.tmp/regression-run/view-sweep.mjs` so the simulated screenshot sweep now writes per-view geometry and scroll state to `.tmp/regression-run/views/report.json` for every named view instead of only the final pane state, then reran the canonical timed regression and logged it in `docs/regression-runs/2026-03-20-r27-per-view-report.md`.
- UX-polish follow-up: tightened the compact right-rail icon sizing/centering, converted global panes into opaque slide-out shells with stage-tap dismissal, cleaned up the save/load cards, simplified CPU wording, slowed peak-hold decay, added tap tempo plus a persisted metronome toggle, and switched drum-loop copying to copy-on-write with explicit `master` / `copy` / `unique` arrangement states and detach-on-edit behavior. Bumped the visible build badge to `v0.2.0-r28` and logged the restart-on-failure validation run in `docs/regression-runs/2026-03-20-r28-ux-polish.md`.
- Global-kit and rail-fit follow-up: made drum-kit changes global across all drum loops, restored every saved workstation to a single preferred/global drum kit, seeded newly created loops from that global kit, added persisted metronome volume, tightened the compact right-rail geometry again, and compacted the low-height tempo and mixer panes so the rail text, mixer first card, and editor toolbar all fit within the simulated iPhone 14 landscape shell. Bumped the visible build badge to `v0.2.0-r30`, extended the numbered suite with explicit global-kit/metronome/rail-fit items, and upgraded the per-view screenshot sweep to fail automatically on tempo-button escape, mixer-card overflow, or editor-toolbar overlap. Logged the canonical restart-on-failure run in `docs/regression-runs/2026-03-21-r30-global-kit-and-rail-fit.md`.

## Validation Evidence
- Passed: `npm test`
- Passed: `npm run build`
- Passed: `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed again after the top-shell review fix: `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed again after the razor pass: `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed again after the left-rail shell overhaul: `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed the arrangement state/model slice validation after the direct-manipulation update: `npx vitest run src/features/arrangement/model.test.ts src/features/arrangement/state.test.ts src/features/arrangement/useArrangementTransport.test.ts`
- Passed again after the right-rail workstation shell, diagnostics, and direct-manipulation delete fix: `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed again after the low-height layout repair: `npm test -- src/features/arrangement/state.test.ts src/features/audio/useTransport.test.ts`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed a restarted timed simulated-browser regression run: state/model bundle, DSP/transport/diagnostics bundle, `npm run build`, `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`, and a documented iPhone 14 landscape screenshot/scroll review captured in `docs/regression-runs/2026-03-20-r27-simulated.md`
- Passed a restarted timed simulated-browser regression run after the UX-polish fixes: state/model bundle, DSP/transport/diagnostics bundle, `npm run build`, `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`, and the repaired per-view screenshot/scroll sweep captured in `docs/regression-runs/2026-03-20-r28-ux-polish.md`
- Passed exploratory targeted validation for the global-kit and metronome-volume slice: `npm test -- src/features/arrangement/state.test.ts src/features/arrangement/storage.test.ts`, `npx tsc --noEmit`, `npm exec playwright test tests/e2e/musicbox.spec.ts --project=chromium`, and `node .tmp/regression-run/view-sweep.mjs`
- Passed the canonical restarted regression after the rail/text-bound fix: `bash .tmp/regression-run/run-regression.sh`, covering the state/model/storage bundle, DSP/transport/diagnostics/full-system audio bundle, production build, browser simulated e2e suite, and the hardened per-view screenshot sweep captured in `docs/regression-runs/2026-03-21-r30-global-kit-and-rail-fit.md`

## Follow-up Slice
- Add the next instrument framework slices on top of the arrangement foundation:
  - Juno-style synth
  - bass synth
  - sampler
  - looper
  - voice recorder with autotune
  - toolkit lane
  - theremin / accelerometer lane
- Decide how arrangement-level persistence should evolve now that the previous save/load UI has been superseded by loop-based composition.

## Test Level Expectation
`L1 + L2` with rationale: this slice changes the app’s root interaction model, persistent state shape, and transport split, so pure reducer tests plus browser flow coverage are both necessary.
