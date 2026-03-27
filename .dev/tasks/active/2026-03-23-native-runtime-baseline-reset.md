# Task: Reset the native runtime baseline onto the correct full-screen foundation

## TL;DR
The shell looked fundamentally wrong because the app was launching in compatibility mode with a `480x320` runtime viewport. This slice resets the runtime foundation with a proper launch storyboard and a plain UIKit-root hosting controller, proves that baseline through a minimal probe view, and then confirms the arrangement shell on the corrected `844x390` simulator viewport.

## Task Definition
Implement a corrected native runtime baseline for the iOS app.

Scope:
- move the runtime to a plain UIKit-root hosting controller
- add a proper launch storyboard so iPhone 14 simulator runs at the real full-screen viewport
- add a minimal runtime probe mode for baseline validation
- validate the corrected baseline in Simulator before rechecking the arrangement shell
- keep the accepted shell design and review flow intact

Non-goals:
- no shell redesign
- no new workstation behavior
- no audio work
- no tethered-phone-first iteration in this slice

## Acceptance Criteria
- [x] The simulator probe runs at the correct iPhone 14 landscape viewport instead of `480x320`.
- [x] The side status strip/compatibility-mode result is gone in the corrected simulator runtime.
- [x] The arrangement shell also runs on the corrected runtime baseline.
- [x] Export review still passes.

## Validation/Test Plan
- `L1`: run `APP_MODE=probe NORMALIZE_STATUS_BAR=0 ./scripts/run-native-simulator.sh`
- `L1`: inspect the rotated probe screenshot artifact under `.tmp/native-simulator-run/latest/`
- `L1`: run `APP_MODE=arrangement NORMALIZE_STATUS_BAR=0 ./scripts/run-native-simulator.sh`
- `L1`: inspect the rotated arrangement screenshot artifact under `.tmp/native-simulator-run/latest/`
- `L1`: run `./scripts/export-native-review.sh`

## Constraints
- Keep the slice small and reversible.
- Preserve the accepted arrangement-shell direction.
- Use Simulator as the primary runtime proof before going back to the tethered phone.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] UIKit-root runtime baseline implemented
- [x] Launch storyboard added
- [x] Probe mode added
- [x] Probe and arrangement simulator runs pass on the corrected baseline
- [x] Export review still passes
- [x] CURRENT and supporting docs updated

## Outcome Notes
- The real root cause was compatibility mode from the missing launch screen, not an inherently broken landscape app architecture.
- [LaunchScreen.storyboard](/Users/dennistrue/musicbox/native/ios/Sources/Support/LaunchScreen.storyboard) plus the `UILaunchStoryboardName` key in [Info.plist](/Users/dennistrue/musicbox/native/ios/Sources/Support/Info.plist) restored the proper `844x390` iPhone 14 landscape runtime viewport in Simulator.
- [AppDelegate.swift](/Users/dennistrue/musicbox/native/ios/Sources/App/AppDelegate.swift) now provides a plain UIKit-root hosting controller for the runtime app.
- [MusicboxRuntimeRootView.swift](/Users/dennistrue/musicbox/native/ios/Sources/App/MusicboxRuntimeRootView.swift) adds `--runtime-probe` mode so the runtime foundation can be checked without the arrangement shell.
- After the fix, both probe mode and arrangement mode render on the corrected simulator baseline, and the earlier side status strip/letterbox result is gone there.
