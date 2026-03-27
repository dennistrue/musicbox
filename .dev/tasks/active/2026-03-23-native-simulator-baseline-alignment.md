# Task: Align the corrected runtime shell with the accepted simulator baseline

## TL;DR
After fixing compatibility mode, the simulator finally ran at the real `844x390` viewport, but the runtime shell still recomputed a different metric set and drifted from the accepted export baseline. This slice reuses the exact baseline shell metrics whenever the live runtime viewport is effectively the same baseline, so simulator runtime review and exported review now line up.

## Task Definition
Implement a narrow simulator-baseline alignment pass for the native arrangement shell.

Scope:
- keep the corrected UIKit-root runtime baseline
- keep the accepted arrangement-shell direction unchanged
- make the live runtime reuse the accepted shell metrics when running at the effective `844x390` baseline
- validate with export review plus simulator runtime review
- leave Simulator open for direct human review

Non-goals:
- no redesign of the arrangement shell
- no new feature work
- no phone-specific tuning in this slice
- no audio work

## Acceptance Criteria
- [x] On the corrected iPhone 14 simulator runtime, the arrangement shell proportions now match the accepted export baseline closely.
- [x] The left lane band no longer widens relative to the export shell at the same simulator viewport.
- [x] The control stack spacing now matches the accepted baseline more closely on the corrected simulator runtime.
- [x] Export review still passes.

## Validation/Test Plan
- `L1`: run `./scripts/export-native-review.sh`
- `L1`: run `APP_MODE=arrangement NORMALIZE_STATUS_BAR=0 ./scripts/run-native-simulator.sh`
- `L1`: compare [01-default.png](/Users/dennistrue/musicbox/docs/native-review-exports/latest/01-default.png) against the rotated simulator runtime screenshot under `.tmp/native-simulator-run/latest/`

## Constraints
- Keep the slice small and reversible.
- Preserve the accepted arrangement-shell design.
- Use Simulator as the primary runtime proof.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Runtime baseline-sized viewports reuse the accepted baseline shell metrics
- [x] Export review passes
- [x] Simulator runtime screenshot shows close alignment with the accepted export shell
- [x] CURRENT and supporting docs updated

## Outcome Notes
- The main mismatch after the compatibility-mode fix was not orientation anymore; it was that the runtime shell still recalculated a different metric set even at the same `844x390` viewport.
- Reusing the accepted review metrics for baseline-sized runtime viewports brings the live simulator shell back into line without reopening the design or removing the adaptive runtime path for genuinely different viewport sizes.
