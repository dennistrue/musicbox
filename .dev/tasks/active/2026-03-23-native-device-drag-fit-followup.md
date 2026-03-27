# Task: Tighten the live-device shell and reduce drag cost on the tethered iPhone

## TL;DR
Keep the accepted review baseline intact, but make the live phone shell less boxed and less laggy by trimming device-only chrome and reducing how much arrangement content is rendered during drag.

## Task Definition
Implement a follow-up real-device pass for the native arrangement shell.

Scope:
- keep the accepted arrangement shell direction and export baseline
- reduce live-device outer padding and rail weight
- reduce drag cost by rendering only the visible bar and lane window during live drag
- validate through export plus the terminal-driven tethered-phone loop
- update runtime and regression docs

Non-goals:
- no shell redesign
- no transport or persistence work
- no audio work
- no new panes or editor behavior

## Acceptance Criteria
- [x] The fixed `844x390` export baseline remains intact.
- [x] The live phone path uses a tighter shell footprint than the previous device-fit pass.
- [x] Live drag rendering uses a visible-window approach instead of redrawing the full arrangement grid each frame.
- [x] The slice is validated through export and tethered-phone deploy.

## Validation/Test Plan
- `L1`: run `./scripts/export-native-review.sh`
- `L1`: run `./scripts/run-native-device.sh`
- `L1`: capture a fresh tethered-phone screenshot after install/launch

## Constraints
- Keep the slice small and reversible.
- Preserve the accepted arrangement-shell baseline.
- Preserve the export-first review workflow.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Live drag rendering cost reduced
- [x] Live-device shell fit tightened
- [x] CURRENT and regression docs updated

## Outcome Notes
- The shell now slices both visible bars and visible lanes during live drag instead of rendering the full grid window on each gesture update in [ArrangementShellScreen.swift](/Users/dennistrue/musicbox/native/ios/Sources/Features/Arrangement/ArrangementShellScreen.swift).
- The live device path now uses smaller outer padding and a tighter right rail than the previous pass, while keeping the export baseline unchanged.
- Validation used both [export-native-review.sh](/Users/dennistrue/musicbox/scripts/export-native-review.sh) and [run-native-device.sh](/Users/dennistrue/musicbox/scripts/run-native-device.sh), plus a fresh screenshot capture from the installed phone build.
