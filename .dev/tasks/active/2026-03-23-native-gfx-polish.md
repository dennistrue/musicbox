# Task: Polish the native shell graphics on hardware

## TL;DR
Keep the accepted shell and the new native scroll path, but improve the visual finish on hardware by giving the shell stronger layer separation, denser contrast, and less washed-out white haze.

## Task Definition
Implement a graphics polish pass for the native arrangement shell.

Scope:
- keep the accepted arrangement shell direction and geometry
- improve background atmosphere, arranger surface contrast, pinned chrome treatment, lane/cell materials, and rail/pane finish
- preserve the new native scroll container and all current shell interactions
- validate through export and a tethered-phone build
- update runtime and regression docs

Non-goals:
- no shell redesign
- no interaction or performance architecture work
- no transport, persistence, or audio work

## Acceptance Criteria
- [x] The fixed `844x390` export baseline remains coherent.
- [x] The shell has clearer visual separation between background, arranger slab, pinned chrome, lane cards, and rail.
- [x] The slice does not reopen layout direction or interaction behavior.

## Validation/Test Plan
- `L1`: run `./scripts/export-native-review.sh`
- `L1`: run `./scripts/run-native-device.sh`
- `L1`: capture a fresh tethered-phone screenshot after install/launch

## Constraints
- Keep the slice small and reversible.
- Preserve the accepted arrangement-shell baseline and the new native scroll container.
- Preserve the export-first review workflow.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Visual polish landed in shell styling
- [x] Export and phone deploy both pass
- [x] Runtime and regression docs updated

## Outcome Notes
- [ArrangementShellScreen.swift](/Users/dennistrue/musicbox/native/ios/Sources/Features/Arrangement/ArrangementShellScreen.swift) now uses denser blue-slate background atmosphere, a more defined arranger slab, stronger pinned chrome, upgraded lane/cell materials, and a more deliberate graphite rail.
- Validation used [export-native-review.sh](/Users/dennistrue/musicbox/scripts/export-native-review.sh), [run-native-device.sh](/Users/dennistrue/musicbox/scripts/run-native-device.sh), and a fresh device screenshot capture from the installed build.
