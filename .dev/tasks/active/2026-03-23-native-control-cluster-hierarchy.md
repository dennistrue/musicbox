# Task: Refine the native control-cluster hierarchy on the corrected simulator baseline

## TL;DR
With the runtime baseline fixed and aligned to the export shell, the next visual mismatch was the right-side control cluster reading a bit flat and generic. This slice improves the play-button hierarchy, secondary rail-button states, divider treatment, and pane material depth without changing the accepted shell geometry.

## Task Definition
Implement a narrow visual-polish pass for the global control cluster.

Scope:
- keep the corrected simulator/runtime baseline
- keep the accepted arrangement-shell geometry unchanged
- improve the right-side control rail hierarchy and materials
- validate in both export review and simulator runtime review
- leave Simulator open for direct review

Non-goals:
- no geometry changes to the shell
- no redesign of the arrangement stage
- no feature work
- no phone-specific tuning
- no audio work

## Acceptance Criteria
- [x] The play button reads more clearly as the primary control than the secondary rail buttons.
- [x] Secondary rail buttons have clearer inactive/active states without becoming visually loud.
- [x] Expanded panes read as denser, more deliberate surfaces instead of flat dark blocks.
- [x] Export review and simulator runtime still match closely.

## Validation/Test Plan
- `L1`: run `./scripts/export-native-review.sh`
- `L1`: run `APP_MODE=arrangement NORMALIZE_STATUS_BAR=0 ./scripts/run-native-simulator.sh`
- `L1`: compare the default and expanded-master export images against the rotated simulator runtime screenshot

## Constraints
- Keep the slice small and reversible.
- Preserve the accepted arrangement-shell direction and geometry.
- Use Simulator as the primary runtime proof.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Rail hierarchy improved without geometry drift
- [x] Pane material depth improved
- [x] Export review passes
- [x] Simulator runtime review passes and stays open for inspection
- [x] CURRENT and supporting docs updated

## Outcome Notes
- The visual changes stayed inside the rail/pane hierarchy layer; no shell layout metrics changed in this slice.
- The simulator loop remained practical after the change: the final validation run was review-ready in about `22s`.
