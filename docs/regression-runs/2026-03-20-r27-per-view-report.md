# Regression Run: `r27` per-view sweep upgrade

Date: `2026-03-20`
Build: `v0.2.0-r27`
Target: simulated browser and local test framework
Source suite: [Regression Suite](/Users/dennistrue/musicbox/docs/regression-suite.md)

## Goal
- Upgrade the simulated screenshot sweep so [report.json](/Users/dennistrue/musicbox/.tmp/regression-run/views/report.json) captures geometry for each named view instead of only the last captured screen.
- Re-run the canonical regression from step `1`.

## Policy
- If any step fails, stop.
- Fix the failure.
- Restart the regression from step `1`.

## Attempt History
1. Pre-regression harness check failed before the timed run.
   - Failure: the local dev server was not running, so `page.goto("http://127.0.0.1:1420/")` returned `ERR_CONNECTION_REFUSED`.
   - Action: restarted the Vite dev server, reran the harness check, then started the timed regression from `R1`.
2. Timed regression completed successfully and is the canonical run below.

## Executed Steps
1. `R1` `npm test -- src/features/sequencer/state.test.ts src/features/arrangement/model.test.ts src/features/arrangement/state.test.ts`
   - Result: `PASS`
   - Duration: `1s`
2. `R2` `npm test -- src/features/audio/engine.test.ts src/features/audio/useTransport.test.ts src/features/arrangement/useArrangementTransport.test.ts src/features/diagnostics/runtime.test.ts src/features/diagnostics/crash.test.ts src/features/diagnostics/headroom.test.ts`
   - Result: `PASS`
   - Duration: `2s`
3. `R3` `npm run build`
   - Result: `PASS`
   - Duration: `2s`
4. `R4` `npm exec playwright test tests/e2e/musicbox.spec.ts --project=chromium`
   - Result: `PASS`
   - Duration: `23s`
5. `R5` `node .tmp/regression-run/view-sweep.mjs`
   - Result: `PASS`
   - Duration: `15s`

## Artifacts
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
- Geometry report:
  - [report.json](/Users/dennistrue/musicbox/.tmp/regression-run/views/report.json)
- Timed shell log:
  - [.tmp/regression-run/run.log](/Users/dennistrue/musicbox/.tmp/regression-run/run.log)

## Outcome
- Overall result: `PASS`
- Restart policy followed: `yes`
- The sweep now records per-view geometry for each named state, including:
  - viewport and page overflow
  - stage and right-rail bounds
  - arrangement scroll offsets and visible cell bounds
  - global-panel header/content/card geometry
  - mixer/FX overlay header/actions/grid/card geometry
  - drum-editor tool, grid, and first-step geometry
  - kit-panel geometry
