# Regression Run: `r30` global kit and low-height rail fit

Date: `2026-03-21`
Build: `v0.2.0-r30`
Target: simulated browser and local test framework
Source suite: [Regression Suite](/Users/dennistrue/musicbox/docs/regression-suite.md)

## Goal
- Validate the `r30` pass for:
  - global drum-kit propagation across all loops
  - persisted metronome volume
  - tighter compact rail geometry
  - low-height tempo-pane fit
  - low-height mixer first-card fit
  - stricter per-view screenshot sweep failures

## Policy
- If any step fails, stop.
- Fix the failure.
- Restart the regression from step `1`.

## Attempt History
1. First exploratory pass exposed two issues before the canonical restart:
   - `R4` browser regression failed because the new tempo-button bounds assertion treated the full-width copy span as escaped content.
   - `R5` view sweep failed for the same reason while the mixer fit check was already green.
   - Fix: tightened the rail text styling in [styles.css](/Users/dennistrue/musicbox/src/app/styles.css) so the BPM and meter copy use real content width, not full-button width.
   - Action: started the canonical timed regression from `R1`.
2. The canonical run below passed cleanly.

## Executed Steps
1. `R1` `npm test -- src/features/sequencer/state.test.ts src/features/arrangement/model.test.ts src/features/arrangement/state.test.ts src/features/arrangement/storage.test.ts`
   - Result: `PASS`
   - Duration: `2s`
2. `R2` `npm test -- src/features/audio/engine.test.ts src/features/audio/useTransport.test.ts src/features/audio/system-render.test.ts src/features/arrangement/useArrangementTransport.test.ts src/features/diagnostics/runtime.test.ts src/features/diagnostics/crash.test.ts src/features/diagnostics/headroom.test.ts`
   - Result: `PASS`
   - Duration: `14s`
3. `R3` `npm run build`
   - Result: `PASS`
   - Duration: `3s`
4. `R4` `npm exec playwright test tests/e2e/musicbox.spec.ts --project=chromium`
   - Result: `PASS`
   - Duration: `30s`
5. `R5` `node .tmp/regression-run/view-sweep.mjs`
   - Result: `PASS`
   - Duration: `15s`

## Coverage Added In This Pass
- Browser regression now proves:
  - tempo-rail BPM and meter copy stay inside the compact button
  - the mixer first card fits completely inside the visible overlay grid
  - the drum editor still keeps its toolbar above the grid
- State and storage coverage now proves:
  - drum-kit changes propagate globally across all drum loops
  - new drum loops inherit the current global drum kit
  - metronome volume persists through autosave and named arrangement saves
- The per-view screenshot sweep now fails automatically when:
  - page overflow appears
  - tempo-rail copy escapes its button
  - the mixer first card overflows its overlay grid
  - the drum-editor toolbar overlaps the sequencer grid

## Artifacts
- Geometry report:
  - [report.json](/Users/dennistrue/musicbox/.tmp/regression-run/views/report.json)
- Screenshots:
  - [01-arrangement-home.png](/Users/dennistrue/musicbox/.tmp/regression-run/views/01-arrangement-home.png)
  - [02-arrangement-scroll-x.png](/Users/dennistrue/musicbox/.tmp/regression-run/views/02-arrangement-scroll-x.png)
  - [03-arrangement-scroll-y.png](/Users/dennistrue/musicbox/.tmp/regression-run/views/03-arrangement-scroll-y.png)
  - [04-master-open.png](/Users/dennistrue/musicbox/.tmp/regression-run/views/04-master-open.png)
  - [05-tempo-open.png](/Users/dennistrue/musicbox/.tmp/regression-run/views/05-tempo-open.png)
  - [06-cpu-open.png](/Users/dennistrue/musicbox/.tmp/regression-run/views/06-cpu-open.png)
  - [07-storage-open.png](/Users/dennistrue/musicbox/.tmp/regression-run/views/07-storage-open.png)
  - [08-mixer-open.png](/Users/dennistrue/musicbox/.tmp/regression-run/views/08-mixer-open.png)
  - [09-drum-editor.png](/Users/dennistrue/musicbox/.tmp/regression-run/views/09-drum-editor.png)
  - [10-kits-open.png](/Users/dennistrue/musicbox/.tmp/regression-run/views/10-kits-open.png)
  - [11-kick-fx-open.png](/Users/dennistrue/musicbox/.tmp/regression-run/views/11-kick-fx-open.png)
- Timed shell log:
  - [.tmp/regression-run/run.log](/Users/dennistrue/musicbox/.tmp/regression-run/run.log)

## Outcome
- Overall result: `PASS`
- Restart policy followed: `yes`
- Notes:
  - The canonical run includes the updated storage and full-system audio bundles in the timed regression script.
  - The build under test is `v0.2.0-r30`.
