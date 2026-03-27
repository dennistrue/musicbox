# Task: Add a simulator-first native runtime review loop

## TL;DR
The native shell needed a cheaper runtime inspection tier than the tethered phone, so this slice adds a repo-local simulator helper that boots the preferred iPhone simulator, installs and launches the app, forces Simulator landscape, and captures a reviewable runtime screenshot pair before any deeper layout correction.

## Task Definition
Implement a simulator-first review loop for the native iOS shell.

Scope:
- keep the accepted arrangement shell direction and export review baseline
- add a repo-local simulator helper for boot/install/launch/orient/screenshot
- keep exported review images explicitly locked to the fixed baseline
- inspect the current runtime shell through the simulator before more layout work
- update runtime and regression docs

Non-goals:
- no shell redesign
- no new workstation features
- no audio work
- no tethered-phone-only iteration in this slice

## Acceptance Criteria
- [x] A repo-local simulator helper exists for the native app.
- [x] The helper can boot the preferred iPhone simulator, install and launch the app, force landscape, and capture screenshots.
- [x] The fixed review/export path remains explicit instead of silently reusing runtime layout mode.
- [x] Export and simulator validation both pass.

## Validation/Test Plan
- `L1`: run `./scripts/export-native-review.sh`
- `L1`: run `./scripts/run-native-simulator.sh`
- `L1`: inspect the rotated simulator screenshot artifact written under `.tmp/native-simulator-run/latest/`

## Constraints
- Keep the slice small and reversible.
- Preserve the accepted arrangement-shell baseline.
- Treat the simulator as the first runtime tier and the tethered phone as a later confirmation tier.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Native simulator helper added
- [x] Review export path explicitly uses baseline layout mode
- [x] Export build passes
- [x] Simulator build/install/launch/orient/screenshot passes
- [x] Runtime and regression docs updated

## Outcome Notes
- [run-native-simulator.sh](/Users/dennistrue/musicbox/scripts/run-native-simulator.sh) now regenerates the Xcode project, boots the preferred iPhone simulator, installs and launches `MusicboxNative`, normalizes the status bar, forces Simulator landscape through AppleScript, and writes raw plus rotated screenshots under `.tmp/native-simulator-run/latest/`.
- [MusicboxNativeReviewExport.swift](/Users/dennistrue/musicbox/native/ios/Sources/Export/MusicboxNativeReviewExport.swift) and [ArrangementReviewGallery.swift](/Users/dennistrue/musicbox/native/ios/Sources/Features/Arrangement/ArrangementReviewGallery.swift) now explicitly use `layoutMode: .reviewBaseline` so exported/static review states stay fixed at `844x390`.
- Validation passed through [export-native-review.sh](/Users/dennistrue/musicbox/scripts/export-native-review.sh) and [run-native-simulator.sh](/Users/dennistrue/musicbox/scripts/run-native-simulator.sh).
- The simulator artifact confirms that runtime orientation/root-shell issues can now be inspected cheaply before tethered-phone review, but the raw `simctl` PNG remains portrait-native so the rotated screenshot is the practical review image.
