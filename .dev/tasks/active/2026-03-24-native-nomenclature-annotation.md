# Task: Generate annotated simulator review images for shell nomenclature

## TL;DR
The shell is now stable enough that feedback should target named layout parts rather than vague descriptions. This slice generates annotated review images from the simulator/runtime and expanded-pane references so future feedback can point to the exact shell regions.

## Task Definition
Produce nomenclature-labeled review artifacts for the native arrangement shell.

Scope:
- run the simulator review loop and keep Simulator open
- generate an annotated full-shell overview image
- generate annotated control-cluster detail images
- write the artifacts into the repo for reuse during feedback

Non-goals:
- no UI changes
- no phone review
- no behavior work
- no audio work

## Acceptance Criteria
- [x] A fresh simulator runtime screenshot exists for the current shell.
- [x] At least one annotated overview image maps the major shell regions to the agreed nomenclature.
- [x] Additional annotated detail images cover the control cluster and pane terminology.
- [x] The annotated images are saved in a stable repo location and are easy to reference.

## Validation/Test Plan
- `L1`: run `APP_MODE=arrangement NORMALIZE_STATUS_BAR=0 ./scripts/run-native-simulator.sh`
- `L1`: open the generated annotated PNGs and confirm labels point to the intended regions

## Constraints
- Keep the slice documentation-oriented only.
- Preserve the current shell and simulator state.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Fresh simulator runtime captured
- [x] Annotated overview image created
- [x] Annotated detail images created
- [x] CURRENT updated

## Outcome Notes
- The artifacts live in [docs/native-review-exports/annotated/](/Users/dennistrue/musicbox/docs/native-review-exports/annotated/).
- The primary references are the live simulator overview plus separate rail and pane detail images.
