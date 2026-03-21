# Regression Run: `r27` gap-closure pass

Date: `2026-03-20`
Build: `v0.2.0-r27`
Target: simulated browser and local test framework
Source suite: [Regression Suite](/Users/dennistrue/musicbox/docs/regression-suite.md)

## Policy
- If any step fails, stop.
- Fix the failure.
- Restart the regression from step `1`.

## Attempt History
1. Attempt 1 stopped during `R1`.
   - Failure: the full suite timed out in [system-render.test.ts](/Users/dennistrue/musicbox/src/features/audio/system-render.test.ts) on the master-balance render case when run under full-suite load.
   - Action: increased that test's timeout to `15_000ms`, then restarted from `R1`.
2. Attempt 2 completed successfully and is the canonical run below.

## Executed Steps
1. `R1` `npm test`
   - Result: `PASS`
   - Evidence:
     - full suite passed with `11` files and `65` tests
2. `R2` `npm run build`
   - Result: `PASS`
3. `R3` `npm exec playwright test tests/e2e/musicbox.spec.ts --project=chromium`
   - Result: `PASS`
   - Evidence:
     - `9` browser tests passed, including the new deep continuity case:
       - `arrangement playback survives live step, FX, and mixer edits`

## Coverage Closed In This Pass
- `8` Arrangement lane meta alignment under vertical scrolling
- `49` Mixer mute and solo combinations with other arrangement lanes left at defaults
- `107` Full-system live-edit continuity under playback

## Outcome
- Overall result: `PASS`
- Restart policy followed: `yes`
- Remaining regression-suite gaps for the current simulated-browser product surface: `none`
