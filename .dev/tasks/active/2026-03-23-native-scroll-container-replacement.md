# Task: Replace the laggy phone drag path with a native scroll container

## TL;DR
The custom gesture-driven arrangement drag path was too slow on the tethered iPhone, so this slice replaces it with a real native scroll container while preserving the accepted review baseline and pinned shell chrome.

## Task Definition
Implement a native scroll-backed arrangement viewport for the iPhone shell.

Scope:
- keep the accepted arrangement shell direction and fixed export baseline
- replace the custom drag gesture path on phone with a native scroll container
- preserve pinned top and left chrome, lane assignment, section selection, and plus-bar extension
- validate through export and a tethered-phone deploy
- update runtime and regression docs

Non-goals:
- no shell redesign
- no persistence or transport work
- no audio work
- no new panes

## Acceptance Criteria
- [x] The accepted `844x390` export baseline remains intact.
- [x] The iPhone shell no longer relies on the original custom `DragGesture` arrangement path.
- [x] Pinned top/left chrome remains visually tied to the scroll position.
- [x] The slice is validated through export and tethered-phone deploy.

## Validation/Test Plan
- `L1`: run `./scripts/export-native-review.sh`
- `L1`: run `./scripts/run-native-device.sh`
- `L1`: capture a fresh tethered-phone screenshot from the installed build

## Constraints
- Keep the slice small and reversible.
- Preserve the accepted arrangement-shell baseline.
- Preserve the export-first review workflow.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Native scroll container wired into the iPhone shell
- [x] Export build still passes
- [x] Tethered-phone build/install/launch still passes
- [x] Runtime and regression docs updated

## Outcome Notes
- [ArrangementShellScreen.swift](/Users/dennistrue/musicbox/native/ios/Sources/Features/Arrangement/ArrangementShellScreen.swift) now uses a native `UIScrollView`-backed viewport on iPhone with a static offset fallback for review export builds.
- The earlier gesture-driven drag composition path is gone from the iPhone runtime.
- This slice was validated through [export-native-review.sh](/Users/dennistrue/musicbox/scripts/export-native-review.sh) and [run-native-device.sh](/Users/dennistrue/musicbox/scripts/run-native-device.sh), but actual feel still needs a human finger test on the phone.
